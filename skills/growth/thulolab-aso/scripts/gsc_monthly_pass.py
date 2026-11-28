#!/usr/bin/env python3
import argparse
import datetime
import json
import os
import re
import subprocess
import urllib.error
import urllib.parse
import urllib.request

DEFAULT_HIGH_INTENT = (
    r"\b(app|apps|download|free|best|top|iphone|ipad|ios|offline|game|games|"
    r"printable|pdf|vs|alternative|reviews?)\b"
)
STOP_WORDS = {"a", "an", "the", "of", "for", "and", "in", "on", "to", "is", "what", "how", "about", "with"}
PAGE_SIZE = 25000


def access_token():
    token = os.environ.get("GSC_ACCESS_TOKEN")
    if token:
        return token
    try:
        return subprocess.check_output(
            ["gcloud", "auth", "application-default", "print-access-token"],
            stderr=subprocess.DEVNULL,
            text=True,
        ).strip()
    except (OSError, subprocess.CalledProcessError):
        return None


def explain_forbidden(detail):
    if "has not been used in project" in detail or "is disabled" in detail:
        return "the Search Console API is not enabled in the OAuth client's Google Cloud project"
    return "the token lacks the webmasters.readonly scope, or the account cannot see this property"


def fetch_api(prop, start, end):
    token = access_token()
    if not token:
        raise RuntimeError("no access token (set GSC_ACCESS_TOKEN or run gcloud application-default login)")
    url = "https://searchconsole.googleapis.com/webmasters/v3/sites/%s/searchAnalytics/query" % urllib.parse.quote(prop, safe="")
    rows = []
    start_row = 0
    while True:
        body = json.dumps({
            "startDate": start,
            "endDate": end,
            "dimensions": ["page", "query"],
            "rowLimit": PAGE_SIZE,
            "startRow": start_row,
        }).encode()
        request = urllib.request.Request(
            url, body, {"Authorization": "Bearer " + token, "Content-Type": "application/json"}
        )
        try:
            data = json.load(urllib.request.urlopen(request, timeout=60))
        except urllib.error.HTTPError as error:
            if error.code == 403:
                raise RuntimeError(
                    "403: " + explain_forbidden(error.read().decode(errors="replace"))
                    + ". Export the rows with the openseo tool get_search_console_performance and pass --raw DIR"
                )
            raise
        got = data.get("rows", [])
        rows += got
        if len(got) < PAGE_SIZE:
            return rows
        start_row += PAGE_SIZE


def load_raw(directory, prop):
    path = os.path.join(directory, prop.split(":", 1)[1] + ".json")
    if not os.path.exists(path):
        return None
    with open(path) as handle:
        data = json.load(handle)
    return data.get("rows", data) if isinstance(data, dict) else data


def live_title(url):
    try:
        request = urllib.request.Request(url, headers={"User-Agent": "thulolab-gsc-pass"})
        html = urllib.request.urlopen(request, timeout=20).read(200000).decode("utf-8", "replace")
    except (OSError, ValueError):
        return None
    match = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    return re.sub(r"\s+", " ", match.group(1)).strip() if match else ""


def words(text):
    return [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOP_WORDS]


def collect_rows(args, start, end):
    notes = []
    per_property = {}
    for prop in args.property:
        rows = load_raw(args.raw, prop) if args.raw else None
        source = "raw file"
        if rows is None:
            try:
                rows, source = fetch_api(prop, start, end), "Search Console API"
            except RuntimeError as error:
                notes.append("%s: no data (%s)" % (prop, error))
                continue
        per_property[prop] = (rows, source)
    return per_property, notes


def merge_rows(per_property):
    seen = {}
    for prop, (rows, _) in per_property.items():
        for row in rows:
            key = tuple(row["keys"])
            if key not in seen or row["impressions"] > seen[key]["impressions"]:
                seen[key] = dict(row, prop=prop)
    return seen


def group_pages(seen):
    pages = {}
    for (page, query), row in seen.items():
        entry = pages.setdefault(page, {"clicks": 0, "impr": 0, "pos_w": 0.0, "queries": []})
        entry["clicks"] += row["clicks"]
        entry["impr"] += row["impressions"]
        entry["pos_w"] += row["position"] * row["impressions"]
        entry["queries"].append((query, row["impressions"], row["clicks"], row["position"]))
    return pages


def title_section(pages, args, emit):
    emit("## 1. Titles that get seen but not clicked\n")
    emit(
        "Rule: no clicks, at least %d impressions, average position %d or better. Then take the top query and, "
        "if the title does not use its words, rewrite the title and meta description."
        % (args.min_impressions, args.max_position)
    )
    candidates = []
    for page, entry in pages.items():
        entry["pos"] = entry["pos_w"] / entry["impr"] if entry["impr"] else 999
        if entry["clicks"] == 0 and entry["impr"] > 0:
            candidates.append((page, entry))
    candidates.sort(key=lambda item: -item[1]["impr"])
    qualifying = [
        (page, entry) for page, entry in candidates
        if entry["impr"] >= args.min_impressions and entry["pos"] <= args.max_position
    ]
    emit("\nPages with impressions and no clicks: %d. Pages that meet the rule: **%d**.\n" % (len(candidates), len(qualifying)))
    if qualifying:
        emit("| Page | Impressions | Avg position | Top query | Title uses it? | Live title |")
        emit("|---|---|---|---|---|---|")
        for page, entry in qualifying:
            query = max(entry["queries"], key=lambda item: item[1])[0]
            title = None if args.no_fetch else live_title(page)
            uses = "unknown" if title is None else ("yes" if set(words(query)) <= set(words(title)) else "no")
            emit("| %s | %d | %.1f | %s | %s | %s |" % (page, entry["impr"], entry["pos"], query, uses, title or ""))
        return
    emit("No page qualifies. Closest five by impressions:\n")
    emit("| Page | Impressions | Avg position | Top query |")
    emit("|---|---|---|---|")
    for page, entry in candidates[:5]:
        query = max(entry["queries"], key=lambda item: item[1])[0]
        emit("| %s | %d | %.1f | %s |" % (page, entry["impr"], entry["pos"], query))


def intent_section(seen, args, emit):
    pattern = re.compile(args.high_intent, re.I)
    emit("\n## 2. High intent queries\n")
    emit("Filter (usable as a Search Console regex filter on Query):\n")
    emit("    " + pattern.pattern + "\n")
    matches = [(query, page, row) for (page, query), row in seen.items() if pattern.search(query)]
    matches.sort(key=lambda item: -item[2]["impressions"])
    emit("Matching rows: **%d** of %d.\n" % (len(matches), len(seen)))
    if not matches:
        return
    emit("| Query | Page | Impressions | Clicks | Position |")
    emit("|---|---|---|---|---|")
    for query, page, row in matches:
        emit("| %s | %s | %d | %d | %.1f |" % (query, page, row["impressions"], row["clicks"], row["position"]))
    emit(
        "\nFor each, put the query's words first in the page's title, H1 and first sentence. "
        "Act only on queries that also meet the %d impression rule above." % args.min_impressions
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--property", action="append", required=True)
    parser.add_argument("--raw")
    parser.add_argument("--start")
    parser.add_argument("--end")
    parser.add_argument("--no-fetch", action="store_true")
    parser.add_argument("--min-impressions", type=int, default=50)
    parser.add_argument("--max-position", type=int, default=20)
    parser.add_argument("--high-intent", default=DEFAULT_HIGH_INTENT)
    args = parser.parse_args()

    end = args.end or (datetime.date.today() - datetime.timedelta(days=3)).isoformat()
    start = args.start or (datetime.date.fromisoformat(end) - datetime.timedelta(days=27)).isoformat()
    per_property, notes = collect_rows(args, start, end)
    seen = merge_rows(per_property)
    pages = group_pages(seen)

    lines = []
    emit = lines.append
    emit("# Search Console pass, %s to %s\n" % (start, end))
    emit("Properties: " + ", ".join("%s (%s)" % (p, s) for p, (_, s) in per_property.items()) + "\n")
    for note in notes:
        emit("- " + note)
    emit(
        "\nTotals: %d pages, %d page and query rows, %d impressions, %d clicks.\n"
        % (len(pages), len(seen), sum(p["impr"] for p in pages.values()), sum(p["clicks"] for p in pages.values()))
    )
    title_section(pages, args, emit)
    intent_section(seen, args, emit)
    print("\n".join(lines))


if __name__ == "__main__":
    main()
