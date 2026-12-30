"""Compare the pages each ledger says were opened with the page images the transcripts show were read.

Usage: audit_opened.py TRANSCRIPT_DIR
Prints counts and mismatches only. A successful image read is the evidence, not the ledger row.
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import parts
WORK = Path("/private/tmp/claude-501/s/806894080661/scratchpad")
opened = defaultdict(set)
for transcript in Path(sys.argv[1]).glob("a*.output"):
    pending = {}
    for line in transcript.open(encoding="utf-8", errors="replace"):
        try:
            content = json.loads(line).get("message", {}).get("content")
        except (json.JSONDecodeError, AttributeError):
            continue
        for part in content if isinstance(content, list) else []:
            if not isinstance(part, dict):
                continue
            if part.get("type") == "tool_use" and part.get("name") == "Read":
                path = part["input"].get("file_path", "")
                hit = re.search(r"/pages/([A-Z0-9]+)/p-0*(\d+)\.png$", path)
                hit = hit or re.search(r"/(DE212024000601U1)/s0*(\d+)\.png$", path.replace("/de601/", "/DE212024000601U1/"))
                if hit:
                    pending[part["id"]] = (hit[1], int(hit[2]))
            if part.get("type") == "tool_result" and part.get("tool_use_id") in pending:
                body = part.get("content")
                has_image = isinstance(body, list) and any(isinstance(b, dict) and b.get("type") == "image" for b in body)
                if has_image and not part.get("is_error"):
                    pub, page = pending[part["tool_use_id"]]
                    opened[pub].add(page)
total = seen = claimed = 0
for folder in sorted((WORK / "pages").iterdir()):
    pub, pages = folder.name, {int(p.stem[2:]) for p in folder.glob("p-*.png")}
    ledger = ROOT / "ledger" / pub / "pages.jsonl"
    rows = {json.loads(l)["pdf_page"] for l in parts.read(ledger).splitlines() if l.strip()} if parts.files(ledger) else set()
    total, seen, claimed = total + len(pages), seen + len(pages & opened[pub]), claimed + len(rows)
    print(f"{pub}: pages {len(pages)}, image reads {len(pages & opened[pub])}, ledger rows {len(rows)}, claimed without a read {sorted(rows - opened[pub])}, never read {sorted(pages - opened[pub]) if len(opened[pub]) else 'all'}")
print(f"TOTAL pages {total}, image reads {seen}, ledger rows {claimed}")
