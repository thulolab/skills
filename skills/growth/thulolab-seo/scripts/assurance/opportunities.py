import argparse
import csv
import datetime as dt
import io
import json
import re
import sys
from fractions import Fraction
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here / "kernel/runtime"), str(here / "kernel/opportunities")]

import _dafny
import OpportunityChecker as checker
import OpportunityPolicy as policy

MAX_ROWS = 50000
ACTIONS = {
    "review-title": policy.Action_ReviewTitle,
    "improve-existing": policy.Action_ImproveExisting,
    "inspect-intent": policy.Action_InspectIntent,
    "low-data": policy.Action_LowData,
}
PROPERTY = {
    "ExportValid": "SEO-OPP-008",
    "PeriodBound": "SEO-OPP-009",
    "SourceKept": "SEO-OPP-005",
    "TitleRule": "SEO-OPP-003",
    "ClassRule": "SEO-OPP-001",
    "Complete": "SEO-OPP-004",
    "Ordered": "SEO-OPP-006",
    "TargetRule": "SEO-OPP-007",
}


class Malformed(Exception):
    pass


def need(held, message):
    if not held:
        raise Malformed(message)


def read_rows(path, fields):
    reader = csv.DictReader(io.StringIO(Path(path).read_bytes().decode("utf-8-sig"), newline=""), strict=True)
    names = reader.fieldnames or []
    need(all(names.count(field) == 1 for field in fields), f"{path}: expected one column each for {', '.join(fields)}")
    found = []
    for row in reader:
        need(None not in row and all(row[field] is not None for field in fields), f"{path}: line {reader.line_num} has the wrong number of cells")
        found.append(row)
        need(len(found) <= MAX_ROWS, f"{path}: more than {MAX_ROWS} rows")
    return found


def count(text):
    need(re.fullmatch(r"[0-9]{1,15}|[0-9]{1,3}(,[0-9]{3}){1,4}", text), f"{text!r} is not a whole number")
    return int(text.replace(",", ""))


def position(text):
    need(re.fullmatch(r"[0-9]{1,9}(\.[0-9]{1,30})?", text), f"{text!r} is not a plain decimal position")
    return Fraction(text)


def ordinal(text):
    need(isinstance(text, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", text), f"{text!r} is not a YYYY-MM-DD date")
    try:
        return dt.date.fromisoformat(text).toordinal()
    except ValueError as error:
        raise Malformed(f"{text}: {error}") from None


def sealed(text):
    return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, text))


def page(url, clicks, impressions, place):
    return policy.Page_Page(sealed(url), clicks, impressions, place.numerator, place.denominator)


def host_of(url):
    try:
        return urlsplit(url).hostname or ""
    except ValueError:
        return ""


def source_page(row, site):
    url = row["Top pages"].strip()
    host = host_of(url)
    need(host == site or host.endswith("." + site), f"{url} is not a page of {site}")
    return page(url, count(row["Clicks"]), count(row["Impressions"]), position(row["Position"]))


def unique_keys(pairs):
    keys = [key for key, _ in pairs]
    need(len(set(keys)) == len(keys), "the report repeats a field")
    return dict(pairs)


def refuse_constant(name):
    raise Malformed(f"the report holds {name}")


def reported(entry):
    need(isinstance(entry, dict) and set(entry) == {"url", "clicks", "impressions", "position", "action"}, "each reported page needs exactly url, clicks, impressions, position and action")
    need(isinstance(entry["url"], str) and entry["action"] in ACTIONS, f"unknown class {entry['action']!r}")
    need(all(type(entry[key]) is int for key in ("clicks", "impressions")), "clicks and impressions must be whole numbers")
    need(isinstance(entry["position"], str), "position must be a number")
    return policy.Entry_Entry(page(entry["url"], entry["clicks"], entry["impressions"], position(entry["position"])), ACTIONS[entry["action"]]())


class Exact(str):
    pass


def read_report(path):
    report = json.loads(Path(path).read_bytes().decode("utf-8"), parse_float=Exact, parse_constant=refuse_constant, object_pairs_hook=unique_keys)
    need(isinstance(report, dict) and set(report) == {"start", "end", "pages"} and isinstance(report["pages"], list), "the report needs exactly start, end and pages")
    need(len(report["pages"]) <= MAX_ROWS, f"more than {MAX_ROWS} reported pages")
    for entry in report["pages"]:
        if isinstance(entry, dict) and not isinstance(entry.get("position"), Exact):
            need(type(entry.get("position")) is int, "position must be a number")
            entry["position"] = str(entry["position"])
    return report


def explain(rule, at, report, asof):
    entry = report["pages"][at] if rule not in ("ExportValid", "PeriodBound", "Complete", "TargetRule") else None
    numbers = entry and f"{entry['clicks']} clicks, {entry['impressions']} impressions, position {entry['position']}"
    return {
        "ExportValid": "The export needs 28 different days in one 28-day span, and at least one page, each listed once with possible counts." + (f" See data row {at + 1}." if at >= 0 else ""),
        "PeriodBound": f"The report says {report['start']} to {report['end']}. It must be the export's own 28 days, all before {asof}.",
        "SourceKept": entry and f"{entry['url']} with {numbers} is not in Pages.csv.",
        "TitleRule": entry and f"{entry['url']} is classified as review-title. It has {numbers}. The rule requires zero clicks, 50 or more impressions and position 20 or better.",
        "ClassRule": entry and f"{entry['url']} is classified as {entry['action']}. Its {numbers} belong to another class.",
        "Complete": "The report does not hold every page of Pages.csv exactly once.",
        "Ordered": entry and f"{entry['url']} is listed after a page it should come before.",
        "TargetRule": "The report must hold only the page asked about, as review-title.",
    }[rule]


def main():
    parser = argparse.ArgumentParser()
    for name in ("pages", "dates", "report"):
        parser.add_argument(name)
    parser.add_argument("--as-of", required=True)
    parser.add_argument("--site", required=True)
    parser.add_argument("--target")
    args = parser.parse_args()
    try:
        days = [ordinal(row["Date"]) for row in read_rows(args.dates, ("Date",))]
        need(len(days) <= 400, "more than 400 dates")
        pages = [source_page(row, args.site) for row in read_rows(args.pages, ("Top pages", "Clicks", "Impressions", "Position"))]
        report = read_report(args.report)
        target = policy.Option_None() if args.target is None else policy.Option_Some(sealed(args.target))
        request = policy.Request_Request(_dafny.SeqWithoutIsStrInference(pages), _dafny.SeqWithoutIsStrInference(days), ordinal(args.as_of), target)
        claim = policy.Report_Report(ordinal(report["start"]), ordinal(report["end"]), _dafny.SeqWithoutIsStrInference(map(reported, report["pages"])))
    except (Malformed, OSError, UnicodeError, csv.Error, json.JSONDecodeError, RecursionError) as error:
        print(json.dumps({"verdict": "malformed", "message": str(error)}))
        return 2
    verdict = checker.default__.Check(request, claim)
    if verdict.is_Accepted:
        print(json.dumps({"verdict": "accepted", "pages": len(pages), "reported": len(report["pages"])}))
        return 0
    rule = type(verdict.rule).__name__[len("Rule_"):]
    print(json.dumps({"verdict": "rejected", "property": PROPERTY[rule], "message": explain(rule, verdict.at, report, args.as_of)}))
    return 1


sys.exit(main())
