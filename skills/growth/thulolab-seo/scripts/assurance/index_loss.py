import argparse
import sys
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/index-loss")]

from reading import MAX_ROWS, UNREADABLE, Malformed, answer, listed, load_json, need, ordinal, read_json, sealed, with_keys
import _dafny
import IndexLossAnswers as answers
import IndexLossChecker as checker
import IndexLossReadings as readings
import IndexLossSignals as signals

STATES = {
    "indexed": readings.State_Indexed,
    "discovered": readings.State_Discovered,
    "crawled": readings.State_Crawled,
    "unknown-to-google": readings.State_NotKnown,
    "duplicate": readings.State_Duplicate,
    "blocked": readings.State_Blocked,
    "broken": readings.State_Broken,
    "other": readings.State_Other,
    "not-read": readings.State_NotRead,
}
REASONS = {
    "no-reading": signals.Reason_NoReading,
    "partial": signals.Reason_Partial,
    "unlike": signals.Reason_Unlike,
    "old-period": signals.Reason_OldPeriod,
    "too-small": signals.Reason_TooSmall,
    "hidden": signals.Reason_Hidden,
    "disagree": signals.Reason_Disagree,
}
CLASSES = {
    "removed": answers.Class_Removed,
    "unread": answers.Class_Unread,
    "lost": answers.Class_Lost,
    "kept": answers.Class_Kept,
    "new": answers.Class_New,
    "gained": answers.Class_Gained,
    "still-out": answers.Class_StillOut,
    "no-history": answers.Class_NoHistory,
}
STEPS = {
    "none": answers.Step_Nothing,
    "investigate": answers.Step_Investigate,
    "wait": answers.Step_Wait,
    "fix-page": answers.Step_FixPage,
    "site-first": answers.Step_SiteFirst,
    "find-history": answers.Step_FindHistory,
    "read-again": answers.Step_ReadAgain,
}
VERDICTS = {
    "investigate-site": answers.Verdict_InvestigateSite,
    "investigate-pages": answers.Verdict_InvestigatePages,
    "UNKNOWN": answers.Verdict_Undecided,
    "steady": answers.Verdict_AllSteady,
}
SIGNALS = ("indexed", "inspected", "clicks", "impressions")
TOPICS = ("deploy", "sitemap", "canonical", "robots", "noindex", "errors", "manual-action", "security", "move", "google-update", "season", "other")
PROPERTY = {
    "ReadingsFit": "SEO-IL-010",
    "PlanRule": "SEO-IL-009",
    "DatesRule": "SEO-IL-010",
    "CoverageRule": "SEO-IL-005",
    "SampleRule": "SEO-IL-004",
    "TrafficRule": "SEO-IL-002",
    "VerdictRule": "SEO-IL-001",
    "PagesRule": "SEO-IL-006",
    "CauseRule": "SEO-IL-011",
}
MESSAGES = {
    "ReadingsFit": "Both readings must be of this site, the baseline before the current one, and the current one at most 14 days before the certified date. Counts are whole, clicks never pass impressions, and no period, removal or publication date comes after the current reading.",
    "PlanRule": "A recovery test changes 1 to 10 lost pages, leaves at least as many other lost pages alone, names its guess, starts on or after the current reading and is read 28 days or more later.",
    "DatesRule": "The dates are not those of the two readings, or recheck is not 14 days after the current one.",
    "CoverageRule": "The readings give another answer for the indexed count.",
    "SampleRule": "The readings give another answer for the inspected pages.",
    "TrafficRule": "The readings give another answer for clicks or impressions.",
    "VerdictRule": "The signals give another verdict or level.",
    "PagesRule": "The page list does not match the readings. Every page read before or now is listed once, with its class and step.",
    "CauseRule": "The cause must be UNKNOWN and the events must be those in changes.json.",
}


def whole(value, what):
    need(type(value) is int and 0 <= value < 10**15, f"{what} must be a whole number")
    return value


def flag(value, what):
    need(type(value) is bool, f"{what} must be true or false")
    return value


def words(value, what):
    need(isinstance(value, str) and value.strip() == value and value, f"{what} must be text")
    return sealed(value)


def chosen(value, names, what):
    need(isinstance(value, str) and value in names, f"{what} must be one of {', '.join(names)}")
    return names[value]()


def rows(value, what):
    need(isinstance(value, list) and len(value) <= MAX_ROWS, f"{what} must be a list of at most {MAX_ROWS}")
    return value


def address(value, site):
    need(isinstance(value, str), "a page address must be text")
    try:
        parts = urlsplit(value)
        host = parts.hostname or ""
    except ValueError:
        raise Malformed(f"{value!r} is not a page address") from None
    need(parts.scheme in ("http", "https") and (host == site or host.endswith("." + site)), f"{value} is not a page of {site}")
    return sealed(value)


def once(pairs, what):
    found = dict(pairs)
    need(len(found) == len(pairs), f"{what} names a page twice")
    return _dafny.Map(found)


def maybe(value, read):
    return readings.Option_None() if value is None else readings.Option_Some(read(value))


def read_index(value):
    with_keys(value, ("method", "complete", "indexed", "eligible"), "index")
    return readings.Index_Index(words(value["method"], "index.method"), flag(value["complete"], "index.complete"), whole(value["indexed"], "index.indexed"), whole(value["eligible"], "index.eligible"))


def read_sample(value, site):
    with_keys(value, ("method", "readings"), "pages")
    found = []
    for row in rows(value["readings"], "pages.readings"):
        with_keys(row, ("url", "state", "published"), "each page reading")
        found.append((address(row["url"], site), readings.Reading_Reading(chosen(row["state"], STATES, "state"), maybe(row["published"], ordinal))))
    return readings.Sample_Sample(words(value["method"], "pages.method"), once(found, "pages.readings"))


def read_traffic(value):
    with_keys(value, ("scope", "complete", "start", "end", "clicks", "impressions"), "traffic")
    scope = with_keys(value["scope"], ("source", "type", "country", "device"), "traffic.scope")
    return readings.Traffic_Traffic(listed(words(scope[key], f"traffic.scope.{key}") for key in ("source", "type", "country", "device")), flag(value["complete"], "traffic.complete"), ordinal(value["start"]), ordinal(value["end"]), whole(value["clicks"], "clicks"), whole(value["impressions"], "impressions"))


def snapshot_of(value, site):
    with_keys(value, ("site", "date", "index", "pages", "traffic"), "a reading")
    return readings.Snapshot_Snapshot(words(value["site"], "site"), ordinal(value["date"]), maybe(value["index"], read_index), maybe(value["pages"], lambda sample: read_sample(sample, site)), maybe(value["traffic"], read_traffic))


def read_event(value):
    with_keys(value, ("date", "topic", "what"), "each event")
    need(value["topic"] in TOPICS, f"an event topic must be one of {', '.join(TOPICS)}")
    return readings.Event_Event(ordinal(value["date"]), sealed(value["topic"]), words(value["what"], "what"))


def read_events(value):
    return listed(read_event(row) for row in rows(value, "events"))


def read_removal(row, site):
    with_keys(row, ("url", "date", "reason"), "each removed page")
    words(row["reason"], "the reason for a removal")
    return address(row["url"], site), ordinal(row["date"])


def read_plan(value, site):
    with_keys(value, ("change", "hold", "hypothesis", "start", "review"), "recovery")
    groups = [once([(address(url, site), True) for url in rows(value[key], key)], f"recovery.{key}").keys for key in ("change", "hold")]
    return readings.Plan_Plan(*groups, words(value["hypothesis"], "recovery.hypothesis"), ordinal(value["start"]), ordinal(value["review"]))


def read_request(folder, as_of, site):
    folder = Path(folder)
    before, now = (snapshot_of(load_json(Path(folder / name).read_bytes(), object), site) for name in ("baseline.json", "current.json"))
    changes = read_json(folder / "changes.json", ("removed", "events", "recovery"))
    removed = once([read_removal(row, site) for row in rows(changes["removed"], "removed")], "removed")
    return readings.Request_Request(sealed(site), ordinal(as_of), readings.Facts_Facts(before, now, removed), read_events(changes["events"]), maybe(changes["recovery"], lambda plan: read_plan(plan, site)))


def read_range(value, what):
    with_keys(value, ("low", "high"), what)
    return signals.Range_Range(whole(value["low"], what), whole(value["high"], what))


def read_signal(value, what):
    need(isinstance(value, dict), f"{what} must be a signal")
    status = value.get("status")
    if status == "UNKNOWN":
        with_keys(value, ("status", "reason"), what)
        return signals.Signal_Unknown(chosen(value["reason"], REASONS, "reason"))
    need(status in ("falling", "steady"), f"{what} must be falling, steady or UNKNOWN")
    with_keys(value, ("status", "severe", "before", "now"), what)
    counts = [read_range(value[key], f"{what}.{key}") for key in ("before", "now")]
    severe = flag(value["severe"], f"{what}.severe")
    need(status == "falling" or not severe, f"{what} cannot be steady and severe")
    return signals.Signal_Falling(severe, *counts) if status == "falling" else signals.Signal_Steady(*counts)


def report_of(value, site):
    with_keys(value, ("site", "baseline", "current", "recheck", "verdict", "severe", "signals", "pages", "cause", "events"), "the report")
    need(value["site"] == site, f"the report is for {value['site']!r}, not {site}")
    told = with_keys(value["signals"], SIGNALS, "signals")
    lines = []
    for row in rows(value["pages"], "pages"):
        with_keys(row, ("url", "class", "step"), "each page")
        lines.append((address(row["url"], site), answers.Line_Line(chosen(row["class"], CLASSES, "class"), chosen(row["step"], STEPS, "step"))))
    return answers.Report_Report(ordinal(value["baseline"]), ordinal(value["current"]), *(read_signal(told[key], key) for key in SIGNALS), chosen(value["verdict"], VERDICTS, "verdict"), flag(value["severe"], "severe"), once(lines, "pages"), ordinal(value["recheck"]), words(value["cause"], "cause"), read_events(value["events"]))


def refusal(verdict):
    rule = type(verdict.rule).__name__[len("Rule_"):]
    return PROPERTY[rule], MESSAGES[rule]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    for name in ("--as-of", "--site"):
        parser.add_argument(name, required=True)
    args = parser.parse_args()
    try:
        request = read_request(args.bundle, args.as_of, args.site)
        report = report_of(load_json((args.bundle / "index-loss.json").read_bytes(), object), args.site)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    verdict = checker.default__.Check(request, report)
    if verdict.is_Accepted:
        return answer("accepted")
    name, message = refusal(verdict)
    return answer("rejected", property=name, message=message)


if __name__ == "__main__":
    sys.exit(main())
