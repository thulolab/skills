import json
import re
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
assurance = here.parents[2] / "skills/growth/thulolab-seo/scripts/assurance"
sys.path[:0] = [str(assurance), str(assurance / "kernel/runtime")]

import baseline
from baseline import checker, name, places, policy, table

rules = policy.default__


def worded(text):
    return baseline.fault(text, re.sub('"[^"]*"', '""', text))


def debt(d):
    return baseline.debt(d["adopted"], d["places"], [(o["rule"], o["kind"], o["page"]) for o in d["open"]], worded)


def told(words):
    return "".join(map(str, words.Elements))


def listed(texts):
    return sorted(told(text.words) for text in texts.Elements)


def shown(answer):
    if answer.is_Nothing:
        return None
    d = answer.debt
    held = [[told(p.rule), told(p.page), a.n if a.is_Count else listed(a.texts)] for p, a in d.places.items]
    return {"adopted": sorted([told(rule), version] for rule, version in d.adopted.items), "places": sorted(held, key=lambda entry: entry[:2]), "open": len(d.open_)}


def decide(case):
    versions = table(case["versions"])
    if case["ask"] == "growth":
        verdict = checker.default__.Decide(checker.Reading_Read(debt(case["before"])), checker.Reading_Read(debt(case["after"])), versions)
        return None if verdict.is_Accepted else type(verdict.rule).__name__.removeprefix("Rule_")
    had = debt(case["debt"])
    if case["ask"] == "tolerated":
        return listed(rules.Tolerated(had, versions, policy.Place_Place(name(case["rule"]), name(case["page"])), baseline.listed([worded(text) for text in case["texts"]])))
    return shown({"adopt": rules.Adopt, "prune": rules.Prune}[case["ask"]](had, versions, baseline.run(case["run"], worded)))


for line in sys.stdin:
    print(json.dumps(decide(json.loads(line))))
