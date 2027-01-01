import argparse
import re
import sys
from datetime import date
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/release")]

from reading import MAX_ROWS, UNREADABLE, Malformed, answer, listed, need, ordinal, read_json, sealed, with_keys
import _dafny
import ReleaseChecker as checker
import ReleasePolicy as policy

rules = policy.default__
DIGEST = re.compile(r"[0-9a-f]{16}")
FIELDS = ("file", "path", "group", "published", "draft", "text", "review", "recorded")


def published(text):
    if text == "":
        return policy.Published_Undated()
    if text == "queue":
        return policy.Published_Queued()
    try:
        return policy.Published_On(ordinal(text))
    except Malformed:
        return policy.Published_Unreal()


def gate_of(day):
    return policy.Gate_Open() if day is None else policy.Gate_From(ordinal(day))


def article(a):
    review = policy.Review_Unread() if a["review"] is None else policy.Review_Read(sealed(a["review"]))
    line = policy.Line_Missing() if a["recorded"] is None else policy.Line_Recorded(ordinal(a["recorded"]))
    return policy.Article_Article(published(a["published"]), a["draft"], sealed(a["text"]), review, line, sealed(a["group"]))


def text(day):
    return date.fromordinal(day).isoformat()


def crowded(places, per_day, per_week):
    days, weeks = checker.default__.Pace(places, per_day, per_week)
    return {"days": sorted(text(day) for day in days.Elements), "weeks": sorted(text(week * 7 + 1) for week in weeks.Elements)}


def limit(value, what):
    need(type(value) is int and 0 < value < 10**9, f"{what} must be a whole number of 1 or more")
    return value


def rows(value):
    need(isinstance(value, list) and len(value) <= MAX_ROWS, f"articles must be a list of at most {MAX_ROWS}")
    for row in value:
        with_keys(row, FIELDS, "each article")
        need(all(isinstance(row[name], str) for name in ("file", "path", "group", "published", "text")) and type(row["draft"]) is bool, "an article has a field of another type")
        need(DIGEST.fullmatch(row["text"]) and (row["review"] is None or isinstance(row["review"], str) and DIGEST.fullmatch(row["review"])), f"{row['file']} needs the digest of its text, and the digest its review names or null")
    need(all(len({row[name] for row in value}) == len(value) for name in ("file", "path")), "two articles share a file or an address")
    return value


def decided(site, day):
    gate, now, held = gate_of(site["reviewed_from"]), ordinal(day), rows(site["articles"])
    need(type(site["recorded"]) is bool, "recorded must say whether the site has its record of released pages")
    articles = listed([article(row) for row in held])
    out, last = checker.default__.Decide(gate, articles, now)
    if last.is_Unreadable:
        return held[last.at]["file"]
    real = [(row["path"], open_) for row, open_ in zip(held, out) if not row["draft"]]
    return {
        "day": day,
        "reviewed_from": site["reviewed_from"],
        "out": [path for path, open_ in real if open_],
        "held": [path for path, open_ in real if not open_],
        "last": text(last.day) if last.is_Last else None,
        "over": crowded(rules.Places(gate, articles, site["recorded"], now), limit(site["per_day"], "per_day"), limit(site["per_week"], "per_week")),
    }


WRONG = {
    "day": ("SEO-REL-001", "The list is for another day than the certificate."),
    "reviewed_from": ("SEO-REL-001", "The list does not say from which day the site asks for a review, or that it asks for none."),
    "out": ("SEO-REL-001", "The list of articles that are out is wrong. A day that has not come, or a text without its review, keeps an article back."),
    "held": ("SEO-REL-002", "The list of articles that wait is wrong."),
    "last": ("SEO-REL-005", "The last release day is wrong."),
    "over": ("SEO-REL-009", "The days and weeks over the limit are wrong."),
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--as-of", required=True)
    args = parser.parse_args()
    try:
        site = read_json(args.bundle / "articles.json", ("reviewed_from", "recorded", "per_day", "per_week", "articles"))
        told = read_json(args.bundle / "release-days.json", tuple(WRONG))
        right = decided(site, args.as_of)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    if isinstance(right, str):
        return answer("rejected", property="SEO-REL-007", message=f"{right} has a date that is not a real day, so the last release day cannot be read.")
    for name, (rule, message) in WRONG.items():
        if told[name] != right[name]:
            return answer("rejected", property=rule, message=message)
    return answer("accepted")


if __name__ == "__main__":
    sys.exit(main())
