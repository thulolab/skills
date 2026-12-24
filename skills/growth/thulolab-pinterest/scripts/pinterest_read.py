#!/usr/bin/env python3
import argparse
import csv
import datetime
import json
import math
import re
import statistics
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

COLUMNS = ["id", "title", "layout", "impressions", "pin_clicks", "saves", "outbound", "copies"]
METRICS = {
    "impressions": "impressionFloat",
    "pin_clicks": "pinClickFloat",
    "saves": "saveFloat",
    "outbound": "outboundClickFloat",
}
WEEK = datetime.timedelta(days=7)


def load(path):
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def number(value):
    text = str(value or 0).strip().lower().replace(",", "")
    if text.endswith("k"):
        return float(text[:-1]) * 1000
    if text.endswith("m"):
        return float(text[:-1]) * 1000000
    return float(text or 0)


def top_pin_rows(document):
    for name, body in (document.get("data") or {}).items():
        if "TopPins" not in name:
            continue
        for rows in (body.get("data") or {}).values():
            if isinstance(rows, list):
                yield from rows


def extract(args):
    pins = {}
    for path in args.files:
        try:
            document = load(path)
        except json.JSONDecodeError:
            continue
        for row in top_pin_rows(document):
            pin = row["pin"]
            entry = pins.setdefault(pin["entityId"], {
                "id": pin["entityId"],
                "title": (pin.get("title") or pin.get("gridTitle") or "").strip(),
                "layout": "", "copies": "no",
            })
            if (row.get("metadata") or {}).get("canonicalized"):
                entry["copies"] = "yes"
            for column, key in METRICS.items():
                value = (row.get("metrics") or {}).get(key)
                if value is not None:
                    entry[column] = max(value, entry.get(column, 0))
    if not pins:
        sys.exit("no top-pin rows found: save the analytics responses whose name holds TopPins")
    with open(args.output, "w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, COLUMNS, restval=0)
        writer.writeheader()
        writer.writerows(sorted(pins.values(), key=lambda pin: -pin.get("outbound", 0)))
    print(f"{len(pins)} pins in {args.output}: fill the layout column, then run layouts")


def layouts(args):
    with open(args.file, newline="", encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))
    blank = [row["id"] for row in rows if not (row.get("layout") or "").strip()]
    if blank:
        sys.exit(f"{len(blank)} pins have no layout, first {blank[0]}: look at each image and name it")
    groups = {}
    for row in rows:
        groups.setdefault(row["layout"].strip(), []).append({key: number(row.get(key)) for key in METRICS} | {"title": row["title"]})
    print("layout | pins | impressions | median | pin click rate | saves | outbound | outbound rate | best pin's share")
    order = sorted(groups.items(), key=lambda item: -sum(pin["outbound"] for pin in item[1]))
    for name, pins in order:
        total = {key: sum(pin[key] for pin in pins) for key in METRICS}
        shown = total["impressions"] or 1
        best = max(pins, key=lambda pin: pin["outbound"])
        share = f"{best['outbound'] / total['outbound']:.0%} {best['title'][:40]}" if total["outbound"] else "none"
        median = statistics.median(pin["impressions"] for pin in pins)
        print(f"{name} | {len(pins)} | {total['impressions']:.0f} | {median:.0f} | {total['pin_clicks'] / shown:.1%} | "
              f"{total['saves']:.0f} | {total['outbound']:.0f} | {total['outbound'] / shown:.2%} | {share}")
    outbound = sum(pin["outbound"] for pins in groups.values() for pin in pins)
    if outbound < 100:
        print(f"only {outbound:.0f} outbound clicks in all: treat the order as a lead, not a result")


def searches(args):
    today = datetime.date.fromisoformat(args.today)
    pins, queries = {}, load(args.file)
    for query, found in queries.items():
        for pin in found.get("pins") or []:
            entry = pins.setdefault(pin["id"], {**pin, "queries": []})
            entry["queries"].append(query)
    for pin in pins.values():
        created = datetime.datetime.strptime(pin["created"][5:16], "%d %b %Y").date()
        pin["saves"] = pin.get("saves") or 0
        pin["rate"] = pin["saves"] / max(0.5, (today - created).days / 30.4)
        pin["linkless"] = not pin.get("link") or (pin.get("domain") or "").lower() == "uploaded by user"

    def show(title, chosen):
        print(f"\n{title}: {len(chosen)}")
        for pin in sorted(chosen, key=lambda pin: -pin["rate"])[:args.top]:
            print(f"{pin['rate']:.0f} a month | {pin['saves']} saves | {pin.get('domain')} | {(pin.get('title') or pin.get('alt') or '')[:70]} | {pin['queries'][0]}")

    show("Linkless demand", [pin for pin in pins.values() if pin["linkless"]])
    show("Rivals with a link", [pin for pin in pins.values() if not pin["linkless"]])
    print("\nsearch | pins | median saves")
    rows = []
    for query, found in queries.items():
        saves = [pins[pin["id"]]["saves"] for pin in found.get("pins") or []]
        rows.append((statistics.median(saves) if saves else -1, query, len(saves)))
    for median, query, count in sorted(rows, reverse=True):
        print(f"{query} | {count} | {'no results read' if median < 0 else f'{median:.0f}'}")


def percent(ratio):
    return "10000%+" if ratio >= 100 else f"{ratio:+.0%}"


def rising(args):
    want, skip = re.compile(args.want, re.I), re.compile(args.skip or r"(?!)", re.I)
    windows, limited = {}, 0
    for key, found in load(args.file).items():
        keyword, end, preset, country = key.split("|")
        if country != args.country:
            continue
        if found.get("status", 200) != 200:
            limited += 1
        for term, size, week, month, year, season in found["values"]:
            if want.search(term) and not skip.search(term):
                windows.setdefault(end, {})[term] = (month or 0, year or 0)
    if limited:
        print(f"WARNING {limited} calls failed: collect them again before reading this as a full list")
    if not windows:
        sys.exit(f"no terms for {args.country}: check --country and --want")
    for end in sorted(windows):
        terms = sorted(windows[end].items(), key=lambda item: -item[1][0])[:args.top]
        print(f"\n{args.country} {end} (month, year)")
        print("; ".join(f"{term} {percent(month)}, {percent(year)}" for term, (month, year) in terms))


def correlation(left, right):
    a, b = statistics.fmean(left), statistics.fmean(right)
    spread = math.sqrt(sum((x - a) ** 2 for x in left) * sum((y - b) ** 2 for y in right))
    return sum((x - a) * (y - b) for x, y in zip(left, right)) / spread if spread else 0.0


def compare(args):
    scores, same = [], 0
    print("term | correlation | Pinterest peak week | Google peak week")
    for term, curves in load(args.file).items():
        pinterest = {datetime.date.fromisoformat(day) - WEEK: value for day, value in curves["pinterest"]}
        google = {datetime.date.fromisoformat(day): value for day, value in curves["google"]}
        weeks = sorted(pinterest.keys() & google.keys())
        if len(weeks) < 26:
            print(f"{term} | only {len(weeks)} shared weeks: collect a year from both")
            continue
        score = correlation([pinterest[week] for week in weeks], [google[week] for week in weeks])
        peaks = [max(curve, key=curve.get) for curve in (pinterest, google)]
        scores.append(score)
        same += peaks[0] == peaks[1]
        print(f"{term} | {score:.2f} | {peaks[0]} | {peaks[1]}")
    if not scores:
        sys.exit("nothing to compare")
    print(f"median correlation {statistics.median(scores):.2f}, same peak week {same} of {len(scores)}")


def status(url):
    request = urllib.request.Request(url, headers={"User-Agent": "link-check"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code
    except (urllib.error.URLError, TimeoutError) as error:
        return str(getattr(error, "reason", error))


def links(args):
    with open(args.file, newline="", encoding="utf-8") as handle:
        first = handle.readline()
        handle.seek(0)
        if "link" in [name.strip() for name in first.split(",")]:
            found = [row["link"] for row in csv.DictReader(handle)]
        else:
            found = [line.strip() for line in handle if line.strip()]
    urls = sorted({url.split("#")[0] for url in found})
    if not urls:
        sys.exit("no links to check")
    with ThreadPoolExecutor(8) as pool:
        dead = [(url, code) for url, code in zip(urls, pool.map(status, urls)) if code != 200]
    for url, code in dead:
        print(f"{code} {url}")
    print(f"{len(urls) - len(dead)} of {len(urls)} links are live")
    sys.exit(1 if dead else 0)


def main():
    parser = argparse.ArgumentParser(prog="pinterest_read.py")
    commands = parser.add_subparsers(required=True)

    def command(name, run):
        sub = commands.add_parser(name)
        sub.set_defaults(run=run)
        return sub

    sub = command("extract", extract)
    sub.add_argument("files", nargs="+")
    sub.add_argument("-o", "--output", required=True)
    command("layouts", layouts).add_argument("file")
    sub = command("searches", searches)
    sub.add_argument("file")
    sub.add_argument("--today", default=datetime.date.today().isoformat())
    sub.add_argument("--top", type=int, default=30)
    sub = command("rising", rising)
    sub.add_argument("file")
    sub.add_argument("--country", default="US")
    sub.add_argument("--want", default=".")
    sub.add_argument("--skip")
    sub.add_argument("--top", type=int, default=30)
    command("compare", compare).add_argument("file")
    command("links", links).add_argument("file")
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
