import argparse
import datetime as dt
import sys
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/keywords")]

from reading import UNREADABLE, Malformed, answer, listed, need, ordinal, read_json, sealed, with_keys
from phrases import market, normalise, read_phrases, words
import quotes
import yeses
import KeywordChecker as checker
import KeywordEvidence as evidence
import KeywordRecord as records
from keyword_answers import explain

KINDS = {"search-console": evidence.Kind_SearchConsole, "tracked": evidence.Kind_Tracked, "assistant": evidence.Kind_Assistant, "suggestion": evidence.Kind_Suggestion, "rival": evidence.Kind_Rival, "volume": evidence.Kind_Volume, "forum": evidence.Kind_Forum}
SHAPES = {"article": evidence.Shape_Article, "product": evidence.Shape_Product, "tool": evidence.Shape_Tool, "unknown": evidence.Shape_ShapeUnknown}
FORMATS = {"guide": "article", "list": "article", "video": "article", "forum": "article", "product": "product", "store": "product", "tool": "tool", "other": "unknown"}
FITS = {"yes": records.Fit_Fits, "no": records.Fit_Misfit, "unknown": records.Fit_FitUnknown}
DECISIONS = {"improve-existing": records.Decision_ImproveExisting, "merge-existing": records.Decision_MergeExisting, "create-article": records.Decision_CreateArticle, "create-product-page": records.Decision_CreateProductPage, "create-tool": records.Decision_CreateTool, "defer": records.Decision_Defer, "reject": records.Decision_Reject, "unknown": records.Decision_Unknown}
SOURCE = ("id", "kind", "ref", "country", "language", "on", "rows")
RESULTS = ("id", "query", "country", "language", "on", "top")
EXTRA = {"search-console": ("window",), "rival": ("site",), "forum": ("posted",)}
WINDOW = ("start", "end", "search", "filters", "method", "limit", "hidden", "pages", "limits")
GROUP = ("id", "country", "language", "need", "fit", "served", "missing", "needs", "results", "considered", "page", "decision", "reason", "action", "measure", "review")
NOWHERE = -1


def maybe(value):
    return evidence.Maybe_Nothing() if value is None else evidence.Maybe_Some(value)


def place(found, what):
    return evidence.Market_Market(*map(sealed, market(found["country"], found["language"], what)))


def named(items, what):
    need(isinstance(items, list) and all(isinstance(item, dict) for item in items), f"{what} must be a list")
    names = [words(item.get("id"), f"an id in {what}") for item in items]
    need(all(names) and len(set(names)) == len(names), f"every entry in {what} needs an id of its own")
    return {name: index for index, name in enumerate(names)}


def choice(value, options, what):
    need(isinstance(value, str) and value in options, f"{what} is {value!r}. Use one of {', '.join(options)}")
    return options[value]


def count(value, what):
    need(type(value) is int and 0 <= value < 10**15, f"{what} must be a whole number")
    return value


def texts(value, what):
    need(isinstance(value, list) and len(value) <= 500, f"{what} must be a list")
    return [words(item, what) for item in value]


def months(start, end):
    first, after = dt.date.fromordinal(start), dt.date.fromordinal(end + 1)
    return (after.year - first.year) * 12 + after.month - first.month if first.day == 1 and after.day == 1 else 0


def window(found, what):
    with_keys(found, WINDOW, what)
    start, end = ordinal(found["start"]), ordinal(found["end"])
    need(words(found["method"], f"{what}: method") and words(found["limits"], f"{what}: limits"), f"{what} must say how it was exported and what it leaves out")
    need(type(found["pages"]) is bool, f"{what}: pages says whether the export links each query to a page, true or false")
    hidden = choice(found["hidden"], {"none": False, "some": True, "unknown": True}, f"{what}: hidden")
    return evidence.Window_Timed(start, end, months(start, end), sealed(words(found["search"], f"{what}: search")), bool(texts(found["filters"], f"{what}: filters")), hidden, found["pages"], count(found["limit"], f"{what}: limit"))


def read_cost(found, keys, asked, what):
    free = found.get("quote", "") is None and found.get("charged", "") == 0
    bought = () if free or not {"quote", "charged"} <= set(found) else ("provider", "lookup")
    with_keys(found, (*keys, "quote", "charged", *bought), what)
    paid, bill = found["quote"], found["charged"]
    need(paid is None or isinstance(paid, str), f"{what}: quote is the id of a quote, or null")
    return evidence.Cost_Cost(*(sealed(words(found.get(key, ""), f"{what}: {key}")) for key in ("provider", "lookup")), maybe(None if paid is None else asked.get(paid, NOWHERE)), maybe(None if bill is None else quotes.amount(bill, f"{what}: charged")))


def read_source(found, asked):
    what = f"source {found.get('id')}"
    kind = choice(found.get("kind"), KINDS, f"{what}: kind")
    cost = read_cost(found, (*SOURCE, *EXTRA.get(found["kind"], ())), asked, what)
    need(words(found["ref"], f"{what}: ref"), f"{what} must name its file or address in ref")
    return evidence.Source_Source(
        kind(), place(found, what), ordinal(found["on"]), maybe(ordinal(found["posted"]) if "posted" in found else None), count(found["rows"], f"{what}: rows"),
        window(found["window"], f"{what}: window") if "window" in found else evidence.Window_Untimed(),
        sealed(words(found.get("site", ""), f"{what}: site")), cost,
    )


def site_of(url, what):
    try:
        parts = urlsplit(words(url, what))
        host = parts.hostname if parts.scheme in ("http", "https") else None
    except ValueError:
        host = None
    need(host, f"{what}: {url!r} is not a web address")
    return host[4:] if host.startswith("www.") else host


def read_results(found, asked):
    what = f"results page {found.get('id')}"
    cost = read_cost(found, RESULTS, asked, what)
    query = normalise(words(found["query"], f"{what}: query"))
    need(query and isinstance(found["top"], list), f"{what} needs its query and a list of results in top")
    top = [with_keys(row, ("url", "format"), f"{what}: each result") for row in found["top"]]
    return evidence.Results_Results(sealed(query), place(found, what), ordinal(found["on"]), listed([sealed(site_of(row["url"], what)) for row in top]), listed([SHAPES[choice(row["format"], FORMATS, f"{what}: format")]() for row in top]), sealed(words(found["query"], f"{what}: query")), cost)


def read_inventory(path, site):
    found = read_json(path, ("site", "on", "pages", "unread", "phrases"))
    need(found["site"] == site, f"coverage.json was made for {found['site']}, not {site}")
    need(all(isinstance(found[key], list) for key in ("pages", "unread", "phrases")), "pages, unread and phrases in coverage.json must be lists")
    heads = {}
    for row in found["phrases"]:
        with_keys(row, ("phrase", "language", "place", "pages"), "each phrase in coverage.json")
        heads[(row["phrase"], row["language"])] = texts(row["pages"], "pages") if row["place"] == "head" else []
    urls = [words(with_keys(row, ("url", "language"), "each page in coverage.json")["url"], "a page address") for row in found["pages"]]
    return evidence.Inventory_Inventory(listed(map(sealed, urls)), len(found["unread"]), ordinal(found["on"])), heads


def read_served(found, sources, what):
    if found == "unknown":
        return records.Served_ServedUnknown()
    need(isinstance(found, dict) and set(found) in ({"pages"}, {"none"}), f'{what}: served is {{"pages": [...]}}, {{"none": "site"}}, {{"none": "<source id>"}} or "unknown"')
    if "pages" in found:
        return records.Served_ByPages(listed(map(sealed, texts(found["pages"], f"{what}: served"))))
    return records.Served_NoPageBySite() if found["none"] == "site" else records.Served_NoPageByExport(sources.get(words(found["none"], f"{what}: none"), NOWHERE))


def read_group(found, sources, results):
    what = f"group {found.get('id')}"
    with_keys(found, GROUP, what)
    need(isinstance(found["considered"], list), f"{what}: considered must be a list")
    seen = [with_keys(row, ("page", "why"), f"{what}: each considered page") for row in found["considered"]]
    need(all(words(row["why"], f"{what}: why") for row in seen), f"{what}: say why each considered page does not serve the need")
    return records.Group_Group(
        place(found, what), sealed(normalise(words(found["need"], f"{what}: need"))), choice(found["fit"], FITS, f"{what}: fit")(), read_served(found["served"], sources, what),
        sealed(words(found["missing"], f"{what}: missing")), choice(found["needs"], SHAPES, f"{what}: needs")(), NOWHERE if found["results"] is None else results.get(words(found["results"], f"{what}: results"), NOWHERE),
        listed([sealed(words(row["page"], f"{what}: considered page")) for row in seen]), sealed(words(found["page"], f"{what}: page")), choice(found["decision"], DECISIONS, f"{what}: decision")(),
        *(sealed(words(found[key], f"{what}: {key}")) for key in ("reason", "action", "measure")), maybe(None if found["review"] is None else ordinal(found["review"])),
    )


def read_demand(found, what):
    if found == "unknown":
        return records.Demand_DemandUnknown()
    need(isinstance(found, dict) and set(found) in ({"observed"}, {"estimate"}), f'{what}: demand is {{"observed": n}}, {{"estimate": n}} or "unknown"')
    return records.Demand_Observed(count(found["observed"], what)) if "observed" in found else records.Demand_Estimated(count(found["estimate"], what))


def read_line(found, groups):
    what = f"phrase {found.get('phrase') if isinstance(found, dict) else found!r}"
    with_keys(found, ("phrase", "country", "language", "group", "demand", "recurring"), what)
    need(type(found["recurring"]) is bool, f"{what}: recurring is true or false")
    return records.Line_Line(sealed(words(found["phrase"], what)), place(found, what), groups.get(found["group"], NOWHERE) if isinstance(found["group"], str) else NOWHERE, read_demand(found["demand"], what), found["recurring"])


def read_bundle(folder, as_of, site, beside):
    told = read_json(folder / "sources.json", ("sources", "quotes", "results"))
    record = read_json(folder / "decisions.json", ("judge", "groups", "phrases"))
    asked, sources, results = (named(told[key], key) for key in ("quotes", "sources", "results"))
    groups = named(record["groups"], "groups")
    need(isinstance(record["phrases"], list) and len(groups) <= 500 and len(sources) <= 200, "phrases must be a list, with at most 500 groups and 200 sources")
    inventory, heads = read_inventory(folder / "coverage.json", site)
    phrases = []
    for (text, country, language), seen in read_phrases(folder / "phrases.csv").items():
        need((text, language) in heads, f"coverage.json does not hold {text!r} in {language}. Run coverage.py match again")
        readings = [evidence.Reading_Reading(sources.get(one["source"], NOWHERE), maybe(one["value"]), maybe(one["rank"]), sealed(one["page"])) for one in seen]
        phrases.append(evidence.Phrase_Phrase(sealed(text), evidence.Market_Market(sealed(country), sealed(language)), listed(readings), listed(map(sealed, heads[(text, language)]))))
    bids = [quotes.read_quote({key: value for key, value in with_keys(one, ("id", *quotes.KEYS), "each quote").items() if key != "id"}) for one in told["quotes"]]
    judge = with_keys(record["judge"], ("by", "on"), "the judge")
    others = yeses.beside_record(beside, told)
    request = evidence.Request_Request(ordinal(as_of), listed([read_source(one, asked) for one in told["sources"]]), listed(bids), listed(phrases), inventory, listed([read_results(one, asked) for one in told["results"]]), listed([bill for _, bill in others]))
    claim = records.Record_Record(listed([read_line(one, groups) for one in record["phrases"]]), listed([read_group(one, sources, results) for one in record["groups"]]), sealed(words(judge["by"], "the judge")), ordinal(judge["on"]))
    return request, claim, told, record, others


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    for name in ("--as-of", "--site"):
        parser.add_argument(name, required=True)
    parser.add_argument("--yeses", type=Path, required=True)
    args = parser.parse_args()
    try:
        request, claim, told, record, others = read_bundle(args.bundle, args.as_of, args.site, args.yeses)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    verdict = checker.default__.Check(request, claim)
    if verdict.is_Accepted:
        return answer("accepted")
    if verdict.is_QuoteRejected:
        found = told["quotes"][verdict.quote]
        name, message = quotes.refusal(verdict.verdict, found, args.as_of)
        return answer("rejected", property="SEO-KEY-009", message=f"The quote {found['id']} breaks {name}. {message}")
    rule = type(verdict.rule).__name__[len("Rule_"):]
    name, message = explain(rule, verdict.at, request, claim, told, record, args.as_of)
    shared = yeses.sharing(others, request.quotes[verdict.at].approval) if rule == "LookupWithinYes" else []
    return answer("rejected", property=name, message=message + (f" The same yes paid in {yeses.places(shared)}." if shared else ""))


if __name__ == "__main__":
    sys.exit(main())
