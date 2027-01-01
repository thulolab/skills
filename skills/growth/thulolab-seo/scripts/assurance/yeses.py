import json
from collections import Counter

from reading import UNREADABLE, Malformed, load_json, need, ordinal
import quotes
import QuotePolicy as policy


def same(found):
    return json.dumps(found, sort_keys=True)


def bills(told):
    asked = {one["id"]: {key: value for key, value in one.items() if key != "id"} for one in told["quotes"]}
    return [(asked[one["quote"]], one) for key in ("sources", "results") for one in told[key] if one.get("quote") in asked]


def paid(quote, charged):
    amount = quote["total"] if charged is None else charged
    need(quotes.amount(amount, "a bill") >= 0, "a bill is below zero")
    return policy.Paid_Paid(quotes.read_quote(quote).approval, amount)


def used(told):
    groups = {}
    for key in ("sources", "results"):
        for one in told[key]:
            groups.setdefault(one.get("quote"), []).append(same(one))
    asked = {one["id"]: same({key: value for key, value in one.items() if key != "id"}) for one in told["quotes"]}
    return {(asked[name], tuple(sorted(lines))) for name, lines in groups.items() if name in asked}


def each(path):
    beside = json.loads(path.read_bytes())
    at = policy.Moment_Again() if beside["issuedOn"] is None else policy.Moment_Issue(ordinal(beside["issuedOn"]))
    spent, certified, uses = [], [], set()
    for record in beside["records"]:
        need("link" not in record, f"{record['from']} is a link, so nobody can see whether a record behind it spent this yes. Put the folder or the file itself there.")
        try:
            found = load_json(record["text"].encode("utf-8"))
            if "on" in record:
                certified.append((record["from"], record["on"], found, paid(found, None)))
            elif {"sources", "quotes", "results"} <= set(found):
                spent += [(record["from"], ordinal(one["on"]), quote, one, paid(quote, one["charged"])) for quote, one in bills(found)]
                uses |= used(found)
        except (Malformed, KeyError, TypeError, AttributeError, *UNREADABLE) as error:
            raise Malformed(f"{record['from']} cannot be read, so nobody can see whether it spent this yes: {error}") from None
    return at, spent, certified, Counter(quote for quote, _ in uses)


def once(spent, seen):
    for source, on, quote, one, bill in spent:
        entry = same([quote, one])
        if entry not in seen:
            seen.add(entry)
            yield source, on, bill


def beside_record(path, told):
    _, spent, _, _ = each(path)
    return [(source, bill) for source, _, bill in once(spent, {same([quote, one]) for quote, one in bills(told)})]


def beside_quote(path, as_of):
    at, spent, certified, uses = each(path)
    found = [(source, policy.Use_Use(bill, on)) for source, on, bill in once(spent, set())]
    for source, on, quote, bill in certified:
        held = policy.Use_Use(bill, ordinal(on))
        if policy.default__.Counts(held, as_of, at) and uses[same(quote)]:
            uses[same(quote)] -= 1
        else:
            found.append((source, held))
    return at, [(source, use) for source, use in found if policy.default__.Counts(use, as_of, at)]


def sharing(beside, approval):
    return [(source, bill) for source, bill in beside if policy.default__.SameYes(bill.yes, approval)]


def places(shared):
    return ", ".join(dict.fromkeys(source for source, _ in shared))
