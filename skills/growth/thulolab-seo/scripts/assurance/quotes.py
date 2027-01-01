import argparse
import sys
from datetime import date
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/quotes")]

from reading import UNREADABLE, Malformed, answer, listed, need, ordinal, person, read_json, sealed, with_keys
from phrases import market, words
import QuoteChecker as checker
import QuotePolicy as policy
import yeses

SCOPE = ("provider", "lookup", "targets", "country", "language", "calls", "rows")
KEYS = (*SCOPE, "price", "total", "approval")
PROPERTY = {
    "ScopeNamed": "SEO-QTE-005",
    "LimitsSet": "SEO-QTE-005",
    "PriceSound": "SEO-QTE-005",
    "TotalAdds": "SEO-QTE-001",
    "Approved": "SEO-QTE-002",
    "TotalCovered": "SEO-QTE-001",
    "ScopeCovered": "SEO-QTE-003",
    "ApprovalCurrent": "SEO-QTE-004",
    "YesUnspent": "SEO-QTE-007",
}


def amount(value, what):
    need(type(value) is int and abs(value) < 10**15, f"{what} must be a whole number. Write money in millionths of a dollar: 0.012 dollars is 12000")
    return value


def scope(found, what):
    need(isinstance(found["targets"], list) and len(found["targets"]) <= 500, f"{what}: targets must be a list")
    market(found["country"], found["language"], what)
    return policy.Scope_Scope(
        *(sealed(words(found[key], f"{what}: {key}")) for key in ("provider", "lookup")),
        listed([sealed(words(target, f"{what}: a target")) for target in found["targets"]]),
        *(sealed(found[key]) for key in ("country", "language")),
        *(amount(found[key], f"{what}: {key}") for key in ("calls", "rows")),
    )


def read_quote(found):
    price = with_keys(found["price"], ("currency", "perCall", "perRow", "readOn"), "the price")
    yes = policy.Approval_NoApproval()
    if found["approval"] is not None:
        given = with_keys(found["approval"], ("by", "on", "currency", "total", "scope"), "the approval")
        yes = policy.Approval_Approval(sealed(person(words(given["by"], "approval by"))), ordinal(given["on"]), sealed(words(given["currency"], "approval currency")), amount(given["total"], "the approved total"), scope(with_keys(given["scope"], SCOPE, "the approved scope"), "the approved scope"))
    cost = policy.Price_Price(sealed(words(price["currency"], "currency")), amount(price["perCall"], "perCall"), amount(price["perRow"], "perRow"), ordinal(price["readOn"]))
    return policy.Quote_Quote(scope(found, "the quote"), cost, amount(found["total"], "the total"), yes)


def dollars(value):
    return f"{value / 1000000:.6f} dollars"


def refusal(verdict, found, as_of, beside=()):
    rule = type(verdict.rule).__name__[len("Rule_"):]
    price, yes = found["price"], found["approval"] or {}
    cost = found["calls"] * (price["perCall"] + found["rows"] * price["perRow"])
    told = yeses.sharing(beside, read_quote(found).approval)
    return PROPERTY[rule], {
        "ScopeNamed": "The quote must name its provider, lookup, targets, country and language.",
        "LimitsSet": "The quote needs a limit of at least one call and one row for each call.",
        "PriceSound": "The price must be in USD, never negative, and more than nothing.",
        "TotalAdds": f"The quote says {dollars(found['total'])}. {found['calls']} calls of up to {found['rows']} rows cost {dollars(cost)}.",
        "Approved": "Nobody has approved this quote. Show the owner the scope and the total, and run nothing until they say yes.",
        "TotalCovered": f"The owner approved {dollars(yes.get('total', 0))} in {yes.get('currency')}. The quote costs {dollars(found['total'])} in {price['currency']}.",
        "ScopeCovered": "The owner approved another provider, lookup, market, target or limit than this quote has. Ask again.",
        "ApprovalCurrent": f"The price was read on {price['readOn']} and approved on {yes.get('on')}. The yes must follow the reading by at most 30 days, may not come after {as_of}, and is good for 30 days. Read the price again and ask again.",
        "YesUnspent": f"This yes was used before: {dollars(sum(bill.amount for _, bill in told))} in {yeses.places(told)}. The owner approved {dollars(yes.get('total', 0))} once and this quote costs {dollars(found['total'])}. Ask the owner again.",
    }[rule]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("quote", type=Path)
    parser.add_argument("--as-of", required=True)
    parser.add_argument("--yeses", type=Path, required=True)
    args = parser.parse_args()
    try:
        found = read_json(args.quote, KEYS)
        as_of = ordinal(args.as_of)
        at, beside = yeses.beside_quote(args.yeses, as_of)
        verdict, day = checker.default__.Judge(read_quote(found), as_of, at, listed([use for _, use in beside]))
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    if verdict.is_Accepted:
        return answer("accepted")
    name, message = refusal(verdict, found, date.fromordinal(day).isoformat(), [(source, use.bill) for source, use in beside])
    return answer("rejected", property=name, message=message)


if __name__ == "__main__":
    sys.exit(main())
