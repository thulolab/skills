import argparse
import hashlib
import re
import sys
import unicodedata
from pathlib import Path
from urllib.parse import unquote

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/page-groups")]

from reading import MAX_ROWS, SPACES, UNREADABLE, Malformed, answer, items, listed, need, ordinal, read_any, read_json, sealed, with_keys
import GroupChecker as checker
import GroupState as state

LIMIT = 10
ARTICLES = "articles"
MIGRATION = "migrate"
BUILD = ("day", "languages", "published", "pages", "twins", "earlier")
EDGES = re.compile(f"^(?:{SPACES.pattern})|(?:{SPACES.pattern})\\Z")
RULES = {
    "GroupsSound": ("GRP-10", "group", "It has no name or folder, or shares a folder with another group"),
    "GroupsOpened": ("GRP-13", "group", "Nobody is named for it, it has a frozen size nobody may type, or its name, day or size differs from the earlier commit"),
    "LedgerSound": ("GRP-09", "line", "It does not fit the other lines or its group, or its day has not come"),
    "InventoryKept": ("GRP-09", "published", "It was published and the record of released pages lost it"),
    "FrozenSound": ("GRP-12", "group", "Its frozen size is above the pages recorded when it was opened"),
    "ApprovalsSound": ("GRP-06", "approval", "It lacks a name, a larger size, or evidence that is unchanged and starts after the pages were recorded"),
    "PagesGrouped": ("GRP-04", "page", "It belongs to no group"),
    "OneLivePage": ("GRP-04", "page", "It is listed twice, or takes the place of a page that is still live"),
    "TwinsTogether": ("GRP-04", "twin", "The translation is in another group"),
    "FoldersApproved": ("GRP-07", "page", "It is outside the folders that the approval names"),
    "WithinAuthorized": ("GRP-03", "group", "It has more pages ever released than it may have"),
    "Recorded": ("GRP-11", "page", "It is live and not recorded"),
}


def rows(value, what, kind=str):
    need(isinstance(value, list) and len(value) <= MAX_ROWS and all(isinstance(one, kind) for one in value), f"{what} must be a list of at most {MAX_ROWS}")
    return value


def whole(value, what):
    need(type(value) is int and abs(value) < 2**53, f"{what} must be a whole number")
    return value


def words(value, what):
    need(isinstance(value, str), f"{what} must be text")
    return EDGES.sub("", value)


def page_key(path):
    bare = text = path.split("#")[0].split("?")[0]
    if not re.search("%(?![0-9A-Fa-f]{2})", bare):
        try:
            text = unquote(bare, errors="strict")
        except UnicodeDecodeError:
            text = bare
    named = re.sub(r"(^|/)index\.html\Z|\.html\Z", lambda found: found[1] or "", unicodedata.normalize("NFC", text))
    return re.sub("/{2,}", "/", f"/{named}/")


def folders(value, what):
    need(isinstance(value, list) and value and all(isinstance(one, str) and one.startswith("/") and one.endswith("/") for one in value), f"{what} must list folders such as /guides/")
    return [page_key(one) for one in value]


def scope(path, languages):
    lang = next((one for one in languages if path.startswith(f"/{one}/")), None)
    key = path[len(lang) + 1:] if lang else path
    return state.Scope_Scope(sealed(path), sealed(key), key != "/")


def groups_of(found, languages):
    need(isinstance(found, dict), "groups must be a table")
    made = []
    for name, one in found.items():
        need(re.fullmatch("[a-z0-9][a-z0-9-]*", name) and name != ARTICLES and isinstance(one, dict), f"the group name {name!r} must be lower-case words with hyphens, and not {ARTICLES}")
        opener = words(one.get("openedBy", ""), f"{name} openedBy")
        opener = MIGRATION if opener.lower() == MIGRATION else opener
        scopes = listed([scope(path, languages) for path in folders(one.get("scope"), f"{name} scope")])
        made.append(state.Group_Group(sealed(name), scopes, whole(one.get("frozen"), f"{name} frozen"), sealed(opener), ordinal(one.get("openedAt")) if opener else 0))
    return listed(made)


def captured(site, evidence, what):
    source = words(evidence.get("source"), f"{what} source")
    path = (site / source).resolve()
    held = source and path.is_relative_to(site.resolve()) and path.is_file() and path.read_bytes()
    return bool(held) and hashlib.sha256(held).hexdigest() == words(evidence.get("sha256"), f"{what} sha256")


def approval(site, one, what):
    evidence = one.get("evidence")
    need(isinstance(evidence, dict), f"{what} needs its evidence")
    return state.Approval_Approval(
        sealed(words(one.get("group"), f"{what} group")), listed([sealed(path) for path in folders(one.get("scope"), f"{what} scope")]),
        whole(one.get("approvedSize"), f"{what} approvedSize"), whole(one.get("previousSize"), f"{what} previousSize"), ordinal(one.get("approvedAt")), words(one.get("approvedBy"), f"{what} approvedBy") != "",
        state.Evidence_Evidence(whole(evidence.get("indexed"), f"{what} indexed"), whole(evidence.get("withImpressions"), f"{what} withImpressions"), ordinal(evidence.get("from")), ordinal(evidence.get("to")), captured(site, evidence, what)),
        whole(one.get("policyVersion"), f"{what} policyVersion"),
    )


def ledger(text):
    entries, articles = [], []
    for at, row in enumerate(text.split("\n"), 1):
        if not row:
            continue
        group, url, day, *more = [*row.split("\t"), "", ""] if row.count("\t") < 2 else row.split("\t")
        identity = more[0] if more else url
        need(group and url and len(more) < 2 and page_key(url) == url and page_key(identity) == identity, f"released-pages.txt line {at} is not a group, an address and the day it was recorded")
        recorded = ordinal(day)
        articles.append(url) if group == ARTICLES else entries.append((group, identity, url, recorded))
    need(len(entries) + len(articles) <= MAX_ROWS, f"released-pages.txt holds more than {MAX_ROWS} lines")
    return entries, articles


def request(found, today):
    pages = [with_keys(one, ("url", "sources"), "each page") for one in items(rows(found["pages"], "pages", dict), "pages")]
    twins = [rows(pair, "a pair of translations") for pair in rows(found["twins"], "twins", list)]
    need(all(isinstance(page["url"], str) for page in pages) and all(len(pair) == 2 for pair in twins), "each page needs its address, and each translation its page")
    earlier = state.Option_None() if found["earlier"] is None else state.Option_Some(groups_of(found["earlier"], found["languages"]))
    return state.Request_Request(
        today, listed([sealed(url) for url in rows(found["published"], "published")]),
        listed([state.Page_Page(sealed(page["url"]), listed([sealed(url) for url in rows(page["sources"], "sources")])) for page in pages]),
        listed([state.Twin_Twin(sealed(one), sealed(other)) for one, other in twins]), False, earlier,
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--as-of", required=True)
    args = parser.parse_args()
    seo = args.bundle.parent
    try:
        found, file = read_json(args.bundle / "group-pages.json", BUILD), read_any(seo / "page-groups.json")
        need(found["day"] == args.as_of, f"group-pages.json was read on {found['day']}, and the certificate says {args.as_of}")
        need(isinstance(file, dict) and file.get("policyVersion") == 1, "page-groups.json is not in a form this checker reads. Run page-groups.ts migrate")
        rows(found["languages"], "languages")
        entries, articles = ledger((seo / "released-pages.txt").read_bytes().decode("utf-8"))
        approvals = [approval(seo.parent, one, f"approval {at}") for at, one in enumerate(items(file.get("approvals"), "approvals"), 1)]
        held = state.State_State(groups_of(file.get("groups"), found["languages"]), listed([state.Entry_Entry(sealed(group), sealed(identity), sealed(url), day) for group, identity, url, day in entries]), listed([sealed(url) for url in articles]), listed(approvals))
        verdict = checker.default__.Decide(LIMIT, state.Record_Present(held), request(found, ordinal(args.as_of)))
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    if verdict.is_Accepted:
        return answer("accepted")
    name, where, why = RULES[type(verdict.rule).__name__[len("Rule_"):]]
    place = {"group": lambda at: f"the group {list(file['groups'])[at]}", "line": lambda at: f"the line of {entries[at][2]}", "published": lambda at: found["published"][at], "approval": lambda at: f"approval {at + 1} for {file['approvals'][at]['group']}", "page": lambda at: found["pages"][at]["url"], "twin": lambda at: " and ".join(found["twins"][at])}[where](verdict.at)
    return answer("rejected", property=name, message=f"{why}: {place}.")


if __name__ == "__main__":
    sys.exit(main())
