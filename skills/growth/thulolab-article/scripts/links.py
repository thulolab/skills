#!/usr/bin/env python3
import argparse
import hashlib
import json
import re
import sys
from collections import Counter, deque
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit


def clean(text):
    return " ".join(text.split())


def key(path):
    return re.sub(r"/index[.]html$", "/", unquote(path)).rstrip("/") or "/"


def localized(lang):
    return lang.casefold().split("-")[0]


class Page(HTMLParser):
    def __init__(self, file, url):
        super().__init__()
        self.url = url
        self.stack = []
        self.links = []
        self.ids = Counter()
        self.lang = ""
        self.canonical = ""
        self.base = url
        self.indexable = True
        self.text = []
        self.body = []
        self.article = False
        self.current = None
        data = file.read_bytes()
        self.digest = hashlib.sha256(data).hexdigest()
        self.feed(data.decode("utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = {k: v or "" for k, v in attrs}
        if a.get("id"):
            self.ids[a["id"]] += 1
        if tag == "base" and a.get("href"):
            self.base = urljoin(self.url, a["href"])
        if tag == "html":
            self.lang = localized(a.get("lang", ""))
        if tag == "link" and "canonical" in a.get("rel", "").lower().split():
            self.canonical = urljoin(self.url, a.get("href", ""))
        if tag == "meta" and a.get("name", "").lower() in ("robots", "googlebot"):
            if re.search(r"\b(noindex|none)\b", a.get("content", ""), re.I):
                self.indexable = False
        if tag == "img" and self.current:
            self.current["words"].append(a.get("alt", ""))
        if tag in "area base br col embed hr img input link meta param source track wbr".split():
            return
        hidden = "hidden" in a or a.get("aria-hidden") == "true" or tag in ("script", "style", "template", "noscript")
        self.stack.append((tag, hidden))
        if any(flag for _, flag in self.stack):
            return
        if tag == "article":
            self.article = True
        if tag == "a" and "href" in a:
            tags = {name for name, _ in self.stack}
            zone = next((name for name in ("nav", "footer", "header", "aside", "article", "main") if name in tags), "site")
            if "hreflang" in a or "alternate" in a.get("rel", "").split():
                zone = "alternate"
            self.current = dict(href=a["href"], zone=zone, words=[], label=a.get("aria-label", ""), download="download" in a)
            self.links.append(self.current)

    def handle_data(self, text):
        if any(flag for _, flag in self.stack):
            return
        if self.current:
            self.current["words"].append(text)
        tags = {tag for tag, _ in self.stack}
        if "main" in tags or "article" in tags:
            self.text.append(text)
            if "article" in tags and not tags.intersection({"nav", "footer", "aside"}):
                self.body.append(text)

    def handle_endtag(self, tag):
        if tag == "a":
            self.current = None
        for i in reversed(range(len(self.stack))):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break


def review(report, page, record):
    errors = report["errors"]
    if record.get("revision") != page.digest:
        errors.append("Review belongs to a different build. Read the changed article again.")
    decisions = record.get("links", {})
    for row in report["body"]:
        choice = decisions.get(row["target"], {})
        if choice.get("label") != row["label"] or not clean(choice.get("need", "")):
            errors.append("Review the exact link label and reader need for " + row["target"])
        if choice.get("revision") != row["revision"]:
            errors.append("Recheck the changed destination " + row["target"])
    if set(decisions) != {row["target"] for row in report["body"]}:
        errors.append("Review exactly the current body links")
    readers = record.get("readers", [])
    names = [clean(r.get("by", "")).casefold() for r in readers]
    if len(set(names)) < 2 or not all(names) or len(names) != len(set(names)):
        errors.append("Use at least two different named readers")
    text = clean(" ".join(page.body if page.article else page.text))
    for field in ("answer", "moment"):
        if not clean(record.get(field, "")) or clean(record[field]) not in text:
            errors.append("Missing reviewed " + field + " in rendered article")
    for reader in readers:
        for field in ("expected", "continuedBecause", "tookAway"):
            if not clean(reader.get(field, "")):
                errors.append("Missing reader observation " + field)
        quotes = [clean(reader.get(k, "")) for k in ("opening", "turn", "payoff")]
        cursor = 0
        for quote in quotes:
            pos = text.find(quote, cursor)
            if len(quote) < 12 or pos < 0:
                errors.append("Reader passages must occur in order in the article: " + quote)
                break
            if cursor == 0 and pos > 700:
                errors.append("Opening evidence must come from the first 700 characters")
            cursor = pos + len(quote)
        if reader.get("unresolved") != []:
            errors.append("Resolve and retest each reader concern")


def inspect(args):
    selected = urlsplit(args.url)
    if selected.scheme not in ("http", "https") or not selected.netloc or selected.query or selected.fragment:
        raise ValueError("Pass the full public URL of one article without a query or fragment")
    origin = selected.scheme + "://" + selected.netloc
    selected_key = key(selected.path)
    pages = {}
    for file in sorted(args.build.rglob("*.html")):
        name = "/" + file.relative_to(args.build).as_posix()
        path = name[:-10] if name.endswith("/index.html") else name
        if key(path) in pages:
            raise ValueError("Ambiguous built path " + path)
        pages[key(path)] = Page(file, origin + path)
    for path, page in list(pages.items()):
        if path.endswith(".html") and path[:-5] not in pages:
            pages[path[:-5]] = page
    if selected_key not in pages:
        raise ValueError("Article missing from build: " + args.url)
    own = pages[selected_key]
    report = dict(url=args.url, revision=own.digest, incoming=[], body=[], other=[], route=[], errors=[])
    errors = report["errors"]
    if not own.indexable or own.canonical and own.canonical != args.url:
        errors.append("Check article canonical and indexing")
    graph = {}
    labels = {}
    seen = set()
    for page in dict.fromkeys(pages.values()):
        graph[page] = set()
        for link in page.links:
            href = link["href"].strip()
            try:
                url = urlsplit(urljoin(page.base, href))
                if url.hostname != selected.hostname:
                    continue
            except ValueError:
                if page is own:
                    errors.append("Invalid URL " + href)
                continue
            target = pages.get(key(url.path))
            if target and target.indexable:
                graph[page].add(target)
            if page is not own and target is not own:
                continue
            if page is own and link["zone"] == "site":
                continue
            where = page.url + " -> " + href
            if url.netloc != selected.netloc or url.scheme != selected.scheme:
                errors.append("Wrong internal origin " + where)
            if not href or href == "#":
                errors.append("Empty link " + where)
            if not target:
                file = (args.build / unquote(url.path).lstrip("/")).resolve()
                if not file.is_relative_to(args.build.resolve()) or not file.is_file():
                    errors.append("Missing destination " + where)
                continue
            if url.fragment and target.ids[unquote(url.fragment)] != 1:
                errors.append("Missing or ambiguous fragment " + where)
            label = clean("".join(link["words"])) or clean(link["label"])
            zone = link["zone"]
            row = dict(source=page.url, zone=zone, label=label, target=url.path + ("#" + url.fragment if url.fragment else ""))
            if page is not own:
                if page.indexable:
                    report["incoming"].append(row)
                continue
            if zone != ("article" if own.article else "main") or link["download"]:
                report["other"].append(row)
                continue
            if target is own:
                if not url.fragment:
                    errors.append("Self-link without a section " + where)
                continue
            if not target.indexable:
                errors.append("Excluded destination " + where)
            if target.canonical and target.canonical != origin + url.path:
                errors.append("Use the canonical destination " + where)
            if own.lang and target.lang and target.lang != own.lang:
                errors.append("Label the language change with hreflang " + where)
            if not label or re.fullmatch(r"here|more|click here|read more|learn more|this article|link|aquí|ver más|leer más", label, re.I):
                errors.append("Use a descriptive label " + where)
            if labels.setdefault(label.casefold(), target) is not target:
                errors.append("One label points to different pages: " + label)
            if target in seen:
                errors.append("Repeated body destination " + where)
            seen.add(target)
            report["body"].append(dict(row, revision=target.digest))
    if len(seen) < args.min_links:
        errors.append(f"Found {len(seen)} distinct body pages, need {args.min_links}")
    if not report["incoming"]:
        errors.append("No inbound link from an indexable page")
    home = pages.get(key(args.home))
    queue = deque([[home]] if home and home.indexable else [])
    visited = {home}
    while queue:
        trail = queue.popleft()
        if trail[-1] is own:
            report["route"] = [p.url for p in trail]
            break
        for dest in sorted(graph[trail[-1]], key=lambda p: p.url):
            if dest not in visited:
                visited.add(dest)
                queue.append(trail + [dest])
    if not report["route"] or len(report["route"]) > args.max_depth + 1:
        errors.append(f"No indexable path within {args.max_depth} clicks of {args.home}")
    if args.review:
        review(report, own, json.loads(args.review.read_text(encoding="utf-8")))
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("build", type=Path)
    parser.add_argument("url")
    parser.add_argument("--home", default="/")
    parser.add_argument("--min-links", type=int, default=4)
    parser.add_argument("--max-depth", type=int, default=3)
    parser.add_argument("--review", type=Path)
    args = parser.parse_args()
    try:
        if args.min_links < 0 or args.max_depth < 1:
            raise ValueError("Invalid site link policy")
        result = inspect(args)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        sys.exit(int(bool(result["errors"])))
    except (ValueError, OSError, TypeError, AttributeError) as error:
        parser.error(str(error))
