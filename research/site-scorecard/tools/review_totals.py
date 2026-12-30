import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import parts
PUBS = sorted(path.name for path in (ROOT / "ledger").iterdir() if path.is_dir())
KINDS = {"claims": "claims", "equations": "equations", "examples": "examples", "figures": "figures"}

total = Counter()
print("| Publication | Rows read again | Confirmed | Corrected | Ambiguous |")
print("|---|---:|---:|---:|---:|")
for pub in PUBS:
    path = ROOT / "review" / f"{pub}.jsonl"
    seen = [json.loads(line) for line in parts.read(path).splitlines()] if parts.files(path) else []
    counts = Counter(row["verdict"] for row in seen)
    total.update(counts)
    print(f"| {pub} | {len(seen)} | {counts['confirmed']} | {counts['corrected']} | {counts['ambiguous']} |")
print(f"| Total | {sum(total.values())} | {total['confirmed']} | {total['corrected']} | {total['ambiguous']} |")

cover = defaultdict(Counter)
for pub in PUBS:
    path = ROOT / "review" / f"{pub}.jsonl"
    ids = {json.loads(line)["uid"] for line in parts.read(path).splitlines()} if parts.files(path) else set()
    for kind in KINDS:
        for line in parts.read(ROOT / "ledger" / pub / f"{kind}.jsonl").splitlines():
            cover[kind][json.loads(line)["uid"] in ids] += 1
print()
for kind, counts in cover.items():
    print(kind, "read again", counts[True], "of", sum(counts.values()))
