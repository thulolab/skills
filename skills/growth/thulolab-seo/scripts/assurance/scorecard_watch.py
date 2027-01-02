import re
from urllib.parse import quote, unquote, urlsplit

import index_loss as loss
from reading import listed, need, ordinal, sealed
import _dafny
import WatchPolicy as rules
import WorkPolicy as work

MARK = "index|"
UNREAD = (None, "", "VERDICT_UNSPECIFIED")
R = loss.readings


def states(pages, site):
    return _dafny.Map({loss.address(url, site): loss.chosen(state, loss.STATES, "state") for url, state in pages.items()})


def seen(reading, site):
    return rules.Seen_Seen(ordinal(reading["day"]), loss.flag(reading["whole"], "whole"), states(reading["pages"], site))


def inspected(index, read, site):
    if index is None:
        need(read is None, "the report names inspected pages and the run has none")
        return None
    need(read is not None and set(read) == {row["url"] for row in index["rows"]}, "the report names other inspected pages than the run")
    for row in index["rows"]:
        state = read[row["url"]]
        need((state == "indexed") == (row["verdict"] == "PASS") and (state == "not-read") == (row["verdict"] in UNREAD), f"the report reads {row['url']} as {state} and Google said {row['verdict']}")
    return rules.Seen_Seen(0, index["status"] == "complete", states(read, site))


def memory(pages, site):
    return _dafny.Map({loss.address(url, site): rules.Known_Known(ordinal(known["read"]), loss.maybe(known["indexed"], ordinal)) for url, known in (pages or {}).items()})


def released(gate, origin, site):
    if not gate:
        return R.Option_None()
    routes = [row["route"] for row in gate["routes"] if not row["noindex"] and not gate["publication"]["retired"].get(row["route"])]
    return R.Option_Some(_dafny.Set(loss.address(origin + re.sub("%25([0-9A-Fa-f]{2})", r"%\1", quote(route, safe=";,/?:@&=+$-_.!~*'()#")), site) for route in routes))


def traffic(envelopes, period):
    search = envelopes.get("search")
    rows = search and search["rows"]
    if not rows or not (rows.get("windows") or {}).get(period):
        return R.Option_None()
    total, window, asked = (rows.get("totals") or {}).get(period) or {}, rows["windows"][period], rows.get("request") or {}
    if total.get("clicks") is None or total.get("impressions") is None:
        return R.Option_None()
    days = (rows.get("days") or {}).get(period) or {}
    return R.Option_Some(loss.read_traffic(dict(
        scope=dict(source=asked.get("property") or search["method"], type=asked.get("type") or "web", country=asked.get("country") or "all", device=asked.get("device") or "all"),
        complete=all(reason["code"] == "row-cap" for reason in search["reasons"]) and not days.get("missing"),
        start=window["start"], end=window["end"], clicks=total["clicks"], impressions=total["impressions"],
    )))


def retired(urls, gate, site):
    moved = {unquote(route) for route, to in gate["publication"]["retired"].items() if to} if gate else set()
    for url in urls:
        need(unquote(urlsplit(url).path) in moved, f"{url} is called retired and is not in the list of retired pages")
    return _dafny.Set(loss.address(url, site) for url in urls)


def waiting(run, report, told, opened, names):
    after = report["next"]["ledger"]
    made = []
    for task, entry in (run["prior"].get("ledger") or {}).items():
        for member, since in entry["members"].items():
            if member.startswith(MARK):
                kept = after.get(task, {"members": {}})["members"].get(member)
                made.append(rules.Page_Page(True, sealed(member[len(MARK):]), names[since], listed(told.pop((task, member), []) + ([work.Fate_Open()] if member in opened else [])), loss.maybe(kept, names.__getitem__)))
    strays = [key for key in told if key[1].startswith(MARK)]
    return listed(made + [rules.Page_Page(False, sealed(member[len(MARK):]), 0, listed(told.pop((task, member))), R.Option_None()) for task, member in strays])


def job(tasks):
    found = [task for task in tasks if task["kind"] == "index-loss"]
    need(len(found) < 2, "the index is in two tasks")
    if not found:
        return R.Option_None()
    unknown = found[0]["unknown"]
    need(set(unknown) <= set(loss.SIGNALS), "the index task names an unknown signal")
    reasons = [loss.maybe(unknown.get(name), lambda reason: loss.chosen(reason, loss.REASONS, "reason")) for name in loss.SIGNALS]
    return R.Option_Some(rules.Job_Job(loss.chosen(found[0]["verdict"], loss.VERDICTS, "verdict"), listed(reasons)))


def watch(run, report, envelopes, gate, fates, opened, names):
    told = report["watch"]
    site = (urlsplit(run["config"]["origins"][0]).hostname or "").removeprefix("www.")
    index = envelopes.get("index")
    index = index if index and index["rows"] is not None else None
    day = ((index and index["observedAt"]) or run["clock"])[:10]
    now = inspected(index, told["read"], site)
    answer = loss.report_of(told["answer"], site)
    need(told["earlier"] in (None, told["answer"]["baseline"]), "the report names another earlier reading than its answer")
    marked = [member[len(MARK):] for task in report["tasks"] for member in task["members"] if member.startswith(MARK)]
    return rules.Watch_Watch(
        sealed(site), ordinal(day), ordinal(run["clock"][:10]),
        listed(seen(reading, site) for reading in run["prior"].get("index") or []),
        R.Option_None() if now is None else R.Option_Some(rules.Seen_Seen(ordinal(day), now.whole, now.pages)),
        retired(told["removed"], gate, site),
        traffic(envelopes, "previous"), traffic(envelopes, "current"), answer,
        waiting(run, report, fates, opened, names),
        _dafny.Set(loss.address(url, site) for url in marked),
        job(report["tasks"]),
        listed(seen(reading, site) for reading in report["next"]["index"]),
        memory(run["prior"].get("seen"), site), memory(report["next"]["seen"], site),
        released(gate, run["config"]["origins"][0], site),
        loss.maybe(told["gap"], lambda gap: rules.Gap_Gap(*(loss.whole(gap[key], f"gap.{key}") for key in ("of", "pages", "never")), loss.maybe(gap["oldest"], ordinal))),
    )
