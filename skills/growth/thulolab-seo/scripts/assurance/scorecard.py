import argparse
import gzip
import hashlib
import re
import sys
import zlib
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/scorecard"), str(here / "kernel/index-loss")]
sys.setrecursionlimit(20000)

from reading import UNREADABLE, Malformed, answer, listed, load_json, near, need, sealed
from scorecard_parts import drops, grounds, seals, sections
from scorecard_sources import coverage, feeds, rated, splits
from scorecard_values import Names, grouped, option, real
from scorecard_watch import MARK, watch
import _dafny
import ScorePolicy as scores
import ScorecardBoard as parts
import ScorecardChecker as checker
import TaskPolicy as order
import WorkPolicy as work

PAGE = re.compile(r"/(?:[^.]*|.*/)")
USABLE = ("complete", "partial")
PERIODS = ("current", "previous")
CATEGORIES = ("technical", "content")
FATES = {"closed": work.Fate_Closed, "superseded": work.Fate_Superseded, "carried": work.Fate_Carried, "excepted": work.Fate_Excepted}
PROPERTY = {
    "ScoreRule": ("SEO-SC-001", "A printed score is not the one the build gives."),
    "TypeRule": ("SEO-SC-003", "The score of a page type is not the one the build gives, or a checked page is in no type."),
    "ChangeRule": ("SEO-SC-004", "The change since the earlier build is not what both builds give."),
    "GainRule": ("SEO-SC-006", "A task or batch names a gain that its fixes would not bring."),
    "TaskRule": ("SEO-SC-007", "A task has the wrong clicks, priority mark or rank basis."),
    "OrderRule": ("SEO-SC-008", "The tasks are not in the order the rules give."),
    "TierRule": ("SEO-SC-008", "A task is not in the group its findings give, such as a blocked page that is not among the first."),
    "CompleteRule": ("SEO-SC-009", "An open fault is in no task or in two, or a task names something that is not open."),
    "ItemRule": ("SEO-SC-010", "Earlier work was closed without a new test, lost or given another date."),
    "SearchRule": ("SEO-SC-011", "The search figures do not follow from the collected windows and totals."),
    "PageRule": ("SEO-SC-012", "The page gains and losses do not follow from the collected pages."),
    "DropRule": ("SEO-SC-012", "A page that lost clicks is missing from the drops, or stands there with another loss."),
    "AiRule": ("SEO-SC-013", "The Google AI figures do not fit inside the web totals."),
    "BrandRule": ("SEO-SC-014", "The brand split does not add up to the property total."),
    "RatingRule": ("SEO-SC-015", "A linking domain counts a rating that does not hold for it."),
    "QueueRule": ("SEO-SC-016", "The link counts do not add up, or a domain due for review is not in the queue."),
    "SourceRule": ("SEO-SC-017", "A source that is missing, partial or old is not named as a gap."),
    "WatchRule": ("SEO-SC-018", "The index verdict, a reason, a page or the count of pages nobody inspected is not what the readings give, or is left out."),
    "LossRule": ("SEO-SC-020", "A page that left the index, the verdict or a reason is missing from the work list, or an earlier lost page was closed without a reading."),
    "FollowRule": ("SEO-SC-021", "The reading kept for the next run is not the one that was made, or drops a page."),
    "PartRule": ("SEO-SC-022", "A part of the report is missing although its source was collected, or is there without one."),
    "SealRule": ("SEO-SC-023", "The report was changed after the run was sealed: a value, a name or a list is not the one the run was stored with."),
}


def opened(raw):
    found = re.fullmatch(rb'\{"digest":"([0-9a-f]{64})","snapshot":(.*)\}', raw, re.DOTALL)
    need(found and hashlib.sha256(found[2]).hexdigest().encode() == found[1], "the stored run was changed after it was stored")
    return load_json(found[2])


def place(finding):
    return finding["where"] if finding["route"] is None else finding["route"]


def type_of(types, route):
    best = (0, "other")
    for name, prefixes in types.items():
        for prefix in prefixes:
            if (route.startswith(prefix) if prefix.endswith("/") else route == prefix) and len(prefix) > best[0]:
                best = (len(prefix), name)
    return best[1]


def checks_of(gate, names):
    routes = [names[entry["route"]] for entry in gate["routes"]]
    found = {}
    for finding in gate["findings"]:
        if finding["route"] and finding["severity"] == "error":
            found.setdefault(finding["unit"], {}).setdefault(names[finding["route"]], set()).add(names[finding["id"]])
    made = {}
    for unit in gate["units"]:
        faults = _dafny.Map({page: _dafny.Set(ids) for page, ids in found.get(unit["id"], {}).items()})
        made[unit["id"]] = scores.Check_Check(names[unit["id"]], _dafny.Set(routes[i] for i in unit["eligible"]), _dafny.Set(routes[i] for i in unit["evaluated"]), len(unit["crashes"]), faults)
    return made


def of_category(gate, checks, name):
    return listed(checks[unit["id"]] for unit in gate["units"] if unit["category"] == name)


def grade(told):
    need((told["value"] is None) == (told["status"] != "complete"), "only a complete category may show a score")
    if told["status"] == "complete":
        return scores.Grade_Scored(real(told["value"]))
    need(told["status"] in ("incomplete", "not-applicable"), f"unknown category status {told['status']!r}")
    return scores.Grade_Incomplete() if told["status"] == "incomplete" else scores.Grade_Empty()


def change(told):
    return scores.Change_Change(*(option(real, told.get(key)) for key in ("raw", "matched", "residual", "repairs", "regressions")))


def category(name, told, gate, checks, prior, config, names):
    if gate is None:
        need(told["status"] == "unavailable" and told["value"] is None, "no build was tested, so no score may be shown")
        return parts.Category_Category(listed([]), scores.Earlier_NoBuild(), scores.Option_None(), listed([]), change(told["change"]))
    earlier, before = scores.Earlier_NoBuild(), {}
    if prior is not None:
        before = checks_of(prior["rows"], names)
        same = prior["rows"]["registry"]["digest"] == gate["registry"]["digest"]
        earlier = scores.Earlier_Build(_dafny.Map({check.id_: check for check in before.values()}), of_category(prior["rows"], before, name)) if same else scores.Earlier_OtherChecks()
    pages = {page for check in [*checks.values(), *before.values()] for page in check.eligible.Elements}
    kinds = {page: type_of(config["types"], names.text(page)) for page in pages}
    was = prior["types"] if prior is not None else config["types"]
    scopes = grouped((kind, page) for page, kind in kinds.items())
    types = []
    for entry in told["types"]:
        scope = scopes.get(entry["type"], [])
        still = [page for page in scope if type_of(was, names.text(page)) == entry["type"]]
        types.append(parts.TypeView_TypeView(_dafny.Set(scope), grade(entry), _dafny.Set(still), option(real, entry.get("matched"))))
    return parts.Category_Category(of_category(gate, checks, name), earlier, scores.Option_Some(grade(told)), listed(types), change(told["change"]))


def member_of(finding):
    return f"{finding['unit']}|{place(finding)}|{hashlib.sha256(finding['kind'].encode()).hexdigest()[:6]}"


def unpublished(gate, config):
    told = gate["publication"]
    built = {entry["route"] for entry in gate["routes"]}
    intended = {*config["routes"]["intended"], *(route for route in told["known"] if "*" not in route), *(entry["route"] for entry in told["sources"] if not entry.get("held"))}
    settled = {*built, *(route for route in told["known"] if route not in told["unserved"]), *(route for route, to in told["retired"].items() if to)}
    return intended - settled, {route for route in told["historical"] if route not in settled | intended and not route.endswith(".pdf")}


def open_work(gate, config, today, facts):
    due = {f"fact|{fact['id']}|{fact['capture']}" for fact in facts if fact["truth"]["status"] in ("wrong", "outdated")}
    if gate is None:
        return [], due, set()
    live = {(entry["unit"], entry["route"]) for entry in config["exceptions"] if entry["expires"] >= today}
    faults, held = [], set()
    for finding in gate["findings"]:
        if (finding["unit"], place(finding)) in live:
            held.add(member_of(finding))
        elif finding.get("blocker") or finding["severity"] == "error":
            faults.append(finding["id"])
            due.add(member_of(finding))
    turns = gate["graph"]["redirects"]
    edges = [*gate["graph"]["broken"], *(edge for edge in turns if edge.get("loop") or (not edge.get("countedBy") and edge["hops"] > 1))]
    due |= {f"link|{edge['source']}|{edge['target']}" for edge in edges}
    due |= {f"publication|{route}" for route in set().union(*unpublished(gate, config))}
    due |= {f"external|{entry['name']}" for entry in gate["external"] if entry["outcome"] == "violations"}
    return faults, due, held


class Tester:
    def __init__(self, gate, checks, opened, held, answers):
        self.gate, self.checks, self.opened, self.held, self.answers = gate, checks, opened, held, answers
        self.built = {entry["route"] for entry in gate["routes"]} if gate else set()
        self.units = {unit["id"]: unit for unit in gate["units"]} if gate else {}
        self.passed = {entry["name"] for entry in gate["external"] if entry["outcome"] == "pass"} if gate else set()
        self.retired = {route for route, to in gate["publication"]["retired"].items() if to} if gate else set()

    def member(self, text):
        unit, _, rest = text.partition("|")
        at = rest.split("|")[0]
        kinds = {"fact": work.Kind_Fact, "index": work.Kind_Fact, "link": work.Kind_Link, "publication": work.Kind_Address, "external": work.Kind_Outside, "baseline.stale": work.Kind_Resting}
        found = self.units.get(unit)
        sound = found is not None and not found["crashes"] and (not found["category"] or scores.default__.Tested(self.checks[unit]))
        tested = found is not None and any(self.gate["routes"][i]["route"] == at for i in found["evaluated"])
        return work.Member_Member(kinds.get(unit, work.Kind_Rule)(), text in self.opened, text in self.held, self.answers and unit != "index", self.gate is not None, at in self.built, at in self.retired, at in self.passed, found is not None, sound, PAGE.fullmatch(at) is not None, at.startswith("/"), found is not None and found["predicate"] is None, found is not None and found["checked"] > 0, tested)


def fates(report):
    return grouped(((entry["task"], entry["member"]), FATES[fate]()) for fate, entries in (("closed", report["closed"]), ("superseded", report["superseded"]), ("carried", report["carried"]), ("excepted", report["exceptions"]["open"])) for entry in entries)


def items(report, ledger, told, tester, names, watched):
    after, now = report["next"]["ledger"], {task["id"]: set(task["members"]) for task in report["tasks"]}
    made = []
    for task, entry in (ledger or {}).items():
        for member, since in entry["members"].items():
            if watched and member.startswith(MARK):
                continue
            fates = told.pop((task, member), []) + ([work.Fate_Open()] if member in tester.opened else [])
            kept = after.get(task, {"members": {}})["members"].get(member)
            made.append(work.Item_Item(scores.Option_Some(tester.member(member)), names[since], listed(fates), option(names.__getitem__, kept), member in now.get(task, ())))
    return made + [work.Item_Item(scores.Option_None(), 0, listed(fates), scores.Option_None(), False) for fates in told.values()]


def table_of(pages, names):
    clicks = lambda row, period: option(int, row[period] and row[period]["clicks"])
    rows = {names[key]: order.Clicks_Clicks(clicks(row, "current"), clicks(row, "previous")) for key, row in pages["rows"].items()}
    return order.Table_Table(*(period in pages["listed"] for period in PERIODS), _dafny.Map(rows))


def gains(told):
    return order.Gains_Gains(*(option(real, told[name]) for name in CATEGORIES))


def tasks_of(report, names, ground):
    places = {name: at for at, name in enumerate(sorted(task["id"] for task in report["tasks"]))}
    need(len(places) == len(report["tasks"]), "two tasks have one id")
    seen = lambda told: order.Exposure_NoData() if told is None else order.Exposure_Seen(told["clicks"], *(option(int, told[period]) for period in PERIODS), told["whole"])
    return [order.Task_Task(places[task["id"]], task["tier"], task["critical"], listed(names[route] for route in task["routes"]), listed(names[fault] for fault in task["findings"]), seen(task["exposure"]), task["exposureRanked"], option(gains, task["gain"]), ground(task)) for task in report["tasks"]]


def board(run, report):
    names, config, today = Names(), run["config"], run["clock"][:10]
    envelopes = {entry["source"]: entry for entry in run["sources"]}
    stated = {entry["source"]: entry["status"] for entry in report["sources"]}
    usable = lambda name: stated.get(name) in USABLE
    gate = envelopes["gate"]["rows"] if envelopes["gate"]["status"] in USABLE else None
    checks = checks_of(gate, names) if gate else {}
    answers = report["answers"] if usable("answers") else None
    faults, due, held = open_work(gate, config, today, answers["facts"] if answers else [])
    opened = {member for task in report["tasks"] for member in task["members"]}
    tester = Tester(gate, checks, opened, held, answers is not None)
    pages = report["search"]["pages"] if usable("search") and report["search"] else None
    tasks = tasks_of(report, names, grounds(gate, unpublished(gate, config)[0] if gate else ()))
    batches = []
    if report["batch"]:
        for key, chosen in (("top", tasks[:3]), ("all", tasks)):
            batches.append(parts.Batch_Batch(listed(fault for task in chosen for fault in task.findings), gains(report["batch"][key])))
    watching, told = bool(config["search"] and run["policy"].get("index")), fates(report)
    watched = watch(run, report, envelopes, gate, told, opened, names) if report.get("watch") else None
    rest = lambda members: _dafny.Set(names[member] for member in members if not (watched and member.startswith(MARK)))
    unplanned = {entry["prompt"] for entry in answers["lostBuyers"] if not entry["fix"] and not entry["reason"]} if answers and run["policy"].get("answers", 1) > 1 else ()
    return parts.Board_Board(
        gate is not None,
        *(category(name, report["categories"][name], gate, checks, run["prior"]["gate"], config, names) for name in CATEGORIES),
        _dafny.Set(names[route] for route in config["routes"]["priority"]),
        option(lambda told: table_of(told, names), pages),
        listed(tasks),
        listed(batches),
        listed(names[fault] for fault in faults),
        rest(due),
        rest(opened),
        listed(items(report, run["prior"].get("ledger"), told, tester, names, watched)),
        *(feeds(name, envelopes, report, names) for name in ("search", "ai")),
        listed(splits(envelopes, report)),
        listed(rated(envelopes, report, config, run["clock"], names)),
        config["freshness"]["ratings"],
        listed(coverage(envelopes, report, config, run["clock"])),
        report["status"] == "complete",
        len(unplanned),
        watching,
        option(lambda made: made, watched),
        listed(sections(envelopes, report, config, gate)),
        usable("search"),
        drops(report, names),
        *map(sealed, seals(run, report)),
    )


def main():
    parser = argparse.ArgumentParser()
    for name in ("run", "report"):
        parser.add_argument(name)
    for name in ("--as-of", "--site", "--name"):
        parser.add_argument(name, required=True)
    args = parser.parse_args()
    try:
        run = opened(gzip.decompress(Path(args.run).read_bytes()))
        report = load_json(Path(args.report).read_bytes())
        for key in ("run", "clock", "policy"):
            need(run[key] == report[key], f"the report and the run name another {key}")
        need(run["run"] == args.name and run["config"]["site"] == report["site"] == args.site, "the report belongs to another run or site")
        need(report["origin"] == run["config"]["origins"][0], "the report names another address than the site of the run")
        need(near(run["clock"], args.as_of), "the as-of date is not the day of the run")
        claim = board(run, report)
    except (Malformed, *UNREADABLE, EOFError, zlib.error) as error:
        return answer("malformed", message=str(error))
    except (KeyError, TypeError, AttributeError, IndexError, ValueError) as error:
        return answer("malformed", message=f"the run or the report has not the expected shape: {type(error).__name__} {error}")
    verdict = checker.default__.Check(claim)
    if verdict.is_Accepted:
        return answer("accepted")
    prop, message = PROPERTY[type(verdict.rule).__name__[len("Rule_"):]]
    return answer("rejected", property=prop, message=message)


if __name__ == "__main__":
    sys.exit(main())
