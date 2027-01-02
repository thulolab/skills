import argparse
import datetime as dt
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path[:0] = [str(Path(__file__).resolve().parent / "assurance")]

import index_loss as rules


def name_of(value, names):
    return next(name for name, made in names.items() if value == made())


def signal(value):
    if value.is_Unknown:
        return dict(status="UNKNOWN", reason=name_of(value.why, rules.REASONS))
    counts = {key: dict(low=part.low, high=part.high) for key, part in (("before", value.was), ("now", value.left))}
    return dict(status="falling" if value.is_Falling else "steady", severe=value.is_Falling and value.severe, **counts)


def day(number):
    return str(dt.date.fromordinal(number))


def text(value):
    return "".join(map(str, value))


def render(site, report):
    order = list(rules.STEPS)
    pages = [dict(url=text(url), **{"class": name_of(line.class__, rules.CLASSES)}, step=name_of(line.step, rules.STEPS)) for url, line in dict(report.lines).items()]
    pages.sort(key=lambda page: (page["step"] != "investigate", -order.index(page["step"]), page["url"]))
    signals = dict(indexed=report.coverage, inspected=report.sample, clicks=report.clicks, impressions=report.impressions)
    return dict(
        site=site, baseline=day(report.before), current=day(report.now), recheck=day(report.recheck),
        verdict=name_of(report.verdict, rules.VERDICTS), severe=report.severe,
        signals={key: signal(value) for key, value in signals.items()},
        pages=pages, cause=text(report.cause),
        events=[dict(date=day(event.day), topic=text(event.topic), what=text(event.what)) for event in report.events],
    )


parser = argparse.ArgumentParser(description="Compare two dated readings of a site and say whether it is losing its place in Google.")
parser.add_argument("folder", type=Path, help="holds baseline.json, current.json and changes.json")
parser.add_argument("--site", required=True)
parser.add_argument("--as-of", type=dt.date.fromisoformat, default=dt.date.today())
args = parser.parse_args()
try:
    request = rules.read_request(args.folder, str(args.as_of), args.site)
except (rules.Malformed, *rules.UNREADABLE) as error:
    parser.error(str(error))
verdict, report = rules.checker.default__.Draft(request)
if verdict.is_Rejected:
    parser.error(": ".join(rules.refusal(verdict)))
print(json.dumps(render(args.site, report), ensure_ascii=False, indent=2))
