import json
import sys
from functools import lru_cache
from importlib.util import find_spec

sys.dont_write_bytecode = True
sys.path[:0] = sys.argv[1:]

import _dafny
import ScheduleChecker as checker
import SchedulePolicy as policy

planner = find_spec("SchedulePlanner") and __import__("SchedulePlanner")
listed = _dafny.SeqWithoutIsStrInference


@lru_cache(maxsize=None)
def text(value):
    return listed(map(_dafny.CodePoint, value))


def texts(values):
    return _dafny.Set([text(value) for value in values])


def slot(value):
    return policy.Slot_Queued() if value == "queue" else policy.Slot_Undated() if value is None else policy.Slot_Dated(value)


def request(q):
    articles = [policy.Article_Article(text(a["file"]), text(a["path"]), texts(a["others"]), slot(a["slot"])) for a in q["articles"]]
    return policy.Request_Request(listed(articles), texts(q["routes"]), q["perDay"], q["perWeek"], q["today"])


def name(value):
    return type(value).__name__.split("_")[-1]


def proposed(q, start):
    outcome = planner.default__.Propose(q, start)
    if outcome.is_Planned:
        return [entry.day for entry in outcome.entries]
    return name(outcome.rule) if outcome.is_Refused else name(outcome)


for line in sys.stdin:
    case = json.loads(line)
    q, m = request(case["q"]), case["m"]
    move = policy.Move_Fill(m["from"]) if m["action"] == "schedule" else policy.Move_Shift(m["from"], m["days"])
    entries = listed([policy.Entry_Entry(text(e["file"]), text(e["path"]), e["day"]) for e in case["entries"]])
    verdict = checker.default__.Check(q, move, entries)
    answer = {"judged": None if verdict.is_Accepted else name(verdict.rule)}
    if planner and m["action"] == "schedule":
        answer["proposed"] = proposed(q, m["from"])
    print(json.dumps(answer))
