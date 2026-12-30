"""Completeness check for one publication's ledgers, or all with no argument.

It proves that rows exist, are distinct and match the source counts.
It cannot prove that anyone read anything.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import parts
WORK = Path("/private/tmp/claude-501/s/806894080661/scratchpad")
STATUS = {"verified_original", "verified_html", "translation_dependent", "ocr_dependent", "ambiguous_original", "missing", "unverified"}
FIELDS = {
    "pages": ["pdf_page", "printed_ref", "content", "opened_image", "zoomed", "text_compared", "status", "notes"],
    "claims": ["uid", "entry", "claim_number", "kind", "parents", "required_elements", "scoring_implications", "scorecard_relationship", "figures_equations", "page_ref", "status", "notes"],
    "figures": ["uid", "figure", "sheet", "pdf_page", "components_labels", "inputs_outputs", "sequence", "decisions", "values", "description_relation", "claims_relation", "ambiguities", "status"],
    "equations": ["uid", "label", "location", "printed_form", "clean_form", "variables", "claimed_in", "status", "notes"],
    "examples": ["uid", "location", "inputs", "patent_result", "recalculated", "match", "script", "notes"],
    "issues": ["uid", "type", "location", "description", "resolution", "resolved"],
}
ISSUE_TYPES = {"contradiction", "ambiguity", "missing", "translation", "typographical", "application_grant_difference", "prior_research_correction"}
HEADINGS = ["## 1. Identity", "## 2. Purpose", "## 3. Algorithms", "## 4. Claims", "## 5. Figures", "## 6. Practical applicability", "## 7. Implementation implications", "## 8. Claim relevance", "## 9. Differences from related publications", "## 10. Verification notes"]


def load(pub, name, fail):
    path = ROOT / "ledger" / pub / f"{name}.jsonl"
    if not parts.files(path):
        fail(f"{name}.jsonl is missing")
        return []
    rows = []
    for number, line in enumerate(parts.read(path).splitlines(), 1):
        if not line.strip():
            continue
        try:
            row = json.loads(line)
        except json.JSONDecodeError as error:
            fail(f"{name}.jsonl line {number}: not JSON ({error})")
            continue
        gone = [key for key in FIELDS[name] if key not in row]
        if gone:
            fail(f"{name}.jsonl line {number}: missing {gone}")
        if "status" in FIELDS[name] and row.get("status") not in STATUS:
            fail(f"{name}.jsonl line {number}: status {row.get('status')!r}")
        rows.append(row)
    ids = Counter(row.get("uid") for row in rows if "uid" in row)
    for uid, count in ids.items():
        if count > 1:
            fail(f"{name}.jsonl: uid {uid} appears {count} times")
    return rows


def figure_names(text):
    found = set()
    for match in re.finditer(r"\bFIGS?(?:\.|URES?)?\s*((?:\d+[A-Z]?(?:\s*(?:,|and|to|-|through|&)\s*)?)+)", text, re.I):
        chunk = match[1].upper()
        for low, a, high, b in re.findall(r"(\d+)([A-Z]?)\s*(?:TO|-|THROUGH)\s*(\d+)?([A-Z]?)", chunk):
            if a and b and (not high or high == low):
                found |= {f"{low}{chr(c)}" for c in range(ord(a), ord(b) + 1)}
        found |= {n for n in re.findall(r"\d+[A-Z]?", chunk)}
    lettered = {re.match(r"\d+", n)[0] for n in found if n[-1].isalpha()}
    return {n for n in found if n[-1].isalpha() or n not in lettered}


def check(pub):
    problems, notes = [], []
    fail = problems.append
    corpus = WORK / "corpus" / pub
    expected_pages = len(list((WORK / "pages" / pub).glob("p-*.png")))
    expected_claims = len(json.loads((corpus / "claims.json").read_text(encoding="utf-8")))
    data = {name: load(pub, name, fail) for name in FIELDS}
    seen = [row.get("pdf_page") for row in data["pages"]]
    absent = sorted(set(range(1, expected_pages + 1)) - set(seen))
    if absent:
        fail(f"pages without a row: {absent}")
    if len(seen) != len(set(seen)):
        fail("a page has two rows")
    for row in data["pages"]:
        if row.get("opened_image") is not True:
            fail(f"page {row.get('pdf_page')}: opened_image is not true")
    entries = [row.get("entry") for row in data["claims"]]
    if sorted(e for e in entries if isinstance(e, int)) != list(range(1, expected_claims + 1)):
        fail(f"claim entries do not run 1 to {expected_claims}")
    for row in data["claims"]:
        if row.get("kind") not in {"independent", "dependent", "canceled"}:
            fail(f"{row.get('uid')}: kind {row.get('kind')!r}")
        if row.get("kind") == "dependent" and not row.get("parents"):
            fail(f"{row.get('uid')}: dependent without a parent")
        if row.get("kind") != "canceled":
            for key in ("required_elements", "scoring_implications", "scorecard_relationship", "page_ref"):
                if len(str(row.get(key, ""))) < 12 and key != "page_ref" or not row.get(key):
                    fail(f"{row.get('uid')}: {key} is empty or too thin")
    for name, key in (("claims", "required_elements"), ("figures", "components_labels"), ("pages", "content")):
        repeats = [text for text, count in Counter(str(row.get(key)) for row in data[name] if row.get("kind") != "canceled").items() if count > 1]
        for text in repeats:
            fail(f"{name}: identical {key} in more than one row: {text[:70]!r}")
    named = figure_names((corpus / "text.md").read_text(encoding="utf-8"))
    rows = {re.sub(r"^FIGS?\.?\s*", "", str(row.get("figure", "")), flags=re.I).strip().upper() for row in data["figures"]}
    if named - rows:
        notes.append(f"figures named in the text without a row: {sorted(named - rows)}")
    if rows - named:
        notes.append(f"figure rows not named in the text: {sorted(rows - named)}")
    for row in data["issues"]:
        if row.get("type") not in ISSUE_TYPES:
            fail(f"{row.get('uid')}: type {row.get('type')!r}")
        if not isinstance(row.get("resolved"), bool):
            fail(f"{row.get('uid')}: resolved must be true or false")
    report = ROOT / "patents" / f"{pub}.md"
    paths = [report, ROOT / "calc" / f"{pub}.py", *(ROOT / "ledger" / pub).glob("*.jsonl")]
    if not report.exists():
        fail("the report is missing")
    else:
        body = report.read_text(encoding="utf-8")
        for heading in HEADINGS:
            if not re.search(rf"^{re.escape(heading)}\s*$", body, re.M):
                fail(f"report heading missing: {heading}")
    for path in paths:
        if path.exists() and re.search("[\u2013\u2014]", path.read_text(encoding="utf-8")):
            fail(f"{path.name}: has an em or en dash")
    sheets = {row.get("sheet") for row in data["figures"]}
    summary = (f"{pub}: pages {len(set(seen))}/{expected_pages}, claims {len(entries)}/{expected_claims}, figures {len(rows)}, sheets {len(sheets)}, "
               f"equations {len(data['equations'])}, examples {len(data['examples'])}, issues {len(data['issues'])}, problems {len(problems)}")
    return problems, notes, summary


pubs = sys.argv[1:] or sorted(p.name for p in (WORK / "pages").iterdir())
bad = 0
for pub in pubs:
    problems, notes, summary = check(pub)
    for line in problems[:40]:
        print(f"  FAIL {pub}: {line}")
    for line in notes:
        print(f"  note {pub}: {line}")
    print(summary)
    bad += bool(problems)
sys.exit(1 if bad else 0)
