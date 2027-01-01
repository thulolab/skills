import json
import re
import sys
from functools import lru_cache
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
runtime = here.parents[2] / "skills/growth/thulolab-seo/scripts/assurance/kernel/runtime"
sys.path[:0] = [str(runtime), str(here / "baseline")]

import _dafny
import BaselineChecker as checker
import BaselinePolicy as policy

rules = policy.default__
spelled = {}


@lru_cache(maxsize=None)
def name(value):
    made = _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, value))
    spelled[made] = value
    return made


@lru_cache(maxsize=None)
def fault(value):
    made = policy.Text_Text(name(re.sub('"[^"]*"', '""', value)), name(value))
    spelled[made] = value
    return made


def table(values):
    return _dafny.Map({name(key): value for key, value in values.items()})


def allowed(value):
    if isinstance(value, int):
        return policy.Allowed_Count(value)
    return policy.Allowed_Named(_dafny.MultiSet([fault(text) for text in value]))


def places(values, make):
    return _dafny.Map({policy.Place_Place(name(rule), name(page)): make(value) for rule, pages in values.items() for page, value in pages.items()})


def opened(entry):
    if entry["page"] is None:
        return policy.Open_AnyPage(name(entry["rule"]), name(entry["kind"]))
    return policy.Open_OnePage(name(entry["rule"]), name(entry["kind"]), name(entry["page"]))


def debt(d):
    return policy.Debt_Debt(table(d["adopted"]), places(d["places"], allowed), _dafny.Set([opened(o) for o in d["open"]]))


def faults(values):
    return _dafny.SeqWithoutIsStrInference([fault(text) for text in values])


def run(r):
    return policy.Run_Run(r["complete"], r["crashed"], places(r["found"], faults), _dafny.Set([name(page) for page in r["held"]]))


def listed(texts):
    return sorted(spelled[text] for text in texts.Elements)


def shown(answer):
    if answer.is_Nothing:
        return None
    d = answer.debt
    held = [[spelled[p.rule], spelled[p.page], a.n if a.is_Count else listed(a.texts)] for p, a in d.places.items]
    return {"adopted": sorted([spelled[rule], version] for rule, version in d.adopted.items), "places": sorted(held, key=lambda entry: entry[:2]), "open": len(d.open_)}


def decide(case):
    versions = table(case["versions"])
    if case["ask"] == "growth":
        verdict = checker.default__.Decide(checker.Reading_Read(debt(case["before"])), checker.Reading_Read(debt(case["after"])), versions)
        return None if verdict.is_Accepted else type(verdict.rule).__name__.removeprefix("Rule_")
    had = debt(case["debt"])
    if case["ask"] == "tolerated":
        return listed(rules.Tolerated(had, versions, policy.Place_Place(name(case["rule"]), name(case["page"])), faults(case["texts"])))
    return shown({"adopt": rules.Adopt, "prune": rules.Prune}[case["ask"]](had, versions, run(case["run"])))


for line in sys.stdin:
    print(json.dumps(decide(json.loads(line))))
