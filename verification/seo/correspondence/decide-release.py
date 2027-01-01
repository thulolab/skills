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


answers = []
for case in json.load(sys.stdin):
    gate = policy.Gate_From(ordinal(case["gate"])) if case["gate"] else policy.Gate_Open()
    articles = _dafny.SeqWithoutIsStrInference([policy.Article_Article(published(a["published"]), a["draft"], a["passed"]) for a in case["articles"]])
    out, last = checker.default__.Decide(gate, articles, ordinal(case["now"]))
    answers.append({"out": list(out), "last": None if last.is_Nothing else "unreadable" if last.is_Unreadable else date.fromordinal(last.day).isoformat()})
print(json.dumps(answers))
