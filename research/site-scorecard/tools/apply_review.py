import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import parts
KINDS = {"e": "equations", "i": "issues", "x": "examples", "f": "figures", "c": "claims", "p": "pages"}


def apply_rows(rows):
    for uid, change in rows.items():
        publication, tail = uid.rsplit("-", 1)
        path = ROOT / "ledger" / publication / f"{KINDS[tail[0]]}.jsonl"
        lines = [json.loads(line) for line in parts.read(path).splitlines()]
        hits = [row for row in lines if row["uid"] == uid]
        if len(hits) != 1:
            sys.exit(f"{uid}: expected one row, found {len(hits)}")
        hits[0].update(change)
        parts.write_lines(path, "".join(json.dumps(row, ensure_ascii=False) + "\n" for row in lines))


def apply_text(edits):
    for name, old, new in edits:
        path = ROOT / name
        text = path.read_text()
        if new in text:
            continue
        if text.count(old) != 1:
            sys.exit(f"{name}: expected one match, found {text.count(old)}: {old[:60]}")
        path.write_text(text.replace(old, new))


corrections = json.loads(Path(sys.argv[1]).read_text())
apply_rows(corrections.get("rows", {}))
apply_text(corrections.get("text", []))
print("rows", len(corrections.get("rows", {})), "text edits", len(corrections.get("text", [])))
