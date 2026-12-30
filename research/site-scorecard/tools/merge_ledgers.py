"""Merge the per-publication ledgers into CLAIMS.csv, FIGURES.csv and VERIFICATION.csv, and print the totals."""
import csv
import io
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import parts
SETS = {
    "CLAIMS.csv": ("claims", ["publication", "uid", "entry", "claim_number", "kind", "parents", "required_elements", "scoring_implications", "scorecard_relationship", "figures_equations", "page_ref", "status", "notes"]),
    "FIGURES.csv": ("figures", ["publication", "uid", "figure", "sheet", "pdf_page", "components_labels", "inputs_outputs", "sequence", "decisions", "values", "description_relation", "claims_relation", "ambiguities", "status"]),
    "VERIFICATION.csv": ("pages", ["publication", "pdf_page", "printed_ref", "content", "opened_image", "zoomed", "text_compared", "status", "notes"]),
}


def rows(pub, name):
    path = ROOT / "ledger" / pub / f"{name}.jsonl"
    return [json.loads(line) for line in parts.read(path).splitlines() if line.strip()]


def flat(value):
    return "; ".join(map(str, value)) if isinstance(value, list) else json.dumps(value, ensure_ascii=False) if isinstance(value, dict) else value


def continuation_sheets(pub):
    """Drawing pages that carry on a figure already listed on an earlier sheet."""
    listed = {row["pdf_page"] for row in rows(pub, "figures")}
    for row in rows(pub, "pages"):
        hit = re.search(r"[Ss]heet\s*(\d+)\s*(?:of|/)\s*\d+", f"{row['printed_ref']} {row['content']}")
        if hit and row["pdf_page"] not in listed:
            yield {"uid": f"{pub}:sheet:{hit[1]}", "figure": "continued", "sheet": hit[1], "pdf_page": row["pdf_page"], "components_labels": row["content"], "description_relation": "continuation sheet, described in the row of the figure it continues", "status": row["status"]}


def csv_row(values):
    handle = io.StringIO(newline="")
    csv.writer(handle, lineterminator="\n").writerow(values)
    return handle.getvalue().encode("utf-8")


pubs = sorted(p.name for p in (ROOT / "ledger").iterdir() if p.is_dir())
index = ["# Research exports", "", "Each part includes its header. Read parts in order. To combine them, keep the first header only."]
for target, (name, columns) in SETS.items():
    states = Counter()
    records = []
    for pub in pubs:
        extra = list(continuation_sheets(pub)) if name == "figures" else []
        for row in rows(pub, name) + extra:
            row["publication"] = pub
            records.append(csv_row([flat(row.get(column, "")) for column in columns]))
            states[row.get("status")] += 1
    count = len(records)
    files = parts.write(ROOT / "exports" / target, parts.chunks(records, csv_row(columns)))
    index.extend(["", f"## {Path(target).stem.title()}", "", "| Part | First publication | Last publication | Rows |", "|---|---|---|---:|"])
    for path in files:
        with path.open(encoding="utf-8", newline="") as handle:
            ids = [row["publication"] for row in csv.DictReader(handle)]
        index.append(f"| [{path.name}]({path.name}) | {ids[0]} | {ids[-1]} | {len(ids)} |")
    print(target, count, dict(states))
(ROOT / "exports" / "README.md").write_text("\n".join(index) + "\n", encoding="utf-8")
for name in ("equations", "examples", "issues"):
    found = [row for pub in pubs for row in rows(pub, name)]
    key = {"equations": "status", "examples": "match", "issues": "type"}[name]
    print(name, len(found), dict(Counter(row.get(key) for row in found)), *([f"unresolved {sum(not r['resolved'] for r in found)}"] if name == "issues" else []))
sheets = sum(len({row["sheet"] for row in rows(pub, "figures")}) + len(list(continuation_sheets(pub))) for pub in pubs)
print("publications", len(pubs), "drawing sheets", sheets)
