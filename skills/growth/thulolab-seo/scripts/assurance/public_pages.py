import argparse
import hashlib
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/public-pages")]

from reading import MAX_ROWS, UNREADABLE, Malformed, answer, listed, need, ordinal, read_json, with_keys
import _dafny
import PublicChecker as checker
import PublicSite as site

POLICY = ("origin", "home", "day", "hidden", "services", "published", "retired", "articles", "feeds", "required")
RELEASE = ("build", "unread", "pages", "sitemap", "feeds", "llms")
PAGE = ("url", "file", "hidden", "language", "canonicals", "alternates", "links", "via", "depth", "blocked", "data")
EVERYONE = "x-default"
DAY = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")

RULES = {
    "BuildNamed": ("SEO-PUB-011", "The record names no commit, or its files are not the files its digest was made from."),
    "AllRead": ("SEO-PUB-011", "A list of the site could not be read"),
    "PagesOnce": ("SEO-PUB-011", "A page is listed twice, out of order, or comes from no built file"),
    "HiddenListed": ("SEO-PUB-001", "The page and the list of hidden pages disagree, or the list gives no reason"),
    "NoneWaiting": ("SEO-PUB-002", "An article that waits for its date is built"),
    "ReleasedBuilt": ("SEO-PUB-002", "A released article is not built"),
    "MovesOneStep": ("SEO-PUB-006", "A retired address does not lead in one step to an open page"),
    "PublishedKept": ("SEO-PUB-006", "A published address is gone, or its article waits again, without a replacement or a reason"),
    "CanonicalsSound": ("SEO-PUB-004", "The canonical link does not name the page itself, or names a page that does not exist"),
    "AlternatesSound": ("SEO-PUB-005", "A language link is listed twice, leaves the page itself out, or leads to a page that is missing, hidden or in another language"),
    "Reciprocal": ("SEO-PUB-005", "A translation does not link back with the same list"),
    "OneContent": ("SEO-PUB-005", "The language links are not the translations the article declares"),
    "Crawlable": ("SEO-PUB-010", "A public page is blocked for a crawler"),
    "SitemapSound": ("SEO-PUB-003", "The sitemap repeats an address, lists a page that is not open, or has no real date for it"),
    "SitemapWhole": ("SEO-PUB-003", "A public page is missing from the sitemap"),
    "FeedsSound": ("SEO-PUB-007", "A feed repeats an address or lists a page that is not open"),
    "FeedsWhole": ("SEO-PUB-007", "A feed does not hold exactly the released articles of its language"),
    "LlmsSound": ("SEO-PUB-001", "llms.txt names an address that is not open"),
    "LinksLead": ("SEO-PUB-009", "A page links to an address the site does not answer"),
    "DataWhole": ("SEO-PUB-008", "Structured data cannot be read or lacks a field"),
    "DataTrue": ("SEO-PUB-008", "Structured data says something the page does not show"),
    "Reachable": ("SEO-PUB-009", "No path of links leads from the home page to it through public pages"),
}


def rows(value, what):
    need(isinstance(value, list) and len(value) <= MAX_ROWS, f"{what} must be a list of at most {MAX_ROWS}")
    return value


def record(value, keys, what):
    return with_keys(value, keys, what)


def texts(value, what):
    for one in rows(value, what):
        need(isinstance(one, str), f"{what} must hold text")
    return value


def text(value, what):
    need(isinstance(value, str), f"{what} must be text")
    return value


def flag(value, what):
    need(isinstance(value, bool), f"{what} must be true or false")
    return value


def whole(value, what):
    need(type(value) is int and 0 <= value < 10**9, f"{what} must be a whole number")
    return value


def table(value, what):
    need(isinstance(value, dict), f"{what} must be a table")
    return value


def spoken(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, (list, dict)):
        for one in value.items() if isinstance(value, dict) else value:
            yield from spoken(list(one) if isinstance(one, tuple) else one)


def ranked(values):
    return {value: place for place, value in enumerate(sorted(set(values), key=lambda value: value.encode("utf-16-be", "surrogatepass")))}


def day_of(value):
    try:
        return site.Day_Dated(ordinal(value)) if DAY.fullmatch(text(value, "a sitemap date")) else site.Day_Undated()
    except Malformed:
        return site.Day_Undated()


def file_rows(build):
    files = [record(row, ("path", "sha256"), "each file") for row in rows(build["files"], "files")]
    for row in files:
        text(row["path"], "a file path")
        need(isinstance(row["sha256"], str) and re.fullmatch(r"[0-9a-f]{64}", row["sha256"]), "a file digest must be SHA-256")
    return files


def read_world(rules, built):
    record(rules, POLICY, "policy.json")
    record(built, RELEASE, "release.json")
    build = record(built["build"], ("commit", "dirty", "output", "prefix", "files"), "build")
    files, prefix = file_rows(build), text(build["prefix"], "prefix")
    flag(build["dirty"], "dirty")
    need(build["commit"] is None or re.fullmatch(r"[0-9a-f]{40,64}", text(build["commit"], "commit")), "commit must be a full commit")
    need(build["output"] is None or isinstance(build["output"], str), "output must be text")
    counted = hashlib.sha256("".join(f"{row['path']}\0{row['sha256']}\n" for row in files).encode()).hexdigest()
    addresses = ["/" + row["path"][len(prefix):] for row in files if row["path"].startswith(prefix) and not row["path"].endswith(".html")]
    number = ranked([*spoken(rules), *spoken(built), *addresses, counted, EVERYONE, ""])
    pages = {page["url"]: place for place, page in enumerate(record(row, PAGE, "each page") for row in rows(built["pages"], "pages")) if text(page["url"], "url") is not None}
    feeds = {feed["path"]: place for place, feed in enumerate(record(row, ("path", "entries"), "each feed") for row in rows(built["feeds"], "feeds")) if text(feed["path"], "path") is not None}

    def numbers(values, what):
        return listed([number[value] for value in texts(values, what)])

    def numbered(values, what):
        return _dafny.Set([number[value] for value in texts(values, what)])

    def move(row):
        record(row, ("from", "to"), "each retired address")
        end = site.End_Closed() if row["to"] is None else site.End_Moved(number[text(row["to"], "to")])
        return site.Move_Move(number[text(row["from"], "from")], end)

    def article(row):
        record(row, ("url", "lang", "released", "recorded", "translations"), "each article")
        day = site.Day_Undated() if row["recorded"] is None else site.Day_Dated(ordinal(text(row["recorded"], "recorded")))
        said = site.Said_Nothing() if row["translations"] is None else site.Said_These(numbered(row["translations"], "translations"))
        return site.Article_Article(number[text(row["url"], "url")], number[text(row["lang"], "lang")], flag(row["released"], "released"), day, said, pages.get(row["url"], -1))

    def plan(row):
        record(row, ("path", "lang"), "each feed")
        return site.Plan_Plan(number[text(row["path"], "path")], number[text(row["lang"], "lang")], feeds.get(row["path"], -1))

    def alternate(row):
        record(row, ("language", "url"), "each language link")
        return site.Alternate_Alternate(number[text(row["language"], "language")], number[text(row["url"], "url")], pages.get(row["url"], -1))

    def node(row):
        record(row, ("type", "fields"), "each structured-data node")
        return site.Node_Node(number[text(row["type"], "type")], numbered(row["fields"], "fields"))

    def claim(row):
        record(row, ("field", "says", "shows"), "each claim")
        text(row["field"], "field")
        return site.Claim_Claim(number[text(row["says"], "says")], numbered(row["shows"], "shows"))

    def page(row):
        data = record(row["data"], ("unread", "nodes", "claims", "refs"), "data")
        need((row["via"] is None) or isinstance(row["via"], str), "via must be an address")
        return site.Page_Page(
            number[row["url"]], number[text(row["file"], "file")], flag(row["hidden"], "hidden"), number[text(row["language"], "language")],
            numbers(row["canonicals"], "canonicals"), listed([alternate(one) for one in rows(row["alternates"], "alternates")]),
            numbered(row["links"], "links"), pages.get(row["via"], -1), -1 if row["depth"] is None else whole(row["depth"], "depth"),
            len(texts(row["blocked"], "blocked")), whole(data["unread"], "unread"),
            listed([node(one) for one in rows(data["nodes"], "nodes")]), listed([claim(one) for one in rows(data["claims"], "claims")]), numbered(data["refs"], "refs"),
        )

    def entry(row):
        record(row, ("url", "date"), "each sitemap entry")
        return site.Entry_Entry(number[text(row["url"], "url")], day_of(row["date"]))

    reasons = table(rules["hidden"], "hidden")
    wanted = site.Policy_Policy(
        number[text(rules["home"], "home")], number[EVERYONE], ordinal(rules["day"]),
        _dafny.Set([number[url] for url, reason in reasons.items() if text(reason, "a reason").strip()]),
        numbers(rules["published"], "published"), listed([move(row) for row in rows(rules["retired"], "retired")]),
        listed([article(row) for row in rows(rules["articles"], "articles")]), listed([plan(row) for row in rows(rules["feeds"], "feeds")]),
        _dafny.Map({number[name]: numbered(fields, "required fields") for name, fields in table(rules["required"], "required").items()}),
    )
    made = site.Release_Release(
        build["commit"] is not None, number[build["output"] or ""], number[counted], len(texts(built["unread"], "unread")),
        _dafny.Set([number[row["path"]] for row in files]), _dafny.Set([number[value] for value in [*addresses, *texts(rules["services"], "services")]]),
        listed([page(row) for row in built["pages"]]), listed([entry(row) for row in rows(built["sitemap"], "sitemap")]),
        listed([site.Feed_Feed(number[feed["path"]], numbers(feed["entries"], "entries")) for feed in built["feeds"]]), numbers(built["llms"], "llms"),
    )
    return wanted, made


def item(rule, at, rules, built):
    place = {"ReleasedBuilt": rules["articles"], "OneContent": rules["articles"], "MovesOneStep": rules["retired"], "PublishedKept": rules["published"], "SitemapSound": built["sitemap"], "FeedsSound": built["feeds"], "FeedsWhole": rules["feeds"], "LlmsSound": built["llms"]}.get(rule, built["pages"])
    one = place[at]
    return one if isinstance(one, str) else next(one[key] for key in ("url", "from", "path") if key in one)


def decide(rules, built):
    verdict = checker.default__.Check(*read_world(rules, built))
    return None if verdict.is_Accepted else (type(verdict.rule).__name__[len("Rule_"):], verdict.at)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("policy", type=Path)
    parser.add_argument("release", type=Path)
    parser.add_argument("--as-of", required=True)
    parser.add_argument("--site", required=True)
    args = parser.parse_args()
    try:
        rules, built = read_json(args.policy, POLICY), read_json(args.release, RELEASE)
        need(rules["day"] == args.as_of, "the record was made for another day than the certificate")
        need(urlsplit(text(rules["origin"], "origin")).hostname == args.site, "the record is of another site than the certificate")
        refused = decide(rules, built)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    if refused is None:
        return answer("accepted")
    rule, at = refused
    name, message = RULES[rule]
    where = "" if rule == "BuildNamed" else f": {built['unread'][0]}." if rule == "AllRead" else f": {item(rule, at, rules, built)}."
    return answer("rejected", property=name, message=message + where)


if __name__ == "__main__":
    sys.exit(main())
