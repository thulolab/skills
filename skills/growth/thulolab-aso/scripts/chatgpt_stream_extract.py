#!/usr/bin/env python3
import argparse
import json
import re
from urllib.parse import urlparse


def find(node, key, found):
    if isinstance(node, dict):
        for name, value in node.items():
            if name == key:
                found.append(value)
            find(value, key, found)
    elif isinstance(node, list):
        for value in node:
            find(value, key, found)
    elif isinstance(node, str) and node[:1] in "{[":
        try:
            find(json.loads(node), key, found)
        except ValueError:
            pass
    return found


def short(url):
    parsed = urlparse(url)
    return (parsed.netloc + parsed.path)[:110]


def candidate_pages(lines):
    pages = []
    for groups in find(lines, "searchSources", []):
        for source in groups if isinstance(groups, list) else [groups]:
            for group in source.get("groups", []):
                for entry in group.get("entries", []):
                    pages.append((short(entry["url"]), entry.get("title", "")))
    return pages


def cited_pages(contents):
    cited = []
    for refs in find(contents[-1:] if contents else [], "references", []):
        for ref in refs if isinstance(refs, list) else [refs]:
            for url in find(ref, "url", []):
                if isinstance(url, str) and url.startswith("http"):
                    cited.append(short(url))
    return cited


def summarise(path, brand):
    with open(path) as handle:
        lines = [json.loads(line) for line in handle if line.strip()]
    contents = [d for d in lines if d.get("type") == "content"]
    parts = [d.get("markdown") or "" for d in contents]
    parts += [t for t in find(contents, "fallbackMarkdown", []) if isinstance(t, str)]
    parts += [t for t in find(contents, "title", []) if isinstance(t, str)]
    answer = " ".join(parts)
    candidates = candidate_pages(lines)
    cited = cited_pages(contents)
    image_queries = list(dict.fromkeys(find(lines, "image_search_query", [])))
    image_hosts = list(dict.fromkeys(
        urlparse(u).netloc for u in find(lines, "original_content_url", []) if isinstance(u, str)
    ))
    out = [
        "# " + path,
        "brand_in_answer: %s" % bool(brand.search(answer)),
        "brand_in_candidates: %s" % any(brand.search(u + " " + t) for u, t in candidates),
        "answer_start: " + re.sub(r"\s+", " ", answer)[:500],
        "candidates (%d):" % len(candidates),
    ]
    out += ["  - %s | %s" % (u, t[:80]) for u, t in dict.fromkeys(candidates)]
    out.append("cited (%d):" % len(set(cited)))
    out += ["  - " + u for u in dict.fromkeys(cited)]
    out.append("image_queries: " + " || ".join(image_queries))
    out.append("image_source_hosts: " + ", ".join(image_hosts[:25]))
    return "\n".join(out)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("files", nargs="+")
    parser.add_argument("--brand", required=True)
    args = parser.parse_args()
    brand = re.compile(args.brand, re.I)
    print("\n\n".join(summarise(path, brand) for path in args.files))


if __name__ == "__main__":
    main()
