import hashlib
import json
import re

from reading import Exact, listed, need
from scorecard_values import count
import PagePolicy as moved
import ScorecardBoard as parts
import TaskPolicy as order

PERIODS = ("current", "previous")
SHOWN = ("complete", "partial", "stale")
ALONE = re.compile("[\ud800-\udfff]")
GROUNDS = {"external": order.Ground_Outside, "fact": order.Ground_Wrong, "index": order.Ground_Lost}


def quoted(text):
    return ALONE.sub(lambda found: f"\\u{ord(found[0]):04x}", json.dumps(text, ensure_ascii=False))


def stable(value):
    if isinstance(value, Exact):
        return str(value)
    if isinstance(value, str):
        return quoted(value)
    if isinstance(value, list):
        return "[" + ",".join(map(stable, value)) + "]"
    if isinstance(value, dict):
        return "{" + ",".join(f"{quoted(key)}:{stable(value[key])}" for key in sorted(value, key=lambda key: key.encode("utf-16-be", "surrogatepass"))) + "}"
    return json.dumps(value)


def seals(run, report):
    sealed = run.get("reportDigest")
    need(isinstance(sealed, str) and re.fullmatch("[0-9a-f]{64}", sealed), "the run does not hold the digest of its report")
    return sealed, hashlib.sha256(stable(report).encode("utf-8")).hexdigest()


def sections(envelopes, report, config, gate):
    shown = {name for name, entry in envelopes.items() if entry["status"] in SHOWN}
    rows = lambda name: envelopes[name]["rows"] if name in shown else {}
    unlisted = lambda name: not any((rows(name).get("pages") or {}).get(at) for at in PERIODS)
    whole = lambda found: bool(found) and all(found[part]["clicks"] is not None for part in ("branded", "other"))
    named = bool((config["brand"] or {}).get("aliases")) and bool((rows("search").get("queries") or {}).get("current"))
    split = named or any(whole((rows("brand").get(method) or {}).get("current")) for method in ("native", "exports"))
    search, ai = report["search"] or {}, report["ai"] or {}
    made = [
        *((gate is not None, False, report[part]) for part in ("publication", "navigation", "batch")),
        *((name in shown, False, report[name]) for name in ("search", "ai", "links", "answers")),
        ({"brand", "search"} <= shown, not split, report["brand"]),
        ("search" in shown, unlisted("search"), search.get("pages")),
        ("ai" in shown, unlisted("ai") or bool(ai.get("withheld")), ai.get("pages")),
    ]
    return [parts.Section_Section(here, bare, told is not None) for here, bare, told in made]


def grounds(gate, missing):
    if gate is None:
        faults, broken = {}, set()
    else:
        tiers = {unit["id"]: unit["tier"] or 0 for unit in gate["units"]}
        faults = {finding["id"]: order.Ground_Blocker() if finding.get("blocker") else order.Ground_Fault(count(tiers.get(finding["unit"], 0))) for finding in gate["findings"]}
        broken = {f"link|{edge['source']}|{edge['target']}" for edge in [*gate["graph"]["broken"], *(edge for edge in gate["graph"]["redirects"] if edge.get("loop"))]}

    def of_member(member):
        unit, _, rest = member.partition("|")
        if unit == "link":
            return order.Ground_Broken() if member in broken else order.Ground_Chain()
        if unit == "publication":
            return order.Ground_Missing() if rest in missing else order.Ground_Gone()
        return GROUNDS[unit]() if unit in GROUNDS else None

    def of_task(task):
        found = [faults.get(fault) for fault in task["findings"]] or [of_member(member) for member in task["members"]]
        known = [ground for ground in found if ground is not None]
        return listed(known or ([] if found else [order.Ground_Lost()]))

    return of_task


def drops(report, names):
    return listed(moved.Move_Move(names[entry["page"]], count(entry["lost"])) for entry in report["drops"])
