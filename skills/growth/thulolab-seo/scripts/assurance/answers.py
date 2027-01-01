import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/answer-audit")]

from reading import UNREADABLE, Malformed, Names, answer, filled, flat, items, listed, need, ordinal, person, read_any, read_json, sealed, with_keys
import AnswerChecker as checker
import AnswerOpen as opens
import AnswerRecord as records
import AnswerReport as reports
import AnswerTypes as types

PROPERTY = {"Planned": 1, "Panel": 2, "Bound": 2, "CountsKept": 3, "HeadKept": 3, "RowsKept": 4, "LabelsSound": 5, "Reviewed": 5, "Facts": 6, "LossesKept": 7, "LossesPlan": 7, "Fixes": 8, "Before": 9, "ShiftsKept": 9, "Paid": 10, "Asked": 13, "SilencesKept": 13, "Settling": 14, "DoubtsKept": 14, "ClaimsKept": 6, "Reasked": 8, "DueKept": 8}
WHY = {
    "Planned": "An answer that was planned has neither a capture nor a reason, or has both.",
    "Panel": "The panel is not the one the terms describe: an id or a question stands twice, a buyer prompt is missing, or the size is outside the limits.",
    "Bound": "An answer file does not hold its question and its own capture id, is shorter than 200 characters, or shares an id or a place with another.",
    "CountsKept": "A total in the report is not the count of its rows.",
    "HeadKept": "The prompts, wrapper, settings, models, dates or amount spent in the report are not those of the audit.",
    "RowsKept": "A row in the report does not follow from the trace, the links and the review.",
    "LabelsSound": "An answer counts as recommended and not as named.",
    "Reviewed": "The review does not label every answer once, has fewer than five labels checked by another reader, or is over a day older than an answer, whose time is in UTC.",
    "Facts": "A claim is not in the answer word for word, has no dated source that somebody read, or lacks its correction. Check it, or take it out of facts.json.",
    "ClaimsKept": "The report does not say how many claims of facts.json were checked.",
    "LossesKept": "The lost buyer prompts in the report are not the ones in its rows.",
    "LossesPlan": "A lost buyer prompt has neither a fix nor a reason in fixes.json.",
    "Fixes": "A fix is incomplete, names an unknown prompt, or its recheck is not 14 to 28 days after it ships.",
    "Before": "The earlier audit ended after this one began, or both hold the same capture.",
    "ShiftsKept": "The comparison does not follow from the two audits. Only the same prompts, wrapper, settings and model are compared.",
    "Asked": "No buyer prompt has a first answer in this audit, so it cannot say how many were lost. Ask them first.",
    "SilencesKept": "The prompts without a first answer are not the ones the report names as unanswered.",
    "Settling": "Two readers disagree whether a buyer prompt recommends the site and nobody settled it in resolutions, or the terms name no buyer prompt.",
    "DoubtsKept": "The report does not name every buyer prompt that is open: a first answer nobody could judge, or a loss seen only in a repeat.",
    "Reasked": "The re-ask day of a fix has passed and no audit asked its prompts again. Run make scorecard-refresh AUDIT=<date>, then name that folder in asked of the fix.",
    "DueKept": "The report does not name every fix that still has to be asked again, with its day.",
    "Paid": "A paid answer has no settled ask in asks.json, or an ask that was answered has no capture. Settle it with scorecard.mjs budget.",
}
SETTINGS = ("surface", "locale", "signedIn", "context", "method")
MEASURES = ("retrieved", "cited", "named", "recommended")
MEASURE = dict(zip(MEASURES, (types.Measure_Retrieved, types.Measure_Cited, types.Measure_Named, types.Measure_Recommended)))
VALUE = {"yes": types.Value_Yes, "no": types.Value_No, "unknown": types.Value_Unseen}
SUPPORT = {"supported": records.Support_Backed, "contradicted": records.Support_Opposed, "insufficient": records.Support_TooLittle, "unchecked": records.Support_Unchecked}
TRUTH = {"correct": records.Truth_Correct, "wrong": records.Truth_Wrong, "outdated": records.Truth_Outdated, "unchecked": records.Truth_Unread}
WHEN = {"not judged": False, "lost in a repeat": True}
BY_HAND = ("paste", "capture")
REPORT = ("version", "audit", "since", "terms", "wrapper", "first", "last", "prompts", "engines", "rows", "totals", "lost", "spent", "changes", "unanswered", "open", "claims", "due")
OBSTACLE = {None: reports.Obstacle_None, "prompts": reports.Obstacle_Prompts, "engine": reports.Obstacle_NewEngine, "settings": reports.Obstacle_Settings, "model": reports.Obstacle_Model}


def whole(value, what):
    need(type(value) is int, f"{what} must be a whole number")
    return value


def chosen(table, value, what):
    need((value is None or isinstance(value, str)) and value in table, f"{what} cannot be {value!r}")
    return table[value]


def day(moment, what):
    need(isinstance(moment, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}(T.+)?", moment), f"{what} needs a date")
    return ordinal(moment[:10])


def some_day(value, what):
    return 0 if value is None else day(value, what)


def owns(owned, address):
    try:
        found = urlsplit(address)
        host = (found.hostname or "").lower().rstrip(".")
    except ValueError:
        return False
    path = found.path or "/"
    return found.scheme in ("http", "https") and any(
        (host == one["host"] or host.endswith("." + one["host"]))
        and (not one.get("path") or path == one["path"] or path.startswith(one["path"].rstrip("/") + "/"))
        and (not one.get("segment") or one["segment"] in path.split("/"))
        for one in owned
    )


def read_prompts(path):
    header, rows = ["id", "prompt"], []
    for line in path.read_text("utf-8").split("\n"):
        line = line.strip()
        if not line.startswith("|"):
            continue
        cells = [cell.strip() for cell in re.sub(r"^\||\|$", "", line).split("|")]
        if cells[0] == "id":
            header = cells
        elif re.fullmatch(r"[pb][0-9]+", cells[0]):
            rows.append((cells[0], filled(dict(zip(header, cells)).get("prompt"), f"the prompt {cells[0]}")))
    return rows


class Reader:
    def __init__(self, bundle, today, site):
        self.bundle, self.today, self.site, self.name = bundle, today, site, Names()

    def optional(self, name, otherwise):
        path = self.bundle / name
        return read_any(path) if path.is_file() else otherwise

    def slot(self, one):
        return types.Slot_Slot(self.name(filled(one.get("engine"), "an engine")), self.name(filled(one.get("prompt"), "a prompt id")), whole(one.get("sample"), "a sample"))

    def prompts(self, rows):
        return listed([types.Prompt_Prompt(self.name(key), sealed(flat(text)), key.startswith("b")) for key, text in rows])

    def cohort(self, engine, settings, models):
        need(isinstance(settings, dict) and all(key in settings for key in SETTINGS), f"{engine} needs its settings: {', '.join(SETTINGS)}")
        return types.Cohort_Cohort(self.name(engine), sealed(json.dumps({key: settings[key] for key in SETTINGS}, sort_keys=True)), listed([self.name(model) for model in models]))

    def capture(self, one, settings, owned, home=None):
        slot, file = self.slot(one), one.get("file")
        need(isinstance(file, str) and re.fullmatch(r"[a-z0-9-]+/[\w-]+\.md", file), f"{file!r} is not an answer file")
        text, number = flat(((home or self.bundle) / file).read_text("utf-8")), filled(one.get("id"), "a capture id")
        trace, links = one.get("trace"), one.get("links")
        need(isinstance(trace, dict) and type(trace.get("complete")) is bool and isinstance(trace.get("urls"), list), f"{file} needs trace with complete and urls")
        need(links is None or isinstance(links, list), f"{file}: links must be a list or null")
        words, stamp = self.questions.get(one["prompt"], ""), f"capture {number}"
        return types.Capture_Capture(
            self.name(number), slot, day(one.get("capturedAt"), file), sealed(text), text.find(words), sealed(stamp), text.find(stamp),
            (one.get("context") or settings["context"]) == "fresh", settings["method"] not in BY_HAND, self.name(one.get("model") or settings.get("model")),
            any(owns(owned, url) for url in trace["urls"]), trace["complete"], links is not None, any(owns(owned, url) for url in links or []),
        )

    def review(self, captures):
        found = read_any(self.bundle / "review.json")
        need(isinstance(found, dict) and found.get("version") == 1 and isinstance(found.get("labels"), dict), "review.json needs version 1 and labels")
        labels = found["labels"]
        for key, label in labels.items():
            need(isinstance(label, dict) and "cited" not in label, f"review.json {key}: the links decide cited, not a label")
        ordered = [one["id"] for one in captures if one["id"] in labels]
        ordered += [key for key in labels if key not in ordered]
        pair = lambda one, what: [chosen(VALUE, one.get(key), f"{what}: {key}")() for key in ("named", "recommended")]
        return types.Review_Review(
            self.person(found.get("reviewer")), day(found.get("date"), "review.json"), found.get("freshContext") is True,
            listed([types.Label_Label(self.name(key), *pair(labels[key], key)) for key in ordered]),
            listed([types.Second_Second(self.name(one.get("capture")), self.person(one.get("by")), *pair(one, "a check")) for one in items(found.get("checks", []), "checks")]),
            listed([types.Settled_Settled(self.name(one.get("capture")), chosen(MEASURE, one.get("measure"), "a resolution")(), chosen(VALUE, one.get("value"), "a resolution")(), sealed(flat(one.get("reason") or ""))) for one in items(found.get("resolutions", []), "resolutions")]),
        )

    def person(self, name):
        return self.name(("person", person(filled(name, "a reader's name"))))

    def fact(self, one, texts):
        span, truth = flat(one.get("span") or ""), one.get("truth")
        need(isinstance(truth, dict), "a claim needs truth")
        cites = [records.Cite_Cite(chosen(SUPPORT, cite.get("support"), "support")(), sealed(flat(cite.get("passage") or "") if is_link(cite.get("url")) else ""), some_day(cite.get("date"), "a citation")) for cite in items(one.get("citations", []), "citations")]
        return records.Fact_Fact(
            self.name(one.get("capture")), sealed(span), texts.get(one.get("capture"), "").find(span), listed(cites), chosen(TRUTH, truth.get("status"), "truth.status")(),
            is_link(truth.get("evidenceUrl")), some_day(truth.get("date"), "truth"), bool(one.get("correction") and one.get("owner")),
        )

    def later(self, one, owned):
        folder = one.get("asked")
        if folder is None:
            return []
        need(isinstance(folder, str) and re.fullmatch(r"answers-[\w-]+", folder), "asked must name an answers folder")
        home = self.bundle.parent / folder
        audit = read_any(home / "audit.json")
        return [self.capture(found, audit["engines"][found["engine"]], owned, home) for found in items(audit.get("captures"), "captures") if found.get("prompt") in one["prompts"]]

    def fix(self, one, owned):
        sound = all(isinstance(one.get(key), str) and one[key].strip() for key in ("id", "action", "evidence", "owner")) and one.get("type") in ("OWN", "CLAIM", "CORRECT", "EARN")
        need(isinstance(one.get("prompts"), list) and not one.get("engine"), "a fix needs prompts, and covers every engine")
        return records.Fix_Fix(self.name(("fix", one.get("id"))), listed([self.name(prompt) for prompt in one["prompts"]]), sound, some_day(one.get("ship"), "ship"), some_day(one.get("recheck"), "recheck"), listed(self.later(one, owned)))

    def asks(self):
        ledger = self.optional("asks.json", {"version": 2, "calls": {}})
        need(isinstance(ledger, dict) and ledger.get("version") == 2 and isinstance(ledger.get("calls"), dict), "asks.json must be a ledger of version 2")
        made = []
        for key, call in ledger["calls"].items():
            parts = key.split("/")
            need(len(parts) == 3 and parts[2].isdigit(), f"asks.json: {key} is not an ask")
            sends = [one for one in items(call.get("attempts"), key) if not one.get("free")]
            made.append(records.Ask_Ask(self.slot({"engine": parts[0], "prompt": parts[1], "sample": int(parts[2])}), listed([records.Send_Send(one.get("charge") is not None, whole(one.get("charge") or 0, key), one.get("outcome") == "answered") for one in sends])))
        return listed(made)

    def report(self, found):
        with_keys(found, REPORT, "the report")
        need(found["version"] == 1, "the report must have version 1")
        prompts = [(filled(one.get("id"), "a prompt id"), filled(one.get("prompt"), "a prompt")) for one in items(found["prompts"], "prompts")]
        rows = [reports.Row_Row(types.Slot_Slot(self.name(one.get("engine")), self.name(one.get("prompt")), 1), self.name(one.get("capture")), listed([chosen(VALUE, one.get(key), key)() for key in MEASURES])) for one in items(found["rows"], "rows")]
        tallies = [reports.Tally_Tally(self.name(one.get("engine")), chosen({"branded": True, "unbranded": False}, one.get("panel"), "a panel"), chosen(MEASURE, one.get("measure"), "a measure")(), *(whole(one.get(key), key) for key in ("yes", "no", "unknown"))) for one in items(found["totals"], "totals")]
        losses = [reports.Loss_Loss(self.name(one.get("engine")), self.name(one.get("prompt")), self.name(one.get("capture")), reports.Plan_LeftAlone() if one.get("fix") is None else reports.Plan_ByFix(self.name(("fix", one["fix"])))) for one in items(found["lost"], "lost")]
        return reports.Report_Report(
            self.prompts(prompts), sealed(filled(found["wrapper"], "the wrapper")), listed([self.cohort(one.get("engine"), one.get("settings"), one.get("models") or []) for one in items(found["engines"], "engines")]),
            ordinal(found["first"]), ordinal(found["last"]), listed(rows), listed(tallies), listed(losses), whole(found["spent"], "spent"), listed([self.shift(one) for one in items(found["changes"], "changes")]),
            listed([reports.Silence_Silence(self.name(one.get("engine")), self.name(one.get("prompt"))) for one in items(found["unanswered"], "unanswered")]),
            listed([reports.Doubt_Doubt(self.name(one.get("engine")), self.name(one.get("prompt")), self.name(one.get("capture")), chosen(WHEN, one.get("why"), "why")) for one in items(found["open"], "open")]), whole(found["claims"], "claims"),
            listed([reports.Due_Due(self.name(("fix", one.get("fix"))), ordinal(one.get("day"))) for one in items(found["due"], "due")]),
        )

    def shift(self, one):
        moves = [reports.Move_Move(chosen(MEASURE, move.get("measure"), "a measure")(), *(whole(move.get(key), key) for key in ("joint", "before", "after", "gained", "lost"))) for move in items(one.get("moves"), "moves")]
        return reports.Shift_Shift(self.name(one.get("engine")), chosen(OBSTACLE, one.get("refused"), "refused")(), listed(moves))

    def terms(self, found):
        with_keys(found, ("buyers", "repeats", "panel", "owned"), "terms")
        panel = with_keys(found["panel"], ("unbranded", "branded"), "terms.panel")
        need(isinstance(panel["unbranded"], list) and len(panel["unbranded"]) == 2 and isinstance(found["buyers"], list), "terms needs buyers and a panel with two limits")
        need(all(isinstance(one.get("host"), str) for one in items(found["owned"], "terms.owned")), "each place we own needs a host")
        need(any(self.site == one["host"] or self.site.endswith("." + one["host"]) for one in found["owned"]), f"terms.owned does not hold {self.site}")
        return types.Terms_Terms(listed([self.name(one) for one in found["buyers"]]), whole(found["repeats"], "repeats"), *(whole(one, "a panel limit") for one in panel["unbranded"]), whole(panel["branded"], "branded"))

    def read(self):
        found = read_json(self.bundle / "answer-audit.json", REPORT)
        audit = read_any(self.bundle / "audit.json")
        need(isinstance(audit, dict) and audit.get("version") == 1 and isinstance(audit.get("engines"), dict), "audit.json needs version 1 and engines")
        need(found["audit"] == audit.get("audit"), "the report names another audit")
        terms, rows = self.terms(found["terms"]), read_prompts(self.bundle / "prompts.md")
        self.questions = {key: flat(text) for key, text in rows}
        captures, engines = items(audit.get("captures"), "captures"), audit["engines"]
        need(all(one.get("engine") in engines for one in captures), "an answer belongs to an engine without settings")
        models = {engine: sorted({one.get("model") or settings.get("model") for one in captures if one["engine"] == engine}, key=lambda model: (model is None, model or "")) for engine, settings in engines.items()}
        cohorts = listed([self.cohort(engine, settings, models[engine]) for engine, settings in engines.items()])
        self.places = [f"{one.get('engine')} {one.get('prompt')}" for one in captures]
        made = listed([self.capture(one, engines[one["engine"]], found["terms"]["owned"]) for one in captures])
        texts = {one["id"]: flat((self.bundle / one["file"]).read_text("utf-8")) for one in captures}
        fixes, since = self.optional("fixes.json", {}), reports.Since_Nothing()
        if found["since"] is not None:
            need(isinstance(found["since"], str) and re.fullmatch(r"answers-[\w-]+", found["since"]), "since must name an answers folder")
            since = reports.Since_Earlier(self.report(read_any(self.bundle.parent / found["since"] / "answer-audit.json")))
        request = records.Audit_Audit(
            self.today, self.prompts(rows), sealed(filled(audit.get("wrapper"), "the wrapper")), cohorts, terms, made,
            listed([types.Gap_Gap(self.slot(one), sealed(flat(one.get("reason") or ""))) for one in items(audit.get("missing", []), "missing")]), self.review(captures),
            listed([self.fact(one, texts) for one in items(read_any(self.bundle / "facts.json").get("assertions"), "assertions")]), listed([self.fix(one, found["terms"]["owned"]) for one in items(fixes.get("fixes", []), "fixes")]),
            listed([records.Excuse_Excuse(self.name(one.get("prompt")), records.Scope_Everywhere() if one.get("engine") is None else records.Scope_Only(self.name(filled(one["engine"], "the assistant a reason is for"))), sealed(flat(one.get("reason") or ""))) for one in items(fixes.get("reasons", []), "reasons")]), self.asks(), since,
        )
        return request, self.report(found)


def is_link(address):
    return isinstance(address, str) and re.match(r"https?://[^/\s]+", address) is not None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    for name in ("--as-of", "--site"):
        parser.add_argument(name, required=True)
    args = parser.parse_args()
    try:
        reader = Reader(args.bundle, ordinal(args.as_of), args.site)
        request, report = reader.read()
    except (Malformed, AttributeError, TypeError, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    verdict = checker.default__.Check(request, report)
    if verdict.is_Accepted:
        return answer("accepted")
    rule = type(verdict.rule).__name__[len("Rule_"):]
    open_ = [place for at, place in enumerate(reader.places) if rule == "Settling" and len(request.review.labels) == len(reader.places) and opens.default__.Contested(request, at)]
    return answer("rejected", property=f"SEO-AEO-{PROPERTY[rule]:03}", message=WHY[rule] + (f" Not settled: {', '.join(open_)}." if open_ else ""))


if __name__ == "__main__":
    sys.exit(main())
