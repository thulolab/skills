import argparse
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/experiments")]

from reading import UNREADABLE, Malformed, answer, need, ordinal, read_json, sealed, with_keys
import opportunities as lists
import ExperimentChecker as checker
import ExperimentPolicy as policy

PROPERTY = {
    "Eligible": "SEO-EXP-001",
    "BaselineKept": "SEO-EXP-003",
    "BaselineFirst": "SEO-EXP-003",
    "BaselineRecent": "SEO-EXP-004",
    "ReviewDue": "SEO-EXP-005",
    "MeasureNamed": "SEO-EXP-007",
}


def read_record(path):
    record = read_json(path, ("action", "url", "metric", "baseline", "start", "review"))
    need(record["action"] == "title", "only a title test is certified")
    need(isinstance(record["url"], str) and isinstance(record["metric"], str), "url and metric must be text")
    period = with_keys(record["baseline"], ("start", "end"), "the baseline")
    return record, policy.Record_Record(sealed(record["url"]), sealed(record["metric"]), *(ordinal(day) for day in (period["start"], period["end"], record["start"], record["review"])))


def explain(rule, record, report):
    listed_days = f"{report['start']} to {report['end']}"
    return {
        "Eligible": f"{record['url']} is not a review-title page in the certified list.",
        "BaselineKept": f"The record says the baseline is {record['baseline']['start']} to {record['baseline']['end']}. The list covers {listed_days}.",
        "BaselineFirst": f"The baseline covers {listed_days} and the change starts on {record['start']}. It must end before the change.",
        "BaselineRecent": f"The baseline ended on {report['end']}, more than 10 days before {record['start']}. Export the latest 28 days.",
        "ReviewDue": f"The review on {record['review']} comes before 28 whole days have passed since {record['start']}.",
        "MeasureNamed": f"A title test is measured by: {policy.default__.Measure.VerbatimString(False)}.",
    }[rule]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    for name in ("--as-of", "--site"):
        parser.add_argument(name, required=True)
    parser.add_argument("--list-target")
    args = parser.parse_args()
    base = args.bundle / "baseline"
    try:
        record, claim = read_record(args.bundle / "experiment.json")
        report = lists.read_report(base / "opportunities.json")
        request, told = lists.read_list(base / "Pages.csv", base / "Dates.csv", report, args.as_of, args.site, args.list_target)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    verdict = checker.default__.Check(policy.Request_Request(request, told), claim)
    if verdict.is_Accepted:
        return answer("accepted")
    if verdict.is_ListRejected:
        name, message = lists.refusal(verdict.verdict, request, report, args.as_of)
        return answer("rejected", property="SEO-EXP-002", message=f"The baseline list breaks {name}. {message}")
    rule = type(verdict.rule).__name__[len("Rule_"):]
    return answer("rejected", property=PROPERTY[rule], message=explain(rule, record, report))


if __name__ == "__main__":
    sys.exit(main())
