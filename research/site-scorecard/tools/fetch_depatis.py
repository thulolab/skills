"""Fetch single-page PDFs of one record from DEPATISnet. Usage: fetch_depatis.py DOCID PAGES OUTDIR. PAGES 0 reads the page count from the viewer."""
import concurrent.futures as cf
import html
import re
import subprocess as sp
import sys
import urllib.parse as up
from pathlib import Path

docid, pages, out = sys.argv[1], int(sys.argv[2]), Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
jar = str(out / "cookies.txt")
BASE = "https://depatisnet.dpma.de"


def get(url, dest, limit=20):
    sp.run(["curl", "-Ls", "--max-time", str(limit), "-b", jar, "-c", jar, url, "-o", str(dest)], check=False)
    return dest.read_bytes() if dest.exists() else b""


first = get(f"{BASE}/DepatisNet/depatisnet?action=pdf&docid={docid}", out / "s1.html").decode("latin1")
frame = re.search(r"src='(/DepatisNet/[^']+)", first)
if not frame:
    sys.exit("no frame in the first response; see s1.html")
second = get(BASE + html.unescape(frame[1]), out / "s2.html").decode("latin1")
viewer = up.unquote(re.search(r"viewer.html\?file=([^'&#]+)", second)[1])
if viewer.startswith("/"):
    viewer = BASE + viewer

if not pages:
    pages = int(re.search(r"NrFaxPages=(\d+)", viewer)[1])


def page(n):
    dest = out / f"{n:03d}.pdf"
    if dest.exists() and dest.read_bytes()[:4] == b"%PDF":
        return n, "kept"
    url = viewer.replace("_1.pdf", f"_{n}.pdf").replace("pdfpage=1&", f"pdfpage={n}&")
    sp.run(["curl", "-Ls", "--max-time", "20", "-b", jar, url, "-o", str(dest)], check=False)
    ok = dest.exists() and dest.read_bytes()[:4] == b"%PDF"
    return n, "ok" if ok else "FAILED"


with cf.ThreadPoolExecutor(6) as pool:
    results = list(pool.map(page, range(1, pages + 1)))
bad = [n for n, state in results if state == "FAILED"]
print(f"{docid}: {pages - len(bad)} of {pages} pages; failed: {bad}")
sys.exit(1 if bad else 0)
