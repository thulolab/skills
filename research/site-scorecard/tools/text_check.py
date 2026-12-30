"""Compare the database text of each publication with text recognised from its original page images, in both directions.

Usage: python3 -I tools/text_check.py SCRATCH_DIR
SCRATCH_DIR holds vis/<PUB>/p-NN.json (recognised lines) and corpus/<PUB>/{text.md,claims.json}.
Writes tools/text-check.json and prints every original line, outside front pages and drawings, that the database text lacks.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import parts
WORK = Path(sys.argv[1])
SIZE, WINDOW = 12, 200
HEADER = r"(?i)U\.?S\.? ?patent|^US \d|^\d+$|Page \d|Sheet|et al|Int\. ?Cl|CPC|A1$|\bB[12]\b|DE 21|EP 4|PATENT"


def norm(text):
    text = unicodedata.normalize("NFKC", text).lower()
    return re.sub(r"[^0-9a-zäöüß]", "", re.sub(r"[\u2010-\u2015-]\s*\n\s*", "", text))


def grams(text):
    return {text[i:i + SIZE] for i in range(len(text) - SIZE + 1)}


summary = []
for folder in sorted((WORK / "vis").iterdir()):
    pub, source = folder.name, WORK / "corpus" / folder.name
    claims = json.loads((source / "claims.json").read_text(encoding="utf-8"))
    reference = norm((source / "text.md").read_text(encoding="utf-8") + " " + " ".join(str(c["text"]) for c in claims))
    known, seen = grams(reference), set()
    ledger = [json.loads(line) for line in parts.read(ROOT / "ledger" / pub / "pages.jsonl").splitlines()]
    figures = {json.loads(line)["pdf_page"] for line in parts.read(ROOT / "ledger" / pub / "figures.jsonl").splitlines()}
    drawings = figures | {r["pdf_page"] for r in ledger if re.search(r"[Ss]heet\s*\d+\s*(?:of|/)", r["printed_ref"] + r["content"])}
    pages = lines = found = 0
    for path in sorted(folder.glob("*.json")):
        number = int(re.search(r"\d+", path.stem)[0])
        hits, lost = 0, []
        for row in json.loads(path.read_text(encoding="utf-8")):
            tokens = grams(norm(row["t"]))
            if len(tokens) < 3:
                continue
            seen |= tokens
            if len(tokens & known) / len(tokens) >= 0.6:
                hits += 1
            else:
                lost.append(row["t"])
        if number in drawings:
            continue
        pages, lines, found = pages + 1, lines + hits + len(lost), found + hits
        if number > 1 and hits > len(lost):
            for text in lost:
                if not re.search(HEADER, text):
                    print(pub, number, text)
    gaps = sum(sum(reference[i + k:i + k + SIZE] in seen for k in range(WINDOW)) / WINDOW < 0.25 for i in range(0, max(1, len(reference) - WINDOW - SIZE), WINDOW))
    summary.append({"pub": pub, "body_pages": pages, "lines": lines, "found": found, "uncovered": gaps})
(ROOT / "tools" / "text-check.json").write_text(json.dumps(summary, indent=1) + "\n", encoding="utf-8")
print("pages", sum(s["body_pages"] for s in summary), "lines", sum(s["lines"] for s in summary), "found", sum(s["found"] for s in summary), "uncovered", sum(s["uncovered"] for s in summary))
