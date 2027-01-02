import argparse
import csv
import io
import re
import sys
from fractions import Fraction
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/opportunities")]

from addresses import address, clash
from reading import MAX_ROWS, UNREADABLE, Malformed, answer, fraction, listed, need, ordinal, read_json, sealed
import OpportunityChecker as checker
import OpportunityPages as merged
import OpportunityPolicy as policy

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


def host_of(url):
    try:
        return (urlsplit(url).hostname or "").rstrip(".")
    except ValueError:
        return ""


def source_row(row, site):
    url = row["Top pages"].strip()
    host = host_of(url)
    need(host == site or host.endswith("." + site), f"{url} is not a page of {site}")
    try:
        known = address(url)
    except ValueError as error:
        raise Malformed(f"{url}: {error}") from None
    place = position(row["Position"])
    return merged.Row_Row(sealed(url), merged.Address_Address(*map(sealed, known)), count(row["Clicks"]), count(row["Impressions"]), place.numerator, place.denominator)


def exact_position(entry):
    shown = fraction(entry["position"], "position")
    if "positionExact" not in entry:
        return shown
    exact = entry["positionExact"]
    need(isinstance(exact, str) and re.fullmatch(r"[0-9]{1,80}/[1-9][0-9]{0,79}", exact), "positionExact must be a fraction such as 7/3")
    need(float(Fraction(exact)) == float(shown), f"position {entry['position']} is not the plain number for {exact}")
    return Fraction(exact)


def reported(entry):
    need(isinstance(entry, dict) and {"url", "clicks", "impressions", "position", "action"} <= set(entry) <= {"url", "addresses", "clicks", "impressions", "position", "positionExact", "action"}, "each reported page needs exactly url, addresses, clicks, impressions, position and action, and positionExact where the position is rounded")
    addresses = entry.get("addresses", [entry["url"]])
    need(isinstance(entry["url"], str) and entry["action"] in ACTIONS, f"unknown class {entry['action']!r}")
    need(isinstance(addresses, list) and all(isinstance(one, str) for one in addresses), "addresses must be a list of addresses")
    need(all(type(entry[key]) is int for key in ("clicks", "impressions")), "clicks and impressions must be whole numbers")
    place = exact_position(entry)
    return policy.Entry_Entry(merged.Page_Page(sealed(entry["url"]), listed(map(sealed, addresses)), entry["clicks"], entry["impressions"], place.numerator, place.denominator), ACTIONS[entry["action"]]())


def read_report(path):
    report = read_json(path, ("start", "end", "pages"))
    need(isinstance(report["pages"], list), "pages must be a list")
    need(len(report["pages"]) <= MAX_ROWS, f"more than {MAX_ROWS} reported pages")
    return report


def read_list(pages, dates, report, asof, site, target):
    days = [ordinal(row["Date"]) for row in read_rows(dates, ("Date",))]
    need(len(days) <= 400, "more than 400 dates")
    rows = [source_row(row, site) for row in read_rows(pages, ("Top pages", "Clicks", "Impressions", "Position"))]
    asked = policy.Option_None() if target is None else policy.Option_Some(sealed(target))
    request = policy.Request_Request(listed(rows), listed(days), ordinal(asof), asked)
    return request, policy.Report_Report(ordinal(report["start"]), ordinal(report["end"]), listed(map(reported, report["pages"])))


def refusal(verdict, request, report, asof):
    rule = type(verdict.rule).__name__[len("Rule_"):]
    mixed = clash(["".join(one.url) for one in request.rows]) if rule == "ExportValid" and verdict.at >= 0 else None
    return ("SEO-OPP-010", mixed) if mixed else (PROPERTY[rule], explain(rule, verdict.at, report, asof))


def explain(rule, at, report, asof):
    entry = report["pages"][at] if rule not in ("ExportValid", "PeriodBound", "Complete", "TargetRule") else None
    numbers = entry and f"{entry['clicks']} clicks, {entry['impressions']} impressions, position {entry['position']}" + (f" (exactly {entry['positionExact']})" if "positionExact" in entry else "")
    return {
        "ExportValid": "The export needs 28 different days in one 28-day span, and at least one page, each listed once with possible counts." + (f" See data row {at + 1}." if at >= 0 else ""),
        "PeriodBound": f"The report says {report['start']} to {report['end']}. It must be the export's own 28 days, all before {asof}.",
        "SourceKept": entry and f"{entry['url']} with {numbers} is not what Pages.csv says of that page. The rows of one page are added up, whichever address they name.",
        "TitleRule": entry and f"{entry['url']} is classified as review-title. It has {numbers}. The rule requires zero clicks, 50 or more impressions and position 20 or better.",
        "ClassRule": entry and f"{entry['url']} is classified as {entry['action']}. Its {numbers} belong to another class.",
        "Complete": "The report does not hold every page of Pages.csv exactly once, with the rows of one page added up.",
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
        report = read_report(args.report)
        request, claim = read_list(args.pages, args.dates, report, args.as_of, args.site, args.target)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    verdict = checker.default__.Check(request, claim)
    if verdict.is_Accepted:
        return answer("accepted")
    name, message = refusal(verdict, request, report, args.as_of)
    return answer("rejected", property=name, message=message)


if __name__ == "__main__":
    sys.exit(main())
