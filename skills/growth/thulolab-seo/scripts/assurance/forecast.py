import argparse
import datetime as dt
import re
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/forecast")]

from reading import MAX_ROWS, UNREADABLE, Malformed, answer, csv_rows, fraction, listed, need, ordinal, read_json, sealed, with_keys
import ForecastChecker as checker
import ForecastPolicy as policy

STATUSES = {"candidate": policy.Status_Candidate, "hold": policy.Status_Hold, "insufficient": policy.Status_Insufficient}
PROPERTY = {
    "ExportValid": "SEO-FC-008",
    "MonthRule": "SEO-FC-001",
    "Complete": "SEO-FC-007",
    "CandidateRule": "SEO-FC-006",
    "HistoryRule": "SEO-FC-005",
    "StatusRule": "SEO-FC-006",
    "MiddleRule": "SEO-FC-010",
    "Ordered": "SEO-FC-009",
}


def month_index(year, month):
    return year * 12 + month - 1


def reading(stamp, weekly, raw):
    day = ordinal(stamp if weekly else stamp + "-01")
    date = dt.date.fromordinal(day)
    value = "0" if raw in ("", "<1") else raw
    need(re.fullmatch(r"[0-9]{1,6}", value), f"{stamp}: {raw!r} is not a Trends index")
    return policy.Reading_Reading(day, month_index(date.year, date.month), int(value))


def read_series(path):
    rows = csv_rows(path)
    header = next((row for row in rows if row and row[0].strip() in ("Week", "Month")), None)
    need(header and 2 <= len(header) <= 100, "the export needs a Week or Month header and at least one series")
    weekly = header[0].strip() == "Week"
    columns = [[] for _ in header[1:]]
    for row in rows:
        if not any(cell.strip() for cell in row):
            continue
        need(len(row) == len(header), f"line {rows.line_num} has the wrong number of cells")
        need(len(columns[0]) < MAX_ROWS, f"more than {MAX_ROWS} rows")
        for column, raw in zip(columns, row[1:]):
            column.append(reading(row[0].strip(), weekly, raw.strip()))
    return weekly, [policy.Series_Series(sealed(name.strip()), listed(column)) for name, column in zip(header[1:], columns)]


def ratio(value, what):
    exact = fraction(value, what)
    return policy.Ratio_Ratio(exact.numerator, exact.denominator)


def line(entry, month):
    with_keys(entry, ("year", "before", "after", "lift_points", "hit"), "each year of history")
    need(type(entry["year"]) is int and type(entry["hit"]) is bool, "year must be a whole number and hit must be true or false")
    return policy.Line_Line(month_index(entry["year"], month), *(ratio(entry[key], key) for key in ("before", "after", "lift_points")), entry["hit"])


def told(row, month):
    with_keys(row, ("series", "status", "hits", "history", "missing_years", "median_lift"), "each result")
    need(isinstance(row["series"], str) and isinstance(row["status"], str) and row["status"] in STATUSES, f"unknown status {row['status']!r}")
    need(type(row["hits"]) is int and isinstance(row["history"], list), "hits must be a whole number and history a list")
    need(isinstance(row["missing_years"], list) and all(type(year) is int for year in row["missing_years"]), "missing_years must list years")
    middle = policy.Option_None() if row["median_lift"] is None else policy.Option_Some(ratio(row["median_lift"], "median_lift"))
    return policy.Row_Row(sealed(row["series"]), STATUSES[row["status"]](), row["hits"], listed(line(entry, month) for entry in row["history"]), listed(month_index(year, month) for year in row["missing_years"]), middle)


def read_outlook(path):
    report = read_json(path, ("as_of", "target", "source", "results"))
    need(report["source"] == "Google Trends CSV" and isinstance(report["results"], list), "the outlook must name its source and list its results")
    need(isinstance(report["target"], str) and re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])", report["target"]), "target must be a YYYY-MM month")
    year, month = map(int, report["target"].split("-"))
    rows = [told(row, month) for row in report["results"]]
    return report, policy.Outlook_Outlook(ordinal(report["as_of"]), month_index(year, month), listed(rows))


def explain(rule, at, report, asof):
    row = report["results"][at] if rule in ("CandidateRule", "HistoryRule", "StatusRule", "MiddleRule", "Ordered") else None
    name = row and row["series"]
    return {
        "ExportValid": "The export needs distinct series, each date once, weeks seven days apart and values from 0 to 100." + (f" See series {at + 1}." if at >= 0 else ""),
        "MonthRule": f"The outlook says {report['target']} as of {report['as_of']}. It must be the month after {asof}, the day it was certified for. Pass the outlook's own date as --as-of.",
        "Complete": "The outlook does not hold every series of the export exactly once.",
        "CandidateRule": f"{name} is called a candidate. That takes readings in all three years and two rises of 5 points and 20 percent.",
        "HistoryRule": f"{name} has a history that the export does not give.",
        "StatusRule": f"{name} is called {row and row['status']} with {row and row['hits']} rises, and the export gives another answer.",
        "MiddleRule": f"{name} has a median_lift that the export does not give.",
        "Ordered": f"{name} is listed after a series it should come before.",
    }[rule]


def main():
    parser = argparse.ArgumentParser()
    for name in ("trends", "outlook"):
        parser.add_argument(name)
    parser.add_argument("--as-of", required=True)
    args = parser.parse_args()
    try:
        asof = ordinal(args.as_of)
        today = dt.date.fromordinal(asof)
        weekly, series = read_series(args.trends)
        report, claim = read_outlook(args.outlook)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    verdict = checker.default__.Check(policy.Request_Request(weekly, asof, month_index(today.year, today.month), listed(series)), claim)
    if verdict.is_Accepted:
        return answer("accepted")
    rule = type(verdict.rule).__name__[len("Rule_"):]
    return answer("rejected", property=PROPERTY[rule], message=explain(rule, verdict.at, report, args.as_of))


if __name__ == "__main__":
    sys.exit(main())
