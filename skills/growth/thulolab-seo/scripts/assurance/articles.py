import argparse
import hashlib
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/article-records")]

from reading import UNREADABLE, Malformed, Names, answer, filled, flat, fraction, items, listed, need, ordinal, read_any, read_json, sealed, with_keys
import ArticleChecker as checker
import ArticleTypes as types

PROPERTY = {"Text": 1, "VerdictKept": 1, "Rounds": 2, "Readers": 3, "Findings": 4, "Questions": 6, "Editing": 7, "Claims": 8, "Quotations": 9, "Searched": 10, "OwnSite": 11}
WHY = {
    "Text": "The last saved round is not the article as it stands now.",
    "VerdictKept": "verdict.json does not say what the last panel said about this text.",
    "Rounds": "Two rounds are needed, each with one editor, fact reader, listener and intended reader and two visitors with different tasks, all on the text of that round. No reading may be left out.",
    "Readers": "One person holds two roles, or reads twice.",
    "Findings": "A finding was not retested by the next panel, a failed draft did not change, or a finding is still open.",
    "Questions": "The final editor changed, dropped or could not answer one of the frozen critical questions.",
    "Editing": "The final editor did not clear the text, rated a part below 3, or gave fewer than 90 of 100.",
    "Claims": "A claim, the answer or the moment is not in the text word for word, or fewer than five claims were checked against an opened source.",
    "Quotations": "A quotation in quotes.json is not in the article, or not in its passage in this order, or lacks its source and day.",
    "Searched": "The search page is for another query or country, is older than 31 days, or names fewer than three ranking sites.",
    "OwnSite": "The page is not on the site this certificate is for.",
}
ROLES = {"editor": types.Role_Editor, "facts": types.Role_Facts, "person": types.Role_Person, "listener": types.Role_Listener, "visitor": types.Role_Visitor}
RATINGS = ("promise", "coverage", "evidence", "explanation", "payoff", "limits", "contribution", "economy")
READY = "ready for the owner"


def split(raw):
    parts = re.match(r"---\n([\s\S]*?)\n---\n([\s\S]*)$", raw)
    return (parts.group(1), parts.group(2)) if parts else ("", raw)


def heads(front):
    found = [re.search(rf'^{name}: *"?(.*?)"?$', front, re.M) for name in ("title", "seo_title", "description")]
    return [one.group(1) if one else "" for one in found]


def digest(raw):
    front, body = split(raw)
    return hashlib.sha256(("\n".join(heads(front)) + "\n" + body.strip()).encode("utf-8")).hexdigest()[:16]


def typed(text):
    for marks, mark in (("\u201c\u201d\u201e\u00ab\u00bb", '"'), ("\u2018\u2019\u201a", "'"), ("\u2010\u2011\u2012\u2013\u2014\u2015", "-"), ("\u2026", "..."), ("\u00ad\u200b\u2060\ufeff", "")):
        for one in marks:
            text = text.replace(one, mark)
    return flat(text)


def unmarked(text):
    text = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"(\*\*|__|`)", "", re.sub(r"^\s*>\s?", "", text, flags=re.M))
    return re.sub(r"(^|[\s\"'(])[*_](?=\S)", r"\1", re.sub(r"(?<=\S)[*_](?=[\s\"').,;:!?]|$)", "", text, flags=re.M), flags=re.M)


def tail(text):
    return re.sub(r"[.,]$", "", re.sub(r'^"|"$', "", text))


def in_order(name):
    return [(0, int(part), "") if part.isdigit() else (1, 0, part) for part in re.split(r"([0-9]+)", name)]


def bare(host):
    return re.sub(r"^www\.", "", (host or "").lower())


def host_of(address):
    try:
        found = urlsplit(address if isinstance(address, str) else "")
        return bare(found.hostname) if found.scheme in ("http", "https") else ""
    except ValueError:
        return ""


def passage(words, text):
    words = words if isinstance(words, str) else ""
    return types.Passage_Passage(sealed(words), text.find(words))


def long(value):
    return isinstance(value, str) and len(value.strip()) >= 8


class Reader:
    def __init__(self, bundle, today, site):
        self.bundle, self.today, self.site, self.name = bundle, today, site, Names()

    def person(self, name):
        return self.name(("person", filled(name, "a reader's name").strip().lower()))

    def ask(self, text):
        return self.name(("question", " ".join("".join(one if one.isalnum() else " " for one in filled(text, "a question").lower().replace("'", "").replace("\u2019", "")).split())))

    def record(self):
        record = read_any(self.bundle / "record.json")
        need(isinstance(record, dict), "record.json must be a record")
        own = set(record)
        for path in sorted(self.bundle.glob("record-*.json"), key=lambda path: in_order(path.name)):
            for key, value in read_any(path).items():
                need(key not in own, f"{key} stands in record.json and in {path.name}")
                need(key not in record or (isinstance(value, list) and isinstance(record[key], list)), f"{key} in {path.name} cannot go on from another part")
                record[key] = [*record[key], *value] if key in record else value
        return record

    def readings(self):
        found = {path.name: read_any(path) for path in sorted((self.bundle / "readings").glob("*.json"))}
        need(all(isinstance(one, dict) for one in found.values()), "each reading must be a record")
        asked = [name for name in found if name.startswith("questions")]
        need(len(asked) == 1, "keep one frozen questions file")
        return found, found[asked[0]]

    def reading(self, file, readings):
        role = next((role for role in ROLES if isinstance(file, str) and file.startswith(role + "-")), None)
        need(role and file in readings, f"the panel names {file}, which is not a reading")
        one, task, mark = readings[file], "", 0
        if role == "visitor":
            need(isinstance(one.get("task"), dict), f"{file} needs its task")
            task, mark = filled(one["task"].get("scenario"), f"the scenario in {file}").strip().lower(), self.mark(one.get("mark"))
        held = bool(one.get("blockers")) or len(one.get("twice") or []) > 2
        return types.Reading_Reading(self.name(("file", file)), ROLES[role](), self.person(one.get("by")), self.name(("text", one.get("text"))), self.name(("task", task)), role != "visitor" or one["task"].get("passed") is True, mark, held)

    def mark(self, value):
        scaled = fraction(value, "a mark") * 1000
        need(scaled.denominator == 1 and 0 <= scaled <= 10000, "a mark is 0 to 10 with at most three decimals")
        return int(scaled)

    def round(self, number, one, readings):
        raw = (self.bundle / "rounds" / f"{number}.md").read_text("utf-8")
        need(digest(raw) == one.get("text"), f"round {number} names another text than rounds/{number}.md")
        need(isinstance(one.get("panel"), list), f"round {number} needs its panel")
        told = [types.Finding_Finding(self.name(("finding", filled(item.get("id"), "a finding's id"))), passage(item.get("quote"), raw)) for item in items(one.get("findings"), "findings")]
        tests = [types.Retest_Retest(self.name(("finding", item.get("id"))), self.person(item.get("by")), passage(item.get("quote"), raw), item.get("result") != "resolved") for item in items(one.get("retests"), "retests")]
        return types.Round_Round(self.name(("text", one["text"])), sealed(raw), listed([self.reading(file, readings) for file in one["panel"]]), listed(told), listed(tests))

    def edit(self, editor, body):
        ratings = editor.get("ratings")
        need(isinstance(ratings, dict) and all(type(ratings.get(key)) is int for key in RATINGS), f"the editor rates {', '.join(RATINGS)} with whole numbers")
        answers = [types.Answer_Answer(self.ask(one.get("question")), one.get("critical") is True, one.get("score") if type(one.get("score")) is int else -1, passage(one.get("where"), body)) for one in items(editor.get("questions"), "the editor's questions")]
        return types.Edit_Edit(self.person(editor.get("by")), editor.get("verdict") == "READY FOR EDITOR" and editor.get("blockers") == [], listed([ratings[key] for key in RATINGS]), listed(answers))

    def quotation(self, one, plain):
        source = one.get("source")
        need(isinstance(source, dict), "a quotation needs its source")
        quote, printed = typed(unmarked(one.get("quote") or "")), typed(source.get("passage") or "")
        pieces, end = [], 0
        parts = [tail(quote)] if tail(quote) in printed else [part for part in re.split(r"\s*\[\.\.\.\]\s*|\s*\.\.\.\s*|\s*\[[^\]]*\]\s*", tail(quote)) if part]
        for part in parts:
            at = printed.find(part, end)
            pieces.append(types.Passage_Passage(sealed(part), at))
            end = at + len(part) if at >= 0 else end
        sourced = bool(host_of(source.get("url")) and typed(one.get("attribution") or ""))
        return types.Quotation_Quotation(self.name(("quotation", one.get("id"))), passage(tail(quote), plain), listed(pieces), sealed(printed), sourced, ordinal(source.get("read")))

    def search(self, record):
        saved, plan = read_any(self.bundle / "search-page.json"), record.get("search")
        need(isinstance(saved, dict) and isinstance(plan, dict), "the record needs search, and search-page.json its research")
        hosts = [host_of(one.get("site")) for one in items(plan.get("ranking"), "search.ranking") if str(one.get("title") or "").strip()]
        term = lambda place, key: self.name((key, filled(place.get(key), f"search {key}").strip().lower()))
        return plan, types.Search_Search(term(plan, "query"), term(saved, "query"), term(plan, "country"), term(saved, "country"), listed([self.name(("host", host)) for host in hosts if host]), ordinal(saved.get("on")))

    def verdict(self, found):
        with_keys(found["editor"], ("by", "score"), "editor")
        need(found["version"] == 1 and found["decision"] == READY, f"the decision must be: {READY}")
        score = fraction(found["editor"]["score"], "the score") * 4
        need(score.denominator == 1 and all(type(found[key]) is int for key in ("rounds", "quotations")) and isinstance(found["readBy"], list), "the verdict needs its counts and readers")
        return types.Verdict_Verdict(self.name(("url", found["url"])), self.name(("text", found["text"])), found["rounds"], self.person(found["editor"]["by"]), int(score), listed([types.Mark_Mark(self.person(one.get("by")), self.mark(one.get("mark"))) for one in items(found["visitors"], "visitors")]), listed([self.person(one) for one in found["readBy"]]), found["quotations"])

    def read(self):
        found = read_json(self.bundle / "verdict.json", ("version", "url", "text", "rounds", "editor", "visitors", "readBy", "quotations", "decision"))
        raw, record = (self.bundle / "article.md").read_text("utf-8"), self.record()
        (front, body), (readings, brief) = split(raw), self.readings()
        rounds = items(record.get("rounds"), "rounds")
        need(rounds, "the record needs its rounds")
        made = [self.round(number, one, readings) for number, one in enumerate(rounds, 1)]
        editors = [file for file in rounds[-1]["panel"] if file.startswith("editor-")]
        need(editors, "the last round needs its editor")
        plan, search = self.search(record)
        url = plan.get("experiment", {}).get("url")
        whole, plain = "\n".join([*heads(front), body]), typed(unmarked(body))
        claims = [types.Claim_Claim(passage(one.get("quote"), whole), one.get("verdict") == "confirmed", all(long(one.get(key)) for key in ("opened", "says", "against"))) for one in items(record.get("claims"), "claims")]
        path = self.bundle / "quotes.json"
        quotes = items(read_any(path).get("quotes"), "quotes") if path.is_file() else []
        judged = [file for file in readings if file.split("-")[0] in ROLES]
        request = types.Record_Record(
            self.today, self.name(("host", bare(self.site))), self.name(("host", host_of(url))), self.name(("url", url)), self.name(("text", digest(raw))), sealed(raw), sealed(whole), sealed(plain), self.person(record.get("writer")), self.person(brief.get("by")),
            listed([types.Question_Question(self.ask(one.get("question")), one.get("critical") is True) for one in items(brief.get("questions"), "questions")]), listed([self.name(("file", file)) for file in judged]), listed(made), self.edit(readings[editors[0]], raw),
            passage(record.get("answer"), raw), passage(record.get("moment"), raw), listed(claims), listed([self.quotation(one, plain) for one in quotes]), search,
        )
        return request, self.verdict(found)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    for name in ("--as-of", "--site"):
        parser.add_argument(name, required=True)
    args = parser.parse_args()
    try:
        request, verdict = Reader(args.bundle, ordinal(args.as_of), args.site).read()
    except (Malformed, AttributeError, TypeError, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    outcome = checker.default__.Check(request, verdict)
    if outcome.is_Accepted:
        return answer("accepted")
    rule = type(outcome.rule).__name__[len("Rule_"):]
    return answer("rejected", property=f"SEO-ART-{PROPERTY[rule]:03}", message=WHY[rule])


if __name__ == "__main__":
    sys.exit(main())
