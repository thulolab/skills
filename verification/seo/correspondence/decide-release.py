import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path[:0] = [*sys.argv[1:], str(Path(__file__).resolve().parents[3] / "skills/growth/thulolab-seo/scripts/assurance")]

import _dafny
import ReleaseChecker as checker
import ReleasePolicy
import release
from release import rules, text


def article(a):
    return release.article({"group": "", **a, "review": a["review"], "recorded": a.get("line")})


def pace(case, gate, articles):
    today = release.ordinal(case["today"])
    places = rules.Places(gate, articles, case["kept"], today)
    lines = [rules.NextLine(gate, one, a["built"], today) for one, a in zip(articles, case["articles"])]
    return {
        "places": [text(one.place.day) if one.place.is_Day else None for one in places],
        "lines": [text(one.day) if one.is_Recorded else None for one in lines],
        **release.crowded(places, case["per_day"], case["per_week"]),
    }


answers = []
for case in json.load(sys.stdin):
    gate = release.gate_of(case["gate"] or None)
    articles = _dafny.SeqWithoutIsStrInference([article(a) for a in case["articles"]])
    if "today" in case:
        answers.append(pace(case, gate, articles))
        continue
    out, last = checker.default__.Decide(gate, articles, release.ordinal(case["now"]))
    answers.append({"out": list(out), "last": None if last.is_Nothing else "unreadable" if last.is_Unreadable else text(last.day)})
print(json.dumps(answers))
