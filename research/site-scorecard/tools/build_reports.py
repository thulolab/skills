"""Fill the generated tables inside the hand-written reports.

Each report holds pairs of marker lines, `<!-- table:NAME -->` and `<!-- end:NAME -->`. Text outside them is never touched.
Usage: python3 -I tools/build_reports.py FAMILY_JSON CORPUS_DIR
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import parts
FAMILY = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
CORPUS = Path(sys.argv[2])
PUBS = sorted(p.name for p in (ROOT / "ledger").iterdir() if p.is_dir())
FETCHED_BY_PAGE = {"DE212024000601U1", "US12536233B1", "US12737353B1", "US12783591B1", "US20250315609A1", "US20260119564A1"}


def rows(pub, name):
    path = ROOT / "ledger" / pub / f"{name}.jsonl"
    return [json.loads(line) for line in parts.read(path).splitlines() if line.strip()]


def cell(value):
    text = "; ".join(map(str, value)) if isinstance(value, list) else json.dumps(value, ensure_ascii=False) if isinstance(value, dict) else str(value)
    return re.sub(r"\s+", " ", text).replace("|", "\\|").strip()


def link(pub):
    return f"[{pub}](patents/{pub}.md)"


def table(head, body):
    return "\n".join(["| " + " | ".join(head) + " |", "|" + "---|" * len(head), *("| " + " | ".join(map(cell, row)) + " |" for row in body)])


def sheet_count(pub):
    printed = {m[1] for r in rows(pub, "pages") if (m := re.search(r"[Ss]heet\s*(\d+)\s*(?:of|/)\s*\d+", f"{r['printed_ref']} {r['content']}"))}
    return len(printed) or len({r["sheet"] for r in rows(pub, "figures")})


def manifest():
    body, total = [], Counter()
    for pub in PUBS:
        title = json.loads((CORPUS / pub / "meta.json").read_text(encoding="utf-8"))["title"]
        title = re.sub(r"^\S+ - ", "", title.split(" - Google Patents")[0].strip()).split("\n")[0].strip()
        facts = FAMILY.get(pub, {})
        counts = [len(rows(pub, "pages")), len(rows(pub, "claims")), len(rows(pub, "figures")), sheet_count(pub)]
        total.update(dict(zip("pcfs", counts)))
        kind = "utility model" if pub.startswith("DE") else "application" if re.search(r"A\d$", pub) else "grant"
        body.append([link(pub), title, kind, (facts.get("status") or ["not recorded"])[0], *counts, "DEPATISnet single pages" if pub in FETCHED_BY_PAGE else "full publication PDF"])
    body.append([f"Total {len(PUBS)}", "", "", "", total["p"], total["c"], total["f"], total["s"], ""])
    return table(["Publication", "Title", "Kind", "Status shown by Google", "Pages", "Claim entries", "Figures", "Sheets", "Original"], body)


def algorithms():
    body = []
    for pub in PUBS:
        text = (ROOT / "patents" / f"{pub}.md").read_text(encoding="utf-8")
        section = re.split(r"(?m)^## ", text)[3]
        names = re.findall(r"(?m)^#{3,4} (?:\d+\.\d+ )?(A\d+[a-z]?)\. (.*)", section)
        body.append([link(pub), len(names), "; ".join(f"{a} {b.replace('`', '')}" for a, b in names)])
    body.append(["Total", sum(r[1] for r in body), ""])
    return table(["Publication", "Count", "Algorithms described in section 3 of its report"], body)


def examples(wanted):
    return table(["ID", "Where", "Patent prints", "Recalculated"], [[r["uid"], r["location"], r["patent_result"], r["recalculated"]] for p in PUBS for r in rows(p, "examples") if r["match"] in wanted])


def example_totals():
    counts = {p: Counter(r["match"] for r in rows(p, "examples")) for p in PUBS}
    keys = ["yes", "partial", "no", "not_computable"]
    body = [[link(p), *(counts[p][k] for k in keys), f"[script](calc/{p}.py)"] for p in PUBS]
    body.append(["Total", *(sum(c[k] for c in counts.values()) for k in keys), ""])
    return table(["Publication", "Matches", "Partly matches", "Does not match", "No number to check", "Check"], body)


def issues(kind, resolved=None, head=("What the publication says", "How it was handled")):
    return table(["ID", "Where", *head], [[r["uid"], r["location"], r["description"], r["resolution"]] for p in PUBS for r in rows(p, "issues") if r["type"] == kind and resolved in (None, r["resolved"])])


def unresolved():
    names = {"missing": "not disclosed or missing", "prior_research_correction": "earlier research"}
    found = [r | {"pub": p} for p in PUBS for r in rows(p, "issues") if not r["resolved"]]
    return table(["ID", "Kind", "Where", "What is open", "Reason or limit"], [[r["uid"], names.get(r["type"], r["type"]), r["location"], r["description"], r["resolution"]] for r in found])


def unclear_equations():
    return table(["ID", "Where", "As printed", "Reading used", "Why it is unclear"], [[r["uid"], r["location"], r["printed_form"], r["clean_form"], r["notes"]] for p in PUBS for r in rows(p, "equations") if r["status"] != "verified_original"])


def unclear_rows():
    body = [[r["uid"], name[:-1], r["status"], r.get("notes") or r.get("ambiguities") or r.get("content", "")] for p in PUBS for name in ("claims", "figures") for r in rows(p, name) if r["status"] != "verified_original"]
    body += [[f"{p}:page:{r['pdf_page']}", "page", r["status"], r["notes"] or r["content"]] for p in PUBS for r in rows(p, "pages") if r["status"] != "verified_original"]
    return table(["ID", "Kind", "Status", "Reason"], body)


def text_check():
    path = ROOT / "tools" / "text-check.json"
    if not path.exists():
        return "Not run."
    data = json.loads(path.read_text(encoding="utf-8"))
    return table(["Publication", "Text pages", "Lines read from the original", "Lines found in the database text", "Share", "Database text not seen in the original"], [[link(d["pub"]), d["body_pages"], d["lines"], d["found"], f"{d['found'] / d['lines']:.1%}", d["uncovered"]] for d in data])


TABLES = {
    "manifest": manifest,
    "algorithms": algorithms,
    "example_totals": example_totals,
    "examples_off": lambda: examples({"no", "partial"}),
    "contradictions": lambda: issues("contradiction"),
    "prior": lambda: issues("prior_research_correction", head=("What is wrong or missing", "What to say instead")),
    "family": lambda: issues("application_grant_difference"),
    "unresolved": unresolved,
    "unclear_equations": unclear_equations,
    "unclear_rows": unclear_rows,
    "text_check": text_check,
}
def render(name):
    body = TABLES[name]()
    titles = {
        "algorithms": "Algorithm index",
        "contradictions": "Contradictions",
        "prior": "Corrections to earlier research",
        "unresolved": "Open points",
    }
    if name not in titles:
        return body
    first, second, *rows = body.replace("](patents/", "](../patents/").splitlines()
    header = f"# {titles[name]}\n\n{first}\n{second}\n".encode("utf-8")
    records = [(line + "\n").encode("utf-8") for line in rows]
    blocks = list(parts.chunks(records, header))
    files = parts.write(ROOT / "tables" / f"{name}.md", blocks)
    links = []
    start = 1
    for path, block in zip(files, blocks):
        end = start + block.count(b"\n") - header.count(b"\n") - 1
        links.append(f"- [{titles[name]}, rows {start} to {end}](tables/{path.name})")
        start = end + 1
    return "\n".join(links)


for report in sorted(ROOT.glob("*.md")):
    text = report.read_text(encoding="utf-8")
    new = re.sub(r"(<!-- table:(\w+) -->\n).*?(<!-- end:\2 -->)", lambda m: f"{m[1]}\n{render(m[2])}\n\n{m[3]}", text, flags=re.S)
    if new != text:
        report.write_text(new, encoding="utf-8")
        print("filled", report.name)
