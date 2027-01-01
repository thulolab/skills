import argparse
import csv
import datetime as dt
import json
import re
import sys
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


def classify(row):
    url = row["Top pages"].strip()
    address(url)
    if not all(COUNT.fullmatch(row[key]) for key in ("Clicks", "Impressions")) or not PLACE.fullmatch(row["Position"]):
        raise ValueError("counts and average position must be plain numbers for " + url)
    clicks, impressions = (int(row[key].replace(",", "")) for key in ("Clicks", "Impressions"))
    position = float(row["Position"])
    if clicks > impressions or position < 1:
        raise ValueError("impossible counts or average position for " + url)
    if impressions < 50:
        action = "low-data"
    elif clicks == 0 and position <= 20:
        action = "review-title"
    elif 4 <= position <= 20:
        action = "improve-existing"
    else:
        action = "inspect-intent"
    return dict(url=url, clicks=clicks, impressions=impressions, position=position, action=action)


parser = argparse.ArgumentParser(description="Find existing Search Console pages worth improving.")
parser.add_argument("pages")
parser.add_argument("dates")
parser.add_argument("--check-title", help="require that this exact URL meets the house title experiment rule")
args = parser.parse_args()
try:
    dates = check_days(args.dates)
    pages = [classify(row) for row in rows(args.pages, {"Top pages", "Clicks", "Impressions", "Position"})]
    if not pages or len({page["url"] for page in pages}) != len(pages):
        raise ValueError("need nonempty, unique page rows")
    split = clash([page["url"] for page in pages])
    if split:
        raise ValueError(split)
except (OSError, TypeError, ValueError, AttributeError, csv.Error) as error:
    parser.error(str(error))
pages.sort(key=lambda p: (["review-title", "improve-existing", "inspect-intent", "low-data"].index(p["action"]), -p["impressions"]))
if args.check_title is not None:
    pages = [page for page in pages if page["url"] == args.check_title]
    if not pages or pages[0]["action"] != "review-title":
        parser.exit(1, "Hold title experiment: need the exact URL with 0 clicks, 50+ impressions and average position at most 20.\n")
print(json.dumps(dict(start=str(dates[0]), end=str(dates[-1]), pages=pages), indent=2))
