"""Turn one Google Patents page into numbered text and structured claims.

Usage: build_corpus.py PUBLICATION PAGE.html OUTDIR
Writes OUTDIR/text.md, OUTDIR/claims.json and OUTDIR/meta.json.
Extraction only: nothing here counts as reading or verification.
"""
import html
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

pub, src, out = sys.argv[1], Path(sys.argv[2]).read_text(encoding="utf-8"), Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)

BLOCK = {"div", "p", "li", "ul", "ol", "heading", "h1", "h2", "h3", "tr", "table", "section", "description-of-drawings"}
VOID = {"img", "br", "meta", "link", "hr", "input"}


class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts, self.skip = [], 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get("class") or ""
        if self.skip:
            if tag not in VOID:
                self.skip += 1
            return
        if "google-src-text" in cls:
            self.skip = 1
            return
        if tag in BLOCK:
            self.parts.append("\n")
        num = a.get("num") or ""
        if "description-paragraph" in cls or "description-line" in cls:
            self.parts.append(f"[{num or a.get('id') or 'p'}] ")
        if tag == "img":
            self.parts.append(f" <<IMAGE {a.get('id') or a.get('alt') or ''} {(a.get('src') or '')[-60:]}>> ")
        if tag in ("math", "maths"):
            self.parts.append(" <<MATH ")
        if tag in ("sub", "msub"):
            self.parts.append("_{")
        if tag in ("sup", "msup"):
            self.parts.append("^{")
        if tag == "td":
            self.parts.append(" | ")

    def handle_endtag(self, tag):
        if self.skip:
            if tag not in VOID:
                self.skip -= 1
            return
        if tag in ("math", "maths"):
            self.parts.append(" >> ")
        if tag in ("sub", "msub", "sup", "msup"):
            self.parts.append("}")
        if tag in BLOCK:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(re.sub(r"\s+", " ", data))

    def text(self):
        joined = "".join(self.parts)
        joined = re.sub(r"[ \t]+", " ", joined)
        return re.sub(r"\n[\s]*", "\n", joined).strip()


def plain(fragment):
    p = Text()
    p.feed(fragment)
    return p.text()


def section(name):
    m = re.search(rf'<section itemprop="{name}".*?</section>', src, re.S)
    return m[0] if m else ""


abstract, description, claims_html = section("abstract"), section("description"), section("claims")
starts = [m.start() for m in re.finditer(r'<(?:div|li)[^>]*\bid="(?:[A-Z]*CLM-|c-en|c-de)[^"]*"[^>]*>', claims_html)]
claims = []
for i, s in enumerate(starts):
    body = claims_html[s : starts[i + 1] if i + 1 < len(starts) else len(claims_html)]
    num = re.search(r'num="([^"]+)"', body[:300])
    text = re.sub(r"\n+", "\n", plain(body))
    refs = sorted({int(x) for x in re.findall(r"(?:claims?|Anspr(?:uch|üche)n?)\s+(\d+)", text, re.I)})
    claims.append({"entry": i + 1, "num": num[1] if num else "", "machine_refs": refs, "text": text})


def itemprops(key):
    return [html.unescape(re.sub("<[^>]+>", "", x)).strip() for x in re.findall(rf'itemprop="{key}"[^>]*>(.*?)<', src, re.S)]


title = re.search(r"<title>(.*?)</title>", src, re.S)
meta = {
    "publication": pub,
    "title": html.unescape(title[1]).strip() if title else "",
    "assignee": itemprops("assigneeOriginal") + itemprops("assigneeCurrent"),
    "inventors": itemprops("inventor"),
    "dates": re.findall(r'<time itemprop="(\w+)" datetime="([^"]+)"', src)[:12],
    "claim_entries": len(claims),
    "description_chars": len(plain(description)),
    "inline_images": len(re.findall("<img", description)),
}
lines = [f"# {pub} {meta['title']}", "", "## ABSTRACT", plain(abstract), "", "## DESCRIPTION", plain(description), "", "## CLAIMS"]
for c in claims:
    lines += [f"### entry {c['entry']} (printed num {c['num']})", c["text"], ""]
(out / "text.md").write_text("\n".join(lines), encoding="utf-8")
(out / "claims.json").write_text(json.dumps(claims, ensure_ascii=False, indent=1), encoding="utf-8")
(out / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
print(pub, "claims", len(claims), "description chars", meta["description_chars"], "inline images", meta["inline_images"])
