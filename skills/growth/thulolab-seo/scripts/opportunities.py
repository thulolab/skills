import argparse
import csv
import datetime as dt
import json
import re
import sys
from fractions import Fraction
from pathlib import Path

sys.dont_write_bytecode = True
sys.path[:0] = [str(Path(__file__).resolve().parent / "assurance")]

from addresses import address, clash

COUNT = re.compile(r"[0-9]{1,15}|[0-9]{1,3}(,[0-9]{3}){1,4}")
PLACE = re.compile(r"[0-9]{1,9}(\.[0-9]{1,30})?")


def rows(path, fields):
    with open(path, encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        if not fields.issubset(reader.fieldnames or []):
            raise ValueError("expected English Search Console columns: " + ", ".join(sorted(fields)))
        yield from reader


def check_days(path):
    dates = sorted(dt.date.fromisoformat(row["Date"]) for row in rows(path, {"Date"}))
    if len(dates) != 28 or len(set(dates)) != 28 or (dates[-1] - dates[0]).days != 27:
        raise ValueError("need exactly 28 consecutive daily rows from the same export")
    if dates[-1] >= dt.date.today():
        raise ValueError("exclude today and future dates")
    return dates


def read(row):
    url = row["Top pages"].strip()
    page, plain, _, _ = address(url)
    if not all(COUNT.fullmatch(row[key]) for key in ("Clicks", "Impressions")) or not PLACE.fullmatch(row["Position"]):
        raise ValueError("counts and average position must be plain numbers for " + url)
    clicks, impressions = (int(row[key].replace(",", "")) for key in ("Clicks", "Impressions"))
    position = Fraction(row["Position"])
    if clicks > impressions or position < 1:
        raise ValueError("impossible counts or average position for " + url)
    return dict(page=page, plain=plain, url=url, clicks=clicks, impressions=impressions, position=position)


def joined(rows):
    pages = {}
    for row in rows:
        pages.setdefault(row["page"], []).append(row)
    for group in pages.values():
        clicks, impressions = (sum(row[key] for row in group) for key in ("clicks", "impressions"))
        weighed = sum(row["impressions"] * row["position"] for row in group)
        yield dict(url=group[0]["plain"], addresses=[row["url"] for row in group], clicks=clicks, impressions=impressions, position=weighed / impressions if impressions else group[0]["position"])


def classify(page):
    clicks, impressions, position = page["clicks"], page["impressions"], page["position"]
    if impressions < 50:
        action = "low-data"
    elif clicks == 0 and position <= 20:
        action = "review-title"
    elif 4 <= position <= 20:
        action = "improve-existing"
    else:
        action = "inspect-intent"
    shown = float(position)
    exact = {} if Fraction(repr(shown)) == position else dict(positionExact=f"{position.numerator}/{position.denominator}")
    return {**page, "position": shown, **exact, "action": action}


parser = argparse.ArgumentParser(description="Find existing Search Console pages worth improving.")
parser.add_argument("pages")
parser.add_argument("dates")
parser.add_argument("--check-title", help="require that the page listed under this URL meets the house title experiment rule")
args = parser.parse_args()
try:
    dates = check_days(args.dates)
    found = [read(row) for row in rows(args.pages, {"Top pages", "Clicks", "Impressions", "Position"})]
    if not found or len({row["url"] for row in found}) != len(found):
        raise ValueError("need nonempty, unique page rows")
    mixed = clash([row["url"] for row in found])
    if mixed:
        raise ValueError(mixed)
    pages = [classify(page) for page in joined(found)]
except (OSError, TypeError, ValueError, AttributeError, csv.Error) as error:
    parser.error(str(error))
pages.sort(key=lambda p: (["review-title", "improve-existing", "inspect-intent", "low-data"].index(p["action"]), -p["impressions"]))
if args.check_title is not None:
    listed = next((page["url"] for page in pages if args.check_title in page["addresses"]), args.check_title)
    pages = [page for page in pages if page["url"] == args.check_title]
    if not pages and listed != args.check_title:
        parser.exit(1, f"Hold title experiment: {args.check_title} is listed as {listed}, with the numbers of all its addresses. Ask about that one.\n")
    if not pages or pages[0]["action"] != "review-title":
        parser.exit(1, "Hold title experiment: need the exact URL with 0 clicks, 50+ impressions and average position at most 20.\n")
print(json.dumps(dict(start=str(dates[0]), end=str(dates[-1]), pages=pages), indent=2))
