import argparse
import re
import sys
from functools import lru_cache
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/baseline")]

from reading import UNREADABLE, Malformed, answer, filled, listed, need, ordinal, read_any, read_json, sealed, with_keys
import _dafny
import BaselineChange as change_of
import BaselineChecker as checker
import BaselinePolicy as policy

FILES = {"seo/baseline.json": "by-fault", "seo/content-baseline.json": "by-page"}
HASHED = re.compile(r"(/_astro/[^\"\s]*?)\.[\w-]{8}(?:_[\w-]+)?(\.\w+)", re.ASCII)
PROPERTY = {"AdoptionKept": "BAS-08", "RulesClosed": "BAS-08", "OpenKept": "BAS-09", "FaultsNamed": "BAS-02", "NothingGained": "BAS-03"}
name = lru_cache(maxsize=None)(sealed)


@lru_cache(maxsize=None)
def fault(words, kind=""):
    return policy.Text_Text(name(kind), name(words))


def table(values):
    return _dafny.Map({name(key): value for key, value in values.items()})


def places(values, make):
    return _dafny.Map({policy.Place_Place(name(rule), name(page)): make(value) for rule, pages in values.items() for page, value in pages.items()})


def opened(rule, kind, page):
    return policy.Open_AnyPage(name(rule), name(kind)) if page is None else policy.Open_OnePage(name(rule), name(kind), name(page))


def debt(adopted, known, left, worded):
    allowed = lambda value: policy.Allowed_Count(value) if type(value) is int else policy.Allowed_Named(_dafny.MultiSet([worded(text) for text in value]))
    return policy.Debt_Debt(table(adopted), places(known, allowed), _dafny.Set([opened(*one) for one in left]))


def run(r, worded):
    return policy.Run_Run(r["complete"], r["crashed"], places(r["found"], lambda texts: listed([worded(text) for text in texts])), _dafny.Set([name(page) for page in r["held"]]))


def texts(value, what):
    need(isinstance(value, list) and all(isinstance(one, str) for one in value), f"{what} must be a list of texts")
    return value


def versions_in(value, what):
    need(isinstance(value, dict) and all(type(one) is int and one > 0 for one in value.values()), f"{what} must give each rule a version")
    return value


def page_of(where):
    return HASHED.sub(r"\1.HASH\2", where)


def adoptions(book, where):
    made = book.pop("_adopted", [])
    need(isinstance(made, list), f"{where} has an _adopted that is not a list")
    for one in made:
        with_keys(one, ("by", "on", "rules"), f"each adoption in {where}")
        filled(one["by"], "by")
        ordinal(one["on"])
        versions_in(one["rules"], "an adoption")
    return made


def read_book(path, where):
    book = read_any(path)
    need(isinstance(book, dict), f"{where} is not a table of rules")
    made, adopted, known, left = adoptions(book, where), {}, {}, []
    for one in made:
        for rule, version in one["rules"].items():
            adopted[rule] = max(version, adopted.get(rule, 0))
    for rule, entries in book.items():
        need(isinstance(entries, dict), f"{where} has no table under {rule}")
        for key, value in entries.items():
            pages = known.setdefault(rule, {})
            if type(value) is int and value >= 0:
                pages[page_of(key)] = pages.get(page_of(key), 0) + value
            elif FILES[where] == "by-page":
                pages.setdefault(page_of(key), []).extend(texts(value, rule))
            elif made:
                for page in texts(value, rule):
                    pages.setdefault(page_of(page), []).append(key)
            else:
                left += [(rule, key, None)] if value == "*" else [(rule, key, page_of(page)) for page in texts(value, rule)]
        known[rule] = {page: value for page, value in known[rule].items() if value}
    return made, adopted, known, left


def found_by(r):
    with_keys(r, ("complete", "crashed", "found", "held"), "the run")
    need(type(r["complete"]) is bool and type(r["crashed"]) is bool and isinstance(r["found"], dict), "the run does not say how it ended")
    texts(r["held"], "held")
    for rule, pages in r["found"].items():
        need(isinstance(pages, dict), f"the run has no pages under {rule}")
        for page in pages.values():
            texts(page, rule)
    return r


def signed(change, before, after):
    new = after[len(before):]
    need(after[:len(before)] == before, "an adoption that was already recorded has changed")
    if change["action"] == "prune":
        need(not new, "a prune adopts nothing")
    else:
        need(len(new) == 1 and (new[0]["by"], new[0]["on"]) == (change["by"], change["on"]), "the file must gain one adoption, by the name and on the day of the change")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--as-of", required=True)
    args = parser.parse_args()
    try:
        change = read_json(args.bundle / "baseline-change.json", ("file", "action", "by", "on", "versions", "kinds", "run"))
        need(change["file"] in FILES and change["action"] in ("adopt", "prune"), "baseline-change.json names no baseline or no action")
        where, kinds = change["file"], change["kinds"]
        need(isinstance(kinds, dict) and all(isinstance(kind, str) for kind in kinds.values()), "kinds must give each fault its kind")
        earlier, *held = read_book(args.bundle / "before.json", where)
        later, *now = read_book(args.bundle / "../.." / Path(where).name, where)
        signed(change, earlier, later)
        ran = found_by(change["run"])
        need(not held[2] or all(text in kinds for pages in ran["found"].values() for page in pages.values() for text in page), "an older file needs the kind of each fault")
        worded = lambda words: fault(words, kinds.get(words, ""))
        act = change_of.Act_Adopting() if change["action"] == "adopt" else change_of.Act_Pruning()
        made = change_of.Change_Change(act, ordinal(change["on"]), table(versions_in(change["versions"], "versions")), run(ran, worded))
        before, after, as_of = debt(*held, worded), debt(*now, worded), ordinal(args.as_of)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    outcome = checker.default__.Certify(made, before, after, as_of)
    if outcome.is_Certified:
        return answer("accepted")
    if outcome.is_Ahead:
        return answer("rejected", property="BAS-11", message=f"The change is dated {change['on']}, which is after {args.as_of}.")
    if outcome.is_NotFromRun:
        return answer("rejected", property="BAS-11", message=f"{where} is not what this run and the file before it give. An entry was typed in, taken out by hand, or the run was partial or crashed.")
    rule = type(outcome.rule).__name__[len("Rule_"):]
    return answer("rejected", property=PROPERTY[rule], message=f"{where} allows more than the file before it ({rule}).")


if __name__ == "__main__":
    sys.exit(main())
