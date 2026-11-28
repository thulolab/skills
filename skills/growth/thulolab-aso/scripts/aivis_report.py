#!/usr/bin/env python3
import argparse
import collections
import glob
import json
import os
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


def read_stream(path, brand):
    with open(path) as handle:
        lines = [json.loads(line) for line in handle if line.strip()]
    contents = [d for d in lines if d.get("type") == "content"]
    answer = " ".join(
        [d.get("markdown") or "" for d in contents]
        + [t for t in find(contents, "fallbackMarkdown", []) if isinstance(t, str)]
        + [t for t in find(contents, "title", []) if isinstance(t, str)]
    )
    urls = []
    for groups in find(lines, "searchSources", []):
        for source in groups if isinstance(groups, list) else [groups]:
            for group in source.get("groups", []):
                for entry in group.get("entries", []):
                    urls.append(entry["url"] + " " + entry.get("title", ""))
    domains = [urlparse(u.split()[0]).netloc.removeprefix("www.") for u in urls]
    return {
        "found": any(brand.search(u) for u in urls),
        "named": bool(brand.search(answer)),
        "domains": domains,
    }


def read_month(folder, brand):
    month = {}
    for path in sorted(glob.glob(os.path.join(folder, "p*.network-response"))):
        number = int(re.search(r"p(\d+)", os.path.basename(path)).group(1))
        try:
            month[number] = read_stream(path, brand)
        except (ValueError, KeyError) as error:
            month[number] = {"found": None, "named": None, "domains": [], "error": str(error)}
    return month


def yes_no(value):
    return "?" if value is None else ("yes" if value else "no")


def change_since(before, now):
    if before["named"] != now["named"]:
        return "now named" if now["named"] else "no longer named"
    if before["found"] != now["found"]:
        return "now found" if now["found"] else "no longer found"
    return ""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("folder")
    parser.add_argument("baseline", nargs="?")
    parser.add_argument("--brand", required=True)
    parser.add_argument("--unbranded-max", type=int)
    args = parser.parse_args()

    brand = re.compile(args.brand, re.I)
    now = read_month(args.folder, brand)
    base = read_month(args.baseline, brand) if args.baseline else {}
    print("| # | Found by search | Named | Top domains | Change since baseline |")
    print("|---|---|---|---|---|")
    for number, result in sorted(now.items()):
        top = ", ".join(d for d, _ in collections.Counter(result["domains"]).most_common(3)) or "none"
        change = change_since(base[number], result) if number in base else ""
        print("| %d | %s | %s | %s | %s |" % (number, yes_no(result["found"]), yes_no(result["named"]), top, change))
    limit = args.unbranded_max if args.unbranded_max is not None else max(now, default=0)
    unbranded = [r for n, r in now.items() if n <= limit]
    print("\nNamed in %d of %d unbranded prompts; found by search in %d." % (
        sum(bool(r["named"]) for r in unbranded), len(unbranded), sum(bool(r["found"]) for r in unbranded)))
    every = collections.Counter(d for r in now.values() for d in set(r["domains"]))
    print("\nDomains the search returned, by number of prompts:")
    for domain, count in every.most_common(20):
        print("- %s: %d" % (domain, count))


if __name__ == "__main__":
    main()
