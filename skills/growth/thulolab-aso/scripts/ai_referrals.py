#!/usr/bin/env python3
import argparse
import csv
import datetime
import io
import json
import os
import re
import subprocess
import urllib.error
import urllib.request
import zipfile

DEFAULT_PATTERN = "chatgpt|perplexity|claude|gemini|copilot"


def source_of(text, matcher):
    match = matcher.search(text or "")
    return match.group(0).lower() if match else None


def post_json(url, body, headers):
    request = urllib.request.Request(url, json.dumps(body).encode(), {"Content-Type": "application/json", **headers})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def ga4_report(token, prop, start, end, dimension, pattern):
    body = {
        "dateRanges": [{"startDate": start, "endDate": end}],
        "dimensions": [{"name": dimension}, {"name": "landingPage"}],
        "metrics": [{"name": "sessions"}, {"name": "engagedSessions"}],
        "dimensionFilter": {"filter": {"fieldName": dimension, "stringFilter": {
            "matchType": "PARTIAL_REGEXP", "value": pattern, "caseSensitive": False}}},
        "limit": 10000,
    }
    url = "https://analyticsdata.googleapis.com/v1beta/properties/%s:runReport" % prop
    data = post_json(url, body, {"Authorization": "Bearer " + token})
    rows = []
    for row in data.get("rows", []):
        dims, mets = row["dimensionValues"], row["metricValues"]
        rows.append((dims[0]["value"], dims[1]["value"], int(mets[0]["value"]), int(mets[1]["value"])))
    return rows


def ga4_token():
    result = subprocess.run(
        ["gcloud", "auth", "application-default", "print-access-token"], capture_output=True, text=True
    )
    if result.returncode:
        raise RuntimeError("no Application Default Credentials: " + result.stderr.strip()[:200])
    return result.stdout.strip()


def umami_events(path):
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as archive:
            name = next(n for n in archive.namelist() if n.endswith("website_event.csv"))
            return list(csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8")))
    with open(os.path.join(path, "website_event.csv"), encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def umami_visits(rows, start, end, hosts, matcher):
    by_visit = {}
    for row in rows:
        if row["hostname"] not in hosts or not (start <= row["created_at"][:10] <= end):
            continue
        by_visit.setdefault(row["visit_id"], []).append(row)
    visits = []
    for events in by_visit.values():
        events.sort(key=lambda r: r["created_at"])
        source = next(
            (s for s in (source_of(r["utm_source"], matcher) or source_of(r["referrer_domain"], matcher) for r in events) if s),
            None,
        )
        if not source:
            continue
        views = [r for r in events if r["event_type"] == "1"]
        names = [r["event_name"] for r in events if r["event_type"] == "2"]
        visits.append({
            "source": source,
            "day": events[0]["created_at"][:10],
            "country": events[0]["country"],
            "entry": views[0]["url_path"] if views else events[0]["url_path"],
            "pages": len(views),
            "downloads": sum(n.endswith("_pdf") for n in names),
            "store_clicks": names.count("app_store_click"),
        })
    return visits


def print_table(head, rows):
    print("| " + " | ".join(head) + " |")
    print("|" + "---|" * len(head))
    for row in rows:
        print("| " + " | ".join(str(cell) for cell in row) + " |")
    print()


def report_ga4(args, start, end, matcher, out_rows):
    try:
        token = ga4_token()
    except RuntimeError as error:
        print("GA4 skipped:", error, "\n")
        return
    for site_property in args.ga4:
        site, prop = site_property.split("=", 1)
        for dimension, label in (("sessionSource", "session source"), ("pageReferrer", "page referrer")):
            print("## GA4 %s (%s), by %s\n" % (site, prop, label))
            try:
                rows = ga4_report(token, prop, start, end, dimension, args.pattern)
            except urllib.error.HTTPError as error:
                hint = "scope missing, or no access?" if error.code in (401, 403) else ""
                print("GA4 failed:", error.code, hint, error.read().decode()[:300], "\n")
                break
            totals = {}
            for source, _page, sessions, engaged in rows:
                entry = totals.setdefault(source_of(source, matcher), [0, 0])
                entry[0] += sessions
                entry[1] += engaged
            if dimension == "sessionSource":
                for name, (sessions, engaged) in totals.items():
                    out_rows.append(("ga4", site, name, sessions, engaged))
            print_table(["assistant", "sessions", "engaged sessions"], [(k, *v) for k, v in sorted(totals.items())] or [("none", 0, 0)])
            if rows:
                print_table([label, "landing page", "sessions", "engaged"], sorted(rows, key=lambda r: -r[2]))


def report_umami(args, start, end, matcher, out_rows):
    print("## Umami (from an export)\n")
    if not args.umami_export:
        print("Umami skipped: pass --umami-export PATH (the export zip or its folder).\n")
        return
    visits = umami_visits(umami_events(args.umami_export), start, end, set(args.web_host), matcher)
    totals = {}
    for visit in visits:
        totals[visit["source"]] = totals.get(visit["source"], 0) + 1
    for name, count in totals.items():
        out_rows.append(("umami", "website", name, count, ""))
    print("Umami counts visits, not GA4 sessions. Its export covers only people who did not block the tracker.\n")
    print_table(["assistant", "visits"], sorted(totals.items()) or [("none", 0)])
    if visits:
        print_table(
            ["day", "assistant", "country", "entry page", "pages", "PDF downloads", "App Store clicks"],
            [(v["day"], v["source"], v["country"], v["entry"], v["pages"], v["downloads"], v["store_clicks"]) for v in visits],
        )


def append_csv(path, start, end, out_rows):
    is_new = not os.path.exists(path)
    with open(path, "a", newline="") as handle:
        writer = csv.writer(handle)
        if is_new:
            writer.writerow(["start", "end", "system", "site", "source", "sessions_or_visits", "engaged_sessions"])
        for row in out_rows:
            writer.writerow([start, end, *row])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("start", nargs="?")
    parser.add_argument("end", nargs="?", default=datetime.date.today().isoformat())
    parser.add_argument("--ga4", action="append", default=[])
    parser.add_argument("--web-host", action="append", default=[])
    parser.add_argument("--pattern", default=DEFAULT_PATTERN)
    parser.add_argument("--umami-export")
    parser.add_argument("--csv")
    args = parser.parse_args()

    start = args.start or (datetime.date.fromisoformat(args.end) - datetime.timedelta(days=27)).isoformat()
    matcher = re.compile(args.pattern, re.I)
    out_rows = []
    print("# AI assistant visits, %s to %s\n" % (start, args.end))
    print("Matches: %s (case-insensitive).\n" % args.pattern.replace("|", ", "))
    report_ga4(args, start, args.end, matcher, out_rows)
    report_umami(args, start, args.end, matcher, out_rows)
    if args.csv and out_rows:
        append_csv(args.csv, start, args.end, out_rows)


if __name__ == "__main__":
    main()
