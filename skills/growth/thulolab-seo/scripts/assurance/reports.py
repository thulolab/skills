import argparse
import datetime as dt
import hashlib
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/reports")]

from reading import UNREADABLE, Malformed, answer, filled, flat, items, listed, need, ordinal, person, read_any, sealed, with_keys
import ReportChecker as checker
import ReportFinding as finding
import ReportPolicy as policy
import ReportRecord as parts
import ReportText as text
import ReportTypes as types
from report_days import read_on
from report_offers import OFFERS, offers_of

RULES = {
    "OwnSite": ("SEO-RPT-013", "A source is not of the site this report is for. Spending needs a scorecard report of the same site among the sources."),
    "Named": ("SEO-RPT-016", "Every id is one capital letter with one to three digits, such as F12, and names one thing."),
    "Bound": ("SEO-RPT-001", "A fact names no statement of its source. owner-report.mjs facts --source <folder> lists them."),
    "Sound": ("SEO-RPT-003", "A source holds an empty value or a statement this skill cannot print."),
    "Timely": ("SEO-RPT-010", "A source is dated after the day of the report, or a recommendation rests on a fact read more than 35 days ago, or on one that holds no reading day. A new certificate does not make a reading new: read it again."),
    "Complete": ("SEO-RPT-005", "A recommendation needs a decision, an action and a measure, and each piece of evidence is a fact of this report. A rejected one needs a reason and neither action nor measure."),
    "Backed": ("SEO-RPT-006", "A recommendation needs evidence about its own subject, and a decision that evidence backs or a judgement of this report."),
    "Live": ("SEO-RPT-008", "A recommendation is done only when a lifecycle record shows that its page is deployed."),
    "Voiced": ("SEO-RPT-002", "Typed words hold no number, date, price, address, promise or result. Name a fact for that."),
    "ReadTwice": ("SEO-RPT-014", "Advice and opinions need a writer, and another person who read them for hidden claims."),
    "Followed": ("SEO-RPT-015", "The report is not the text that follows from its record and its sources. Write it again, and never edit it by hand."),
}
RECORD = ("version", "writer", "reader", "sources", "facts", "recommendations", "judgements", "unknowns")
STATUS = {"recommended": parts.Status_Recommended, "rejected": parts.Status_Rejected, "done": parts.Status_Finished}
LATER = 28


def spoken(made):
    return "".join(chr(ord(one)) for one in made)


def typed(value, what):
    need(isinstance(value, str), f"{what} must be text")
    return sealed(value)


def date(day):
    return types.Date_Date(ordinal(day), sealed(day))


def after(day, count):
    return str(dt.date.fromisoformat(day) + dt.timedelta(days=count))


def opened(folder, site):
    certificate = read_any(folder / "certificate.json")
    kind = filled(certificate["kind"], "the kind of a source").replace("seo.", "", 1)
    need(kind in OFFERS, f"a report cannot take facts from seo.{kind}. Use one of {', '.join(OFFERS)}")
    found = read_any(folder / OFFERS[kind][0])
    host = urlsplit(found["origin"]).hostname if kind == "scorecard" else certificate["site"]
    host = site if host == f"www.{site}" else host
    day = read_on(kind, folder, found, certificate["asOf"])
    offers, gaps = offers_of(kind, found, host, day)
    return dict(kind=certificate["kind"], site=host, named=certificate["site"], run=certificate["run"], day=day, issued=certificate["asOf"], output=certificate["output"]["path"], offers=offers, gaps=gaps)


def sources_of(bundle, record, site):
    made = []
    for one in items(record["sources"], "sources"):
        with_keys(one, ("id", "folder"), "each source")
        folder = bundle / filled(one["folder"], "the folder of a source")
        made.append({**opened(folder, site), "id": one["id"], "folder": one["folder"], "digest": hashlib.sha256((folder / "certificate.json").read_bytes()).hexdigest()[:16]})
    known = {one["named"]: one["site"] for one in made if one["kind"] == "seo.scorecard"}
    return [{**one, "site": known.get(one["named"], one["site"])} if one["kind"] == "seo.spending" else one for one in made]


def advised(one):
    with_keys(one, ("id", "about", "decision", "action", "measure", "reason", "evidence", "judgement", "status"), "each recommendation")
    need(one["status"] in STATUS, f"a recommendation is {', '.join(STATUS)}")
    need(isinstance(one["evidence"], list), "evidence must list facts")
    backing = types.Option_None() if one["judgement"] is None else types.Option_Some(typed(one["judgement"], "a judgement"))
    words = [typed(one[key], key) for key in ("id", "about", "decision", "action", "measure", "reason")]
    return parts.Advice_Advice(*words, listed(typed(name, "evidence") for name in one["evidence"]), backing, STATUS[one["status"]]())


def rows(record, key, keys, make):
    return listed(make(*(typed(with_keys(one, keys, f"each entry of {key}")[name], name) for name in keys)) for one in items(record[key], key))


def asked(record, sources, site, day):
    need(record["version"] == 1, "owner-report.json must have version 1")
    return parts.Request_Request(
        sealed(site), date(day), date(after(day, LATER)), *(sealed(flat(record[key])) for key in ("writer", "reader")), *(sealed(person(record[key])) for key in ("writer", "reader")),
        listed(parts.Source_Source(*(sealed(one[key]) for key in ("id", "site", "kind")), date(one["day"] or one["issued"]), one["day"] is not None, sealed(one["digest"]), listed(one["offers"]), listed(one["gaps"])) for one in sources),
        rows(record, "facts", ("id", "source", "say", "about"), parts.Fact_Fact), listed(advised(one) for one in items(record["recommendations"], "recommendations")),
        rows(record, "judgements", ("id", "text"), parts.Opinion_Opinion), rows(record, "unknowns", ("id", "text", "blocks", "next"), parts.Doubt_Doubt),
    )


def culprit(rule, request):
    rules, plain = policy.default__, text.default__.Plain
    for one in request.advice:
        held = {"Complete": rules.AdviceComplete, "Backed": rules.AdviceBacked, "Live": rules.AdviceLive}.get(rule)
        if held and not held(request, one):
            return f" See {spoken(one.id_)}."
    if rule == "Bound":
        return next((f" See {spoken(one.id_)}." for one in request.facts if finding.default__.Found(request, one).is_None), " The report has no fact.")
    if rule == "Voiced":
        said = [(one.id_, part) for one in request.advice for part in (one.decision, one.action, one.measure, one.reason)] + [(one.id_, one.text) for one in request.opinions] + [(one.id_, part) for one in request.doubts for part in (one.text, one.blocks, one.next_)]
        return next((f" See {spoken(name)}: {spoken(part)!r}" for name, part in said if not plain(part)), "")
    return ""


def refusal(verdict, request):
    rule = type(verdict.rule).__name__[len("Rule_"):]
    return answer("rejected", property=RULES[rule][0], message=RULES[rule][1] + culprit(rule, request))


def statement(offer):
    basis = spoken(finding.default__.Mark(offer.basis))
    return {"say": spoken(offer.say), "about": spoken(offer.about), "class": basis, "text": "".join(spoken(one.text) for one in offer.bits), "subject": spoken(offer.subject), "backs": [spoken(one) for one in offer.backs], "due": spoken(offer.due.value.text) if offer.due.is_Some else None, "deployed": offer.live, "read": str(dt.date.fromordinal(offer.read.value)) if offer.read.is_Some else None}


def explained(request, sources, record):
    from_, rules = {one["id"]: one for one in sources}, finding.default__
    for fact in request.facts:
        source = from_[spoken(fact.source)]
        yield {"id": spoken(fact.id_), **statement(rules.Found(request, fact).value), "from": f"{source['folder']}/{source['output']}", "kind": source["kind"], "run": source["run"]}
    for one in request.advice:
        certified = rules.BasisOf(request, one).is_Certified
        yield {"id": spoken(one.id_), "class": spoken(rules.Mark(rules.BasisOf(request, one))), "text": f"{spoken(one.about)}: {spoken(one.decision)}", "evidence": [spoken(name) for name in one.evidence], "judgement": spoken(one.judgement.value) if one.judgement.is_Some else None, "decided": "a certified rule" if certified else "a person", "review": None if one.status.is_Rejected else spoken(rules.ReviewAt(request, one).text), "reviewed": "the earliest date of its evidence" if rules.Soonest(request, one.evidence).is_Some else f"{LATER} days after the report, because no evidence names a date"}
    for mark, kept in (("JUDGED", request.opinions), ("UNKNOWN", request.doubts)):
        for one in kept:
            yield {"id": spoken(one.id_), "class": mark, "text": spoken(one.text), "writer": flat(record["writer"]), "reader": flat(record["reader"])}


def report(args):
    record = with_keys(read_any(args.bundle / "owner-report.json"), RECORD, "owner-report.json")
    need(isinstance(record["writer"], str) and isinstance(record["reader"], str), "writer and reader must be text")
    sources = sources_of(args.bundle, record, args.site)
    request = asked(record, sources, args.site, args.as_of)
    if args.draft:
        verdict, lines = checker.default__.Draft(request)
        if verdict.is_Refused:
            return refusal(verdict, request)
        print(json.dumps({"verdict": "accepted", "text": "".join(spoken(line) + "\n" for line in lines)}))
        return 0
    lines = (args.bundle / "owner-report.md").read_bytes().decode("utf-8").split("\n")
    need(lines.pop() == "", "owner-report.md must end with a new line")
    verdict = checker.default__.Check(request, listed(sealed(line) for line in lines))
    if verdict.is_Refused:
        return refusal(verdict, request)
    if not args.explain:
        return answer("accepted")
    print(json.dumps({"verdict": "accepted", "claims": list(explained(request, sources, record))}))
    return 0


def facts(args):
    source = opened(args.bundle, args.site)
    gaps = [{"text": "".join(spoken(one.text) for one in gap.bits), "next": spoken(gap.next_)} for gap in source["gaps"]]
    print(json.dumps({"verdict": "accepted", "kind": source["kind"], "site": source["site"], "day": source["day"], "facts": [statement(one) for one in source["offers"]], "unknown": gaps}))
    return 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    for name in ("--as-of", "--site"):
        parser.add_argument(name, required=True)
    for name in ("--draft", "--explain", "--facts"):
        parser.add_argument(name, action="store_true")
    args = parser.parse_args()
    try:
        return facts(args) if args.facts else report(args)
    except (Malformed, AttributeError, KeyError, IndexError, StopIteration, TypeError, ValueError, *UNREADABLE) as error:
        return answer("malformed", message=f"{error.args[0]} is missing from a record" if isinstance(error, KeyError) else str(error))


if __name__ == "__main__":
    sys.exit(main())
