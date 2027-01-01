import json
import re
import sys
from datetime import date

sys.dont_write_bytecode = True
sys.path[:0] = sys.argv[1:]

import _dafny
import ReleaseChecker as checker
import ReleasePolicy as policy


def ordinal(text):
    return date.fromisoformat(text).toordinal()


def published(text):
    if text == "":
        return policy.Published_Undated()
    if text == "queue":
        return policy.Published_Queued()
    try:
        return policy.Published_On(ordinal(text)) if re.fullmatch(r"\d{4}-\d{2}-\d{2}", text) else policy.Published_Unreal()
    except ValueError:
        return policy.Published_Unreal()


def words(value):
    return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, value))


def article(a):
    review = policy.Review_Read(words(a["review"])) if a["review"] else policy.Review_Unread()
    line = policy.Line_Recorded(ordinal(a["line"])) if a.get("line") else policy.Line_Missing()
    return policy.Article_Article(published(a["published"]), a["draft"], words(a["text"]), review, line, words(a.get("group", "")))


def text(day):
    return date.fromordinal(day).isoformat()


def pace(case, gate, articles):
    rules, today = policy.default__, ordinal(case["today"])
    places = rules.Places(gate, articles, case["kept"], today)
    days, weeks = checker.default__.Pace(places, case["per_day"], case["per_week"])
    lines = [rules.NextLine(gate, one, a["built"], today) for one, a in zip(articles, case["articles"])]
    return {
        "places": [text(one.place.day) if one.place.is_Day else None for one in places],
        "lines": [text(one.day) if one.is_Recorded else None for one in lines],
        "days": sorted(text(day) for day in days.Elements),
        "weeks": sorted(text(week * 7 + 1) for week in weeks.Elements),
    }


answers = []
for case in json.load(sys.stdin):
    gate = policy.Gate_From(ordinal(case["gate"])) if case["gate"] else policy.Gate_Open()
    articles = _dafny.SeqWithoutIsStrInference([article(a) for a in case["articles"]])
    if "today" in case:
        answers.append(pace(case, gate, articles))
        continue
    out, last = checker.default__.Decide(gate, articles, ordinal(case["now"]))
    answers.append({"out": list(out), "last": None if last.is_Nothing else "unreadable" if last.is_Unreadable else text(last.day)})
print(json.dumps(answers))
