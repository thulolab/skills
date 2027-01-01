import argparse
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/schedule")]

from reading import MAX_ROWS, UNREADABLE, Malformed, answer, listed, need, ordinal, read_json, sealed, with_keys
import _dafny
import ScheduleChecker as checker
import SchedulePolicy as policy

PROPERTY = {
    "LimitsPositive": "SEO-SCH-003",
    "PagesDistinct": "SEO-SCH-001",
    "MoveValid": "SEO-SCH-002",
    "AlternatesAgree": "SEO-SCH-006",
    "AlternatesKnown": "SEO-SCH-006",
    "EachOnce": "SEO-SCH-001",
    "DaysRight": "SEO-SCH-002",
    "Together": "SEO-SCH-005",
    "OrderKept": "SEO-SCH-008",
    "DayLimit": "SEO-SCH-003",
    "WeekLimit": "SEO-SCH-004",
}


def text(value, what):
    need(isinstance(value, str), f"{what} must be text")
    return sealed(value)


def whole(value, what):
    need(type(value) is int and abs(value) < 10**9, f"{what} must be a whole number")
    return value


def rows(value, what):
    need(isinstance(value, list) and len(value) <= MAX_ROWS, f"{what} must be a list of at most {MAX_ROWS}")
    return value


def names(values, what):
    return _dafny.Set([text(value, what) for value in rows(values, what)])


def slot(value):
    if value == "queue":
        return policy.Slot_Queued()
    return policy.Slot_Undated() if value == "" else policy.Slot_Dated(ordinal(value))


def article(row):
    with_keys(row, ("file", "path", "alternates", "published"), "each article")
    return policy.Article_Article(text(row["file"], "file"), text(row["path"], "path"), names(row["alternates"], "alternates"), slot(row["published"]))


def entry(row):
    with_keys(row, ("file", "path", "published"), "each date")
    return policy.Entry_Entry(text(row["file"], "file"), text(row["path"], "path"), ordinal(row["published"]))


def read_move(plan):
    start = ordinal(plan["from"])
    if plan["action"] == "schedule":
        need(plan["days"] is None, "a schedule has no days")
        return policy.Move_Fill(start)
    need(plan["action"] == "shift", "action must be schedule or shift")
    return policy.Move_Shift(start, whole(plan["days"], "days"))


def explain(rule, before, plan, as_of):
    limits = f"The limits are {before['per_day']} pages a day and {before['per_week']} articles a week."
    return {
        "LimitsPositive": f"{limits} Both must be 1 or more.",
        "PagesDistinct": "Two articles in articles.json share a file or an address.",
        "MoveValid": f"The plan starts on {plan['from']} and was made on {as_of}. Every date must be later than that day, and a shift is 1 to 3650 days.",
        "AlternatesAgree": "Two articles are translations of each other and do not list the same pages.",
        "AlternatesKnown": "An article that gets a date names a translation that no page has.",
        "EachOnce": "The dates do not cover each waiting article exactly once, in the order of articles.json.",
        "DaysRight": "A date lies outside the plan: before its first day, ten years ahead, or not moved by the days of the shift.",
        "Together": "Translations of one article would go out on different days.",
        "OrderKept": "A moved page would go out before one that stays.",
        "DayLimit": f"A day holds too many pages. {limits}",
        "WeekLimit": f"A week holds too many articles. {limits}",
    }[rule]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("before", type=Path)
    parser.add_argument("plan", type=Path)
    parser.add_argument("--as-of", required=True)
    args = parser.parse_args()
    try:
        before = read_json(args.before, ("articles", "routes", "per_day", "per_week"))
        plan = read_json(args.plan, ("action", "from", "days", "dates"))
        request = policy.Request_Request(
            listed([article(row) for row in rows(before["articles"], "articles")]),
            names(before["routes"], "routes"),
            whole(before["per_day"], "per_day"),
            whole(before["per_week"], "per_week"),
            ordinal(args.as_of),
        )
        move = read_move(plan)
        entries = listed([entry(row) for row in rows(plan["dates"], "dates")])
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    verdict = checker.default__.Check(request, move, entries)
    if verdict.is_Accepted:
        return answer("accepted")
    rule = type(verdict.rule).__name__[len("Rule_"):]
    return answer("rejected", property=PROPERTY[rule], message=explain(rule, before, plan, args.as_of))


if __name__ == "__main__":
    sys.exit(main())
