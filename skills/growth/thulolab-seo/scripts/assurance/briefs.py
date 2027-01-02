import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path
from urllib.parse import unquote, urlsplit

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/briefs")]

from reading import UNREADABLE, Malformed, answer, listed, need, ordinal, person, read_json, sealed, with_keys
from phrases import market, normalise, words
import BriefChecker as checker
import BriefPolicy as policy

KEYS = ("page", "url", "reader", "takeaway", "search", "capabilities", "next", "measure", "live", "review", "writer", "judge", "compares", "listed")
RIVAL = ("name", "source", "seen", "better")
PROPERTY = {"FieldsFilled": "SEO-BRF-001", "CapabilitiesShown": "SEO-BRF-002", "NewPageDecided": "SEO-BRF-003", "JudgedByAnother": "SEO-BRF-004", "ReviewDue": "SEO-BRF-005", "ComparisonFair": "SEO-BRF-007", "OnTheSite": "SEO-BRF-008"}
MESSAGE = {
    "FieldsFilled": "Fill the address, the reader, what they take away, the search, the next step and the measure.",
    "CapabilitiesShown": "Name at least one thing the product does. Each needs its evidence, read on or before the judgement, and must be out when the page goes live.",
    "NewPageDecided": "The address is not on the list that `listed` names, or there is none, so the page counts as new and not as existing. No certified decision in keywords/ makes a product page or tool at this address for this search and market.",
    "OnTheSite": "The address of the page does not lie on the site of the certificate. Write it in full, such as https://example.com/pricing/.",
    "JudgedByAnother": "Somebody other than the writer must find the promise useful to the reader, on or before the as-of date.",
    "ReviewDue": "The page goes live on or after the judgement, and its review comes after 28 whole days.",
    "ComparisonFair": "A comparison says which entry is ours and how all were tested. Each rival needs its own page, read on or before the judgement, and what it does better. First place for us needs evidence a reader can check.",
}


def capability(found):
    with_keys(found, ("claim", "evidence", "seen", "released"), "each capability")
    return policy.Capability_Capability(*(sealed(words(found[key], f"capability {key}")) for key in ("claim", "evidence")), *(ordinal(found[key]) for key in ("seen", "released")))


def web_page(url):
    try:
        parts = urlsplit(words(url, "rival source"))
    except ValueError:
        parts = None
    need(parts and parts.scheme in ("http", "https") and parts.hostname, f"rival source {url!r} is not a web address")
    return url


def rival(found):
    with_keys(found, RIVAL, "each rival")
    return policy.Rival_Rival(sealed(words(found["name"], "rival name")), sealed(web_page(found["source"]) if found["source"] else ""), sealed(words(found["better"], "rival better")), ordinal(found["seen"]))


def comparison(found):
    if found is None:
        return policy.Comparison_NoComparison()
    with_keys(found, ("disclosure", "method", "rivals", "first", "evidence"), "compares")
    need(isinstance(found["rivals"], list) and type(found["first"]) is bool, "rivals must be a list, and first is true or false")
    return policy.Comparison_Compares(*(sealed(words(found[key], f"compares {key}")) for key in ("disclosure", "method")), listed(map(rival, found["rivals"])), found["first"], sealed(words(found["evidence"], "compares evidence")))


def decided(path):
    if not path.exists():
        return []
    record = json.loads(path.read_bytes().decode("utf-8"))
    return [policy.Decided_Decided(
        sealed(group["page"]), group["decision"] in ("create-product-page", "create-tool"),
        listed([sealed(line["phrase"]) for line in record["phrases"] if line["group"] == group["id"]]), sealed(group["country"]), sealed(group["language"]), ordinal(record["judge"]["on"]),
    ) for group in record["groups"]]


def bare(host):
    return re.sub(r"^www\.", "", (host or "").lower())


def address(text, site=""):
    try:
        parts = urlsplit(text)
        host = bare(parts.hostname) if parts.scheme in ("http", "https") else site if text.startswith("/") and not parts.netloc else ""
    except ValueError:
        return policy.Address_Address(sealed(""), sealed(""))
    path = re.sub(r"(^|/)index\.html$|\.html$", r"\1", unicodedata.normalize("NFC", unquote(parts.path)))
    return policy.Address_Address(sealed(host), sealed(re.sub(r"/{2,}", "/", f"/{path}/")))


def shown(path, site):
    if path.name == "release.json":
        return [address(one["url"], site) for one in json.loads(path.read_bytes().decode("utf-8"))["pages"]]
    lines = [line for line in path.read_text("utf-8").split("\n") if line]
    return [address(line.split("\t")[1] if path.name == "released-pages.txt" else line, site) for line in lines]


def read_brief(found):
    need(found["page"] in ("new", "existing"), "page is new or existing")
    need(found["listed"] is None or found["page"] == "existing", "listed is for an existing page, and null for a new one")
    search = with_keys(found["search"], ("query", "country", "language"), "the search")
    judge = with_keys(found["judge"], ("by", "on", "useful"), "the judge")
    need(isinstance(found["capabilities"], list) and type(judge["useful"]) is bool, "capabilities must be a list, and useful is true or false")
    market(search["country"], search["language"], "the search")
    return policy.Brief_Brief(
        found["page"] == "new", sealed(words(found["url"], "url")), address(found["url"]), *(sealed(words(found[key], key)) for key in ("reader", "takeaway")), sealed(normalise(words(search["query"], "query"))), sealed(search["country"]), sealed(search["language"]),
        listed(map(capability, found["capabilities"])), *(sealed(words(found[key], key)) for key in ("next", "measure")), ordinal(found["live"]), ordinal(found["review"]),
        sealed(person(words(found["writer"], "writer"))), sealed(person(words(judge["by"], "the judge"))), ordinal(judge["on"]), judge["useful"], comparison(found["compares"]),
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--as-of", required=True)
    parser.add_argument("--site", required=True)
    args = parser.parse_args()
    try:
        found, site = read_json(args.bundle / "brief.json", KEYS), bare(args.site)
        brief, pages = read_brief(found), shown(args.bundle / found["listed"], site) if found["listed"] else []
        verdict = checker.default__.Check(policy.Request_Request(ordinal(args.as_of), sealed(site), listed(pages), listed(decided(args.bundle / "keywords/decisions.json"))), brief)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    if verdict.is_Accepted:
        return answer("accepted")
    rule = type(verdict.rule).__name__[len("Rule_"):]
    return answer("rejected", property=PROPERTY[rule], message=MESSAGE[rule])


if __name__ == "__main__":
    sys.exit(main())
