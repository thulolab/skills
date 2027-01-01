import argparse
import hashlib
import json
import sys
import datetime as dt
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/lifecycle")]

from article_text import digest
from reading import UNREADABLE, Malformed, Names, answer, filled, flat, items, listed, moment, need, read_any, with_keys
import LifecycleChecker as checker
import LifecycleRecord as record
import LifecycleTypes as types

RUNGS = {
    "staged": (types.Rung_Staged, "simulated here"),
    "settled": (types.Rung_Settled, "simulated here"),
    "seen": (types.Rung_Seen, "judged here"),
    "deployed": (types.Rung_Deployed, "observed outside"),
    "submitted": (types.Rung_Submitted, "observed outside"),
    "indexed": (types.Rung_Indexed, "observed outside"),
    "answered": (types.Rung_Answered, "observed outside"),
}
ACTS = {"release": types.Act_Release, "submit": types.Act_Submit}
WHYS = {
    "no-record": record.Why_NoRecord,
    "did-not-pass": record.Why_DidNotPass,
    "other-text": record.Why_OtherText,
    "other-build": record.Why_OtherBuild,
    "uncommitted": record.Why_Uncommitted,
    "no-verdict": record.Why_NoVerdict,
    "not-built": record.Why_NotBuilt,
    "held-back": record.Why_HeldBack,
    "preview": record.Why_Preview,
    "other-address": record.Why_OtherAddress,
    "too-early": record.Why_TooEarly,
    "no-yes": record.Why_NoYes,
    "still-waiting": record.Why_StillWaiting,
    "not-indexed": record.Why_NotIndexed,
    "not-asked": record.Why_NotAsked,
}
RULES = {
    "OwnSite": ("SEO-LIF-014", "The page is not on the site this certificate is for."),
    "Scoped": ("SEO-LIF-013", "Only submitted, indexed and answered may be out of scope, each with a reason. Name the prompts to ask again, or put answered out of scope."),
    "Dated": ("SEO-LIF-014", "A record is dated after the day of the certificate, or its days are in the wrong order."),
    "Followed": ("SEO-LIF-016", "The records do not support this verdict, or a source changed since."),
}
LINKS = {"yes": types.Link_Linked, "no": types.Link_Unlinked, "unknown": types.Link_Unread}
CITES = ("answers", "cited", "unread")
ACCEPTED = (200, 202)
PAGE = ("version", "url", "root", "sources", "article", "schedule", "prompts", "outOfScope", "authorised")
REPORT = ("version", "url", "source", "commit", "output", "reached", "read", "rungs", "citations", "authorised", "outOfScope")


def maybe(value):
    return types.Option_None() if value is None else types.Option_Some(value)


def text(value, what):
    need(isinstance(value, str), f"{what} must be text")
    return value


def flag(value, what):
    need(type(value) is bool, f"{what} must be true or false")
    return value


def day(at):
    return str(dt.date(1970, 1, 1) + dt.timedelta(milliseconds=at))


def name_of(value, names):
    return next(name for name, made in names.items() if value == made())


class Reader:
    def __init__(self, bundle, as_of, site):
        self.bundle, self.as_of, self.site, self.name = bundle, as_of, site, Names()
        self.page = with_keys(read_any(bundle / "page.json"), PAGE, "page.json")
        need(self.page["version"] == 1, "page.json must have version 1")
        self.url = filled(self.page["url"], "url")
        self.path = urlsplit(self.url).path
        self.prompts = [flat(filled(one, "a prompt")) for one in self.page["prompts"]]
        need(isinstance(self.page["sources"], list) and self.page["sources"], "page.json must name the source files of the page")
        raws = [(text(one, "a source"), (bundle / self.page["root"] / one).read_bytes()) for one in self.page["sources"]]
        self.source = hashlib.sha256("".join(f"{path}\0{hashlib.sha256(raw).hexdigest()}\n" for path, raw in raws).encode()).hexdigest()
        self.text = digest(raws[0][1].decode("utf-8", "replace"))
        self.release = None

    def saved(self, name):
        path = self.bundle / name
        found = read_any(path) if path.is_file() else None
        need(found is None or isinstance(found, dict), f"{name} must be a record")
        return found

    def at(self, kind, value):
        return self.name((kind, value))

    def run(self, rung):
        found = self.saved(f"{rung}.json")
        if found is None:
            return None
        with_keys(found, ("rung", "command", "code", "source", "commit", "output", "at", *(("build",) if "build" in found else ())), f"{rung}.json")
        need(found["rung"] == rung, f"{rung}.json is the record of another rung")
        return types.Run_Run(found["code"] == 0, self.at("source", found["source"]), self.at("commit", found["commit"]), self.at("output", found["output"]), moment(found["at"])), found

    def build(self, settled):
        if settled is None or settled["output"] is None:
            return None
        folder = self.bundle / "../builds" / filled(settled.get("build", settled["output"][:12]), "the folder of the build")
        release, rules = read_any(folder / "release.json"), read_any(folder / "policy.json")
        made = release["build"]
        page = next((one for one in release["pages"] if one["url"] == self.path), None)
        files = {one["path"]: one["sha256"] for one in made["files"]}
        article = next((one for one in rules["articles"] if one["url"] == self.path), None)
        self.release = made
        return types.Build_Build(
            self.at("commit", made["commit"]), self.at("output", made["output"]), made["dirty"],
            maybe(None if page is None else self.at("file", files[page["file"]])), article is not None, article is not None and not article["released"],
        )

    def verdict(self):
        if self.page["article"] is None:
            return None
        found = read_any(self.bundle / self.page["article"] / "verdict.json")
        return types.Verdict_Verdict(self.at("url", found["url"]), self.at("text", found["text"]))

    def plan(self):
        if self.page["schedule"] is None:
            return None
        dates = read_any(self.bundle / self.page["schedule"] / "release-plan.json")["dates"]
        mine = next((one for one in dates if one["path"] == self.path), None)
        need(mine, f"the schedule in {self.page['schedule']} gives {self.path} no date")
        return moment(mine["published"])

    def look(self):
        seen = self.saved("seen.json")
        if seen is None:
            return None
        with_keys(seen, ("by", "at", "look"), "seen.json")
        filled(seen["by"], "who looked at the pictures")
        raw = (self.bundle / "look.json").read_bytes()
        if hashlib.sha256(raw).hexdigest() != seen["look"]:
            return None
        found = self.saved("look.json")
        mine = next((one for one in items(found["pages"], "the pages in look.json") if one["path"] == self.path), None)
        need(mine and mine["built"], f"look.json has no picture of {self.path} from a build")
        return types.Look_Look(flag(found["ok"], "ok") and bool(found["pictures"]), self.at("file", mine["built"]), moment(found["at"]), moment(seen["at"]))

    def deployment(self):
        found = self.saved("deployment.json")
        if found is None:
            return None
        with_keys(found, ("id", "commit", "at"), "deployment.json")
        return types.Deployment_Deployment("/previews/" not in filled(found["id"], "the deployment"), self.at("commit", found["commit"]), moment(found["at"]))

    def live(self):
        found = self.saved("live.json")
        if found is None:
            return None
        mine = next((one for one in items(found["pages"], "the pages in live.json") if one["url"] == self.url), None)
        if mine is None:
            return types.Live_Live(False, self.at("url", found["site"]), self.at("file", None), False, moment(found["at"]))
        return types.Live_Live(flag(found["ok"], "ok") and mine["status"] == 200 and mine["problems"] == [], self.at("url", mine["url"]), self.at("file", mine["built"]), mine["same"] is True, moment(found["at"]))

    def sent(self):
        found = self.saved("submission.json")
        if found is None:
            return None
        with_keys(found, ("from", "sha256", "sent", "waiting"), "submission.json")
        sent, waiting = found["sent"].get(self.url), found["waiting"].get(self.url)
        if sent is None and waiting is None:
            return None
        return types.Sent_Sent(self.at("url", self.url), sent is not None and sent["status"] in ACCEPTED, waiting is not None, moment(sent["at"] if sent else waiting["since"]))

    def reading(self):
        found = self.saved("index.json")
        if found is None:
            return None
        with_keys(found, ("readings", "url", "canonical", "crawled"), "index.json")
        current = read_any(self.bundle / found["readings"] / "current.json")
        mine = next((one for one in (current["pages"] or {"readings": []})["readings"] if one["url"] == found["url"]), None)
        need(mine, f"the index reading of {current['date']} does not hold {found['url']}")
        if mine["state"] == "not-read":
            return None
        need(mine["state"] != "indexed" or found["crawled"], "an indexed page needs the day Google last crawled it")
        return types.Reading_Reading(self.at("url", found["url"]), mine["state"] == "indexed", self.at("url", found["canonical"]), moment(found["crawled"] or current["date"]), moment(current["date"]))

    def asked(self):
        found = self.saved("answers.json")
        if found is None:
            return None
        folder = self.bundle / filled(found.get("audit"), "the folder of the audit")
        report, answered = read_any(folder / "answer-audit.json"), {one["id"]: one["capturedAt"] for one in read_any(folder / "audit.json")["captures"]}
        worded = {one["id"]: flat(one["prompt"]) for one in report["prompts"]}
        rows = [types.Row_Row(self.at("prompt", worded[one["prompt"]]), LINKS[one["cited"]](), moment(answered[one["capture"]])) for one in report["rows"]]
        return types.Asked_Asked(moment(report["first"]), moment(report["last"]), listed(rows))

    def read(self):
        need(all(isinstance(self.page[key], list) for key in ("prompts", "outOfScope", "authorised")), "prompts, outOfScope and authorised must be lists")
        skips, yeses = [], []
        for one in items(self.page["outOfScope"], "outOfScope"):
            with_keys(one, ("rung", "reason", "by", "on"), "each rung out of scope")
            need(one["rung"] in RUNGS, f"{one['rung']} is not a rung")
            moment(one["on"])
            skips.append(types.Skip_Skip(RUNGS[one["rung"]][0](), bool(text(one["reason"], "a reason").strip()) and bool(text(one["by"], "who decided").strip())))
        for one in items(self.page["authorised"], "authorised"):
            with_keys(one, ("act", "by", "on", "source"), "each yes")
            need(one["act"] in ACTS and filled(one["by"], "who said yes"), "a yes is for release or submit")
            yeses.append(types.Yes_Yes(ACTS[one["act"]](), self.at("source", one["source"]), moment(one["on"])))
        staged, settled = self.run("staged"), self.run("settled")
        return record.Record_Record(
            moment(self.as_of), self.at("host", self.site), self.at("host", urlsplit(self.url).hostname), self.at("url", self.url), self.at("source", self.source), self.at("text", self.text),
            listed([self.at("prompt", one) for one in self.prompts]), listed(skips), listed(yeses), maybe(self.plan()), maybe(self.verdict()),
            maybe(staged and staged[0]), maybe(settled and settled[0]), maybe(self.build(settled and settled[1])), maybe(self.look()),
            maybe(self.deployment()), maybe(self.live()), maybe(self.sent()), maybe(self.reading()), maybe(self.asked()),
        )

    def told(self):
        return dict(
            commit=self.release and self.release["commit"], output=self.release and self.release["output"],
            authorised=[{key: one[key] for key in ("act", "by", "on")} for one in self.page["authorised"] if one["source"] == self.source],
            outOfScope=[{key: one[key] for key in ("rung", "reason")} for one in self.page["outOfScope"]],
        )


def state_of(value):
    if value.is_Lacks:
        return "open", name_of(value.why, WHYS)
    return ("done" if value.is_Done else "out-of-scope" if value.is_Skipped else "waits-for-earlier"), None


def render(reader, report):
    rungs = []
    for (rung, (_, basis)), state, due in zip(RUNGS.items(), report.states, report.dues):
        shown, why = state_of(state)
        rungs.append(dict(rung=rung, basis=basis, state=shown, why=why, due=day(due.value) if due.is_Some else None))
    reached = name_of(report.reached.value, {name: made for name, (made, _) in RUNGS.items()}) if report.reached.is_Some else None
    cites = {name: getattr(report.cites.value, name) for name in CITES} if report.cites.is_Some else None
    return dict(version=1, url=reader.url, source=reader.source, reached=reached, read=day(report.read.value) if report.read.is_Some else None, rungs=rungs, citations=cites, **reader.told())


def parse(reader, found):
    with_keys(found, REPORT, "lifecycle.json")
    states, dues = [], []
    need([(one.get("rung"), one.get("basis")) for one in items(found["rungs"], "rungs")] == [(rung, basis) for rung, (_, basis) in RUNGS.items()], "lifecycle.json must list the seven rungs in order, each with its basis")
    plain = {"done": record.State_Done, "out-of-scope": record.State_Skipped, "waits-for-earlier": record.State_Blocked}
    for one in found["rungs"]:
        with_keys(one, ("rung", "basis", "state", "why", "due"), "each rung")
        need(one["state"] == "open" and one["why"] in WHYS or one["state"] in plain and one["why"] is None, f"{one['rung']} has an unknown state")
        states.append(record.State_Lacks(WHYS[one["why"]]()) if one["state"] == "open" else plain[one["state"]]())
        dues.append(maybe(None if one["due"] is None else moment(one["due"])))
    need(found["reached"] is None or found["reached"] in RUNGS, "reached must name a rung")
    cites = found["citations"]
    if cites is not None:
        with_keys(cites, CITES, "citations")
        need(all(type(one) is int for one in cites.values()), "citations are whole numbers")
        cites = record.Cites_Cites(*(cites[name] for name in CITES))
    return record.Report_Report(reader.at("url", found["url"]), reader.at("source", found["source"]), listed(states), maybe(found["reached"] and RUNGS[found["reached"]][0]()), listed(dues), maybe(cites), maybe(None if found["read"] is None else moment(found["read"])))


def refusal(verdict):
    name, message = RULES[type(verdict.rule).__name__[len("Rule_"):]]
    return answer("rejected", property=name, message=message)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    for name in ("--as-of", "--site"):
        parser.add_argument(name, required=True)
    parser.add_argument("--draft", action="store_true")
    args = parser.parse_args()
    try:
        reader = Reader(args.bundle, args.as_of, args.site)
        request = reader.read()
        if args.draft:
            verdict, report = checker.default__.Draft(request)
            if verdict.is_Rejected:
                return refusal(verdict)
            print(json.dumps(render(reader, report), ensure_ascii=False, indent=2))
            return 0
        found = read_any(args.bundle / "lifecycle.json")
        report = parse(reader, found)
        same = found["version"] == 1 and all(found[key] == value for key, value in reader.told().items())
    except (Malformed, AttributeError, KeyError, TypeError, ValueError, *UNREADABLE) as error:
        return answer("malformed", message=f"{error.args[0]} is missing from a record" if isinstance(error, KeyError) else str(error))
    verdict = checker.default__.Check(request, report)
    if verdict.is_Rejected:
        return refusal(verdict)
    return answer("accepted") if same else answer("rejected", property="SEO-LIF-016", message=RULES["Followed"][1])


if __name__ == "__main__":
    sys.exit(main())
