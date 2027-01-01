import argparse
import csv
import datetime as dt
import json
import re
import statistics
from collections import defaultdict


def month_before(month):
    return (month - dt.timedelta(days=1)).replace(day=1)


def read_series(rows):
    header = next((row for row in rows if row and row[0].strip() in ("Week", "Month")), None)
    if not header or len(header) < 2:
        raise ValueError("export Interest over time with a Week or Month header")
    labels = [label.strip() for label in header[1:]]
    if not all(labels) or len(set(labels)) != len(labels):
        raise ValueError("give each series a distinct label")
    weekly = header[0].strip() == "Week"
    series = {label: defaultdict(list) for label in labels}
    dates, first = set(), None
    for row in rows:
        if not row or not any(cell.strip() for cell in row):
            continue
        if len(row) != len(header):
            raise ValueError("incomplete CSV row")
        stamp = row[0].strip()
        day = dt.date.fromisoformat(stamp if weekly else stamp + "-01")
        if day in dates:
            raise ValueError("duplicate date " + stamp)
        dates.add(day)
        first = first or day
        if weekly and (day - first).days % 7:
            raise ValueError("weeks must start seven days apart, see " + stamp)
        for label, raw in zip(labels, row[1:]):
            raw = raw.strip()
            if raw in ("", "<1", "0"):
                continue
            if not re.fullmatch("[1-9][0-9]?|100", raw):
                raise ValueError("expected a Trends index from 0 to 100")
            series[label][day.replace(day=1)].append(int(raw))
    return series, 4 if weekly else 1


def outlook(label, months, minimum, target):
    pairs, missing = [], []
    for offset in (3, 2, 1):
        past = target.replace(year=target.year - offset)
        before = months[month_before(past)]
        after = months[past]
        if min(len(before), len(after)) < minimum:
            missing.append(past.year)
            continue
        a, b = statistics.median(before), statistics.median(after)
        pairs.append(dict(year=past.year, before=a, after=b, lift_points=b-a, hit=b-a >= 5 and b >= 1.2*a))
    hits = sum(pair["hit"] for pair in pairs)
    status = "insufficient" if len(pairs) < 3 else "candidate" if hits >= 2 else "hold"
    return dict(series=label, status=status, hits=hits, history=pairs, missing_years=missing,
                median_lift=statistics.median(pair["lift_points"] for pair in pairs) if len(pairs) == 3 else None)


parser = argparse.ArgumentParser(description="Screen one Google Trends comparison for recurring next-month demand.")
parser.add_argument("csv_file")
parser.add_argument("--as-of", type=dt.date.fromisoformat, default=dt.date.today())
args = parser.parse_args()
target = (args.as_of.replace(day=1) + dt.timedelta(days=32)).replace(day=1)
try:
    with open(args.csv_file, encoding="utf-8-sig", newline="") as source:
        series, minimum = read_series(csv.reader(source))
    rows = [outlook(label, data, minimum, target) for label, data in series.items()]
except (ValueError, OSError, csv.Error) as error:
    parser.error(str(error))
rows.sort(key=lambda row: (row["status"] != "candidate", -row["hits"], -(row["median_lift"] or 0)))
print(json.dumps(dict(as_of=str(args.as_of), target=target.strftime("%Y-%m"),
                      source="Google Trends CSV", results=rows), ensure_ascii=False, indent=2))
