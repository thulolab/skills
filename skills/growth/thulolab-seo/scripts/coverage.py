import argparse
import csv
import datetime as dt
import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

sys.dont_write_bytecode = True
sys.path[:0] = [str(Path(__file__).resolve().parent / "assurance")]

from phrases import COLUMNS, normalise, read_phrases, says
from reading import UNREADABLE, Malformed, csv_rows, need, read_json

NAMES = {"phrase": ("phrase", "keyword", "query", "top queries"), "value": ("impressions", "volume", "search volume", "value"), "position": ("position", "rank"), "page": ("page", "url", "ranking page")}
SKIPPED = ("script", "style", "template", "noscript", "svg")
INLINE = ("a", "abbr", "b", "code", "em", "i", "mark", "small", "span", "strong", "sub", "sup")


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.language, self.canonical, self.hidden, self.moved = "", "", False, False
        self.head, self.body, self.inside = [], [], []

    def handle_starttag(self, tag, attrs):
        found = {name: value or "" for name, value in attrs}
        name = found.get("name", "").lower()
        if tag == "html":
            self.language = found.get("lang", "").lower().split("-")[0]
        if tag == "link" and "canonical" in found.get("rel", "").lower().split():
            self.canonical = found.get("href", "")
        if tag == "meta" and name in ("robots", "googlebot") and {"noindex", "none"} & {word.strip() for word in found.get("content", "").lower().split(",")}:
            self.hidden = True
        if tag == "meta" and name == "description":
            self.head.append(found.get("content", ""))
        if tag == "meta" and found.get("http-equiv", "").lower() == "refresh":
            self.moved = True
        if tag in ("title", "h1") and not self.skipping():
            self.head.append("")
        if tag in ("title", "h1", *SKIPPED):
            self.inside.append(tag)
        self.gap(tag)

    def skipping(self):
        return any(tag in self.inside for tag in SKIPPED)

    def add(self, text):
        if "title" in self.inside or "h1" in self.inside:
            self.head[-1] += text
        else:
            self.body.append(text)

    def gap(self, tag):
        if tag not in INLINE and not self.skipping():
            self.add(" ")

    def handle_endtag(self, tag):
        if tag in self.inside:
            self.inside.remove(tag)
        self.gap(tag)

    def handle_data(self, data):
        if not self.skipping():
            self.add(data)


def address(path, build, site):
    name = path.relative_to(build).as_posix()
    return f"https://{site}/" + (name[:-len("index.html")] if name.endswith("index.html") else name[:-len(".html")])


def read_site(build, site):
    pages, unread = [], []
    for path in sorted(build.rglob("*.html")):
        page, name = Page(), path.relative_to(build).as_posix()
        try:
            page.feed(path.read_bytes().decode("utf-8"))
            page.close()
        except UnicodeError:
            unread.append(name)
            continue
        here = address(path, build, site)
        if page.hidden or page.moved or (page.canonical and urlsplit(urljoin(here, page.canonical)).path.rstrip("/") != urlsplit(here).path.rstrip("/")):
            continue
        head = [text for text in map(normalise, page.head) if text]
        if not page.language or not head:
            unread.append(name)
            continue
        pages.append({"url": urljoin(here, page.canonical) if page.canonical else here, "language": page.language, "head": head, "body": normalise("".join(page.body))})
    return pages, unread


def match(args):
    need(args.build.is_dir(), f"{args.build} is not a folder")
    pages, unread = read_site(args.build, args.site)
    need(pages, f"{args.build} holds no page that search may index")
    rows, counts = [], {"head": 0, "body": 0, "nowhere": 0}
    for text, language in dict.fromkeys((text, language) for text, _, language in read_phrases(args.phrases)):
        own = [page for page in pages if page["language"] == language]
        head = [page["url"] for page in own if any(says(part, text, language) for part in page["head"])]
        body = [page["url"] for page in own if says(page["body"], text, language)]
        place = "head" if head else "body" if body else "nowhere"
        counts[place] += 1
        rows.append({"phrase": text, "language": language, "place": place, "pages": head or body})
    print(", ".join(f"{count} {place}" for place, count in counts.items()) + f", {len(rows)} phrases on {len(pages)} pages, {len(unread)} unread", file=sys.stderr)
    return {"site": args.site, "on": args.on, "pages": [{"url": page["url"], "language": page["language"]} for page in pages], "unread": unread, "phrases": rows}


def cell(row, names, what):
    found = [index for index, name in enumerate(names) if name.strip().lower() in NAMES[what]]
    need(len(found) < 2, f"two columns could be the {what}: {', '.join(names[index] for index in found)}")
    return row[found[0]].strip() if found else ""


def plain(value):
    text = value.replace(",", "")
    return "" if text in ("0", "-") else text


def collect(args):
    out = csv.writer(sys.stdout, lineterminator="\n")
    out.writerow(COLUMNS)
    for source in read_json(args.sources, ("sources", "quotes", "results"))["sources"]:
        path = args.sources.parent / source["ref"]
        if not source["ref"].endswith(".csv") or not path.is_file():
            print(f"{source['id']}: {source['ref']} is not a CSV beside sources.json. Add its phrases by hand", file=sys.stderr)
            continue
        lines = csv_rows(path)
        names, kept = next(lines, []), 0
        need(any(name.strip().lower() in NAMES["phrase"] for name in names), f"{source['ref']} has no column for the phrase. Call it phrase, keyword or query")
        for row in lines:
            need(len(row) == len(names), f"{source['ref']} line {lines.line_num} has the wrong number of cells")
            out.writerow([cell(row, names, "phrase"), source["country"], source["language"], source["id"], plain(cell(row, names, "value")), cell(row, names, "position"), cell(row, names, "page")])
            kept += 1
        print(f"{source['id']}: {kept} rows, sources.json says {source['rows']}", file=sys.stderr)


def demand(seen, kinds):
    observed = [one["value"] for one in seen if one["value"] and kinds.get(one["source"]) == "search-console"]
    guessed = [one["value"] for one in seen if one["value"]]
    return {"observed": max(observed)} if observed else {"estimate": max(guessed)} if guessed else "unknown"


def draft(args):
    kinds = {source["id"]: source["kind"] for source in read_json(args.folder / "sources.json", ("sources", "quotes", "results"))["sources"]}
    phrases = read_phrases(args.folder / "phrases.csv")
    return {"judge": {"by": "", "on": dt.date.today().isoformat()}, "groups": [], "phrases": [
        {"phrase": text, "country": country, "language": language, "group": None, "demand": demand(seen, kinds), "recurring": False} for (text, country, language), seen in phrases.items()
    ]}


parser = argparse.ArgumentParser(description="Collect phrases, match them to the built pages, and draft the decision record.")
commands = parser.add_subparsers(required=True)
one = commands.add_parser("collect", help="print phrases.csv from the exports named in sources.json")
one.add_argument("sources", type=Path)
one.set_defaults(run=collect)
one = commands.add_parser("match", help="print coverage.json: where each phrase stands on the built pages")
one.add_argument("phrases", type=Path)
one.add_argument("build", type=Path)
one.add_argument("--site", required=True)
one.add_argument("--on", default=dt.date.today().isoformat())
one.set_defaults(run=match)
one = commands.add_parser("draft", help="print decisions.json with every phrase and its demand, still without groups")
one.add_argument("folder", type=Path)
one.set_defaults(run=draft)
args = parser.parse_args()
try:
    found = args.run(args)
except (Malformed, KeyError, TypeError, AttributeError, *UNREADABLE) as error:
    parser.error(str(error))
if found is not None:
    print(json.dumps(found, indent=2, ensure_ascii=False))
