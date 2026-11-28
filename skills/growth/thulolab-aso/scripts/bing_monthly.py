#!/usr/bin/env python3
import argparse
import datetime
import json
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://ssl.bing.com/webmaster/api.svc/json/"
CRAWL_FIELDS = [
    "CrawledPages", "CrawlErrors", "Code2xx", "Code301", "Code302", "Code4xx", "Code5xx",
    "BlockedByRobotsTxt", "DnsFailures", "ConnectionTimeout",
]


def read_key(service):
    result = subprocess.run(
        ["security", "find-generic-password", "-s", service, "-w"], capture_output=True, text=True
    )
    if result.returncode or not result.stdout.strip():
        sys.exit("no %s item in the Keychain" % service)
    return result.stdout.strip()


def call(key, method, site):
    url = BASE + method + "?" + urllib.parse.urlencode({"apikey": key, "siteUrl": site})
    try:
        with urllib.request.urlopen(url, timeout=60) as response:
            return json.load(response).get("d") or []
    except urllib.error.HTTPError as error:
        raise RuntimeError("%s HTTP %d" % (method, error.code)) from None
    except (OSError, ValueError) as error:
        raise RuntimeError("%s failed: %s" % (method, type(error).__name__)) from None


def to_day(text):
    match = re.search(r"/Date\((-?\d+)", text or "")
    if not match:
        return None
    return datetime.datetime.fromtimestamp(int(match.group(1)) / 1000, datetime.timezone.utc).date()


def print_table(head, rows):
    print("| " + " | ".join(head) + " |")
    print("|" + "---|" * len(head))
    for row in rows:
        print("| " + " | ".join(str(cell) for cell in row) + " |")
    print()


def in_month(rows, first, last):
    kept = []
    for row in rows:
        day = to_day(row.get("Date"))
        if day and first <= day <= last:
            kept.append(row)
    return kept


def sum_by(rows, field, first, last):
    totals = {}
    for row in in_month(rows, first, last):
        entry = totals.setdefault(row[field], [0, 0, 0.0])
        entry[0] += row.get("Clicks", 0)
        entry[1] += row.get("Impressions", 0)
        entry[2] += row.get("AvgImpressionPosition", 0) * row.get("Impressions", 0)
    return totals


def print_ranked(totals, label, top):
    ranked = sorted(totals.items(), key=lambda item: (-item[1][0], -item[1][1]))[:top]
    body = [(name, c, i, round(p / i, 1) if i else "") for name, (c, i, p) in ranked]
    print_table([label, "clicks", "impressions", "avg impression position"], body or [("none", 0, 0, "")])


def print_stats(key, site, first, last, top):
    for method, title, label in (("GetQueryStats", "Queries", "query"), ("GetPageStats", "Pages", "page")):
        print("### %s (%s), top %d by clicks\n" % (title, method, top))
        try:
            totals = sum_by(call(key, method, site), "Query", first, last)
        except RuntimeError as error:
            print("Failed:", error, "\n")
            continue
        print("Total: %d clicks, %d impressions, %d distinct.\n" % (
            sum(v[0] for v in totals.values()), sum(v[1] for v in totals.values()), len(totals)))
        print_ranked(totals, label, top)


def print_crawl(key, site, first, last):
    print("### Crawl (GetCrawlStats)\n")
    try:
        rows = sorted(in_month(call(key, "GetCrawlStats", site), first, last), key=lambda r: to_day(r["Date"]))
    except RuntimeError as error:
        print("Failed:", error, "\n")
        return
    if not rows:
        print("No crawl rows for the month.\n")
        return
    latest = rows[-1]
    body = [(f, sum(r.get(f, 0) for r in rows)) for f in CRAWL_FIELDS]
    body.append(("pages in index, %s" % to_day(latest["Date"]), latest.get("InIndex", 0)))
    body.append(("inbound links, %s" % to_day(latest["Date"]), latest.get("InLinks", 0)))
    print_table(["measure", "month total"], body)


def print_feeds(key, site):
    print("### Sitemaps and feeds (GetFeeds)\n")
    try:
        feeds = call(key, "GetFeeds", site)
    except RuntimeError as error:
        print("Failed:", error, "\n")
        return
    body = [
        (f.get("Url"), f.get("Type"), f.get("Status"), to_day(f.get("Submitted")), to_day(f.get("LastCrawled")), f.get("Compressed"))
        for f in feeds
    ]
    print_table(["url", "type", "status", "submitted", "last crawled", "compressed"], body or [("none", "", "", "", "", "")])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("month", nargs="?", default=datetime.date.today().strftime("%Y-%m"))
    parser.add_argument("--site", action="append", required=True)
    parser.add_argument("--keychain-service", default="bing-webmaster-api")
    parser.add_argument("--top", type=int, default=25)
    args = parser.parse_args()

    first = datetime.datetime.strptime(args.month, "%Y-%m").date()
    last = (first.replace(day=28) + datetime.timedelta(days=4)).replace(day=1) - datetime.timedelta(days=1)
    key = read_key(args.keychain_service)
    print("# Bing Webmaster, %s\n" % args.month)
    print("Pulled %s from the Bing Webmaster API for %s to %s. Daily rows are summed over the month.\n" % (datetime.date.today(), first, last))
    for site in args.site:
        print("## %s\n" % site)
        print_stats(key, site, first, last, args.top)
        print_crawl(key, site, first, last)
        print_feeds(key, site)


if __name__ == "__main__":
    main()
