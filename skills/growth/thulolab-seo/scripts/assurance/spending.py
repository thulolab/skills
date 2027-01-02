import argparse
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/budget")]
sys.setrecursionlimit(20000)

from reading import UNREADABLE, Malformed, answer, listed, load_json, moment, near, need, with_keys
import BudgetChecker as checker
import BudgetPolicy as policy

WINDOW = 28
DAY = 86400000
PROPERTY = {
    "ChargedRule": ("SEO-BUD-11", "The amount called charged is not what the ledgers hold."),
    "HeldRule": ("SEO-BUD-11", "The amount called held is not what the ledgers hold."),
    "CommittedRule": ("SEO-BUD-11", "The amount called committed is not what the ledgers hold."),
    "LiveRule": ("SEO-BUD-13", "The number of prompts used is not what the ledgers hold."),
    "HaltRule": ("SEO-BUD-06", "An ask cost more than it was allowed to, and the statement does not say so."),
    "AskRule": ("SEO-BUD-12", "An ask with an unknown or a higher bill is not listed as open, or a settled one is."),
    "ClearRule": ("SEO-BUD-12", "The statement says nothing is wrong while an ask is open, paid asks are stopped or the cap is passed."),
}


def amount(value):
    need(type(value) is int and value >= 0, f"{value!r} is not an amount in millionths of a dollar")
    return value


def attempt(entry, now):
    at = entry["finishedAt"] or entry["startedAt"]
    return policy.Attempt_Attempt(entry["charge"] is not None, amount(entry["charge"] or 0), amount(entry["hold"]), (now - moment(at)) // DAY, bool(entry.get("free")), entry["finishedAt"] is None, bool(entry.get("confirmed")))


def main():
    parser = argparse.ArgumentParser()
    for name in ("ledgers", "statement"):
        parser.add_argument(name)
    for name in ("--as-of", "--site", "--name"):
        parser.add_argument(name, required=True)
    args = parser.parse_args()
    try:
        ledgers = load_json(Path(args.ledgers).read_bytes())
        told = with_keys(load_json(Path(args.statement).read_bytes()), ("site", "clock", "cap", "charged", "held", "committed", "live", "halted", "open", "clear"), "the statement")
        need(told["site"] == args.site and told["clock"] == args.name, "the statement belongs to another site or moment")
        need(near(told["clock"], args.as_of), "the as-of date is not the day of the statement")
        now = moment(told["clock"])
        keys, calls = {}, []
        for audit, ledger in ledgers.items():
            need(ledger["version"] == 2, f"the ledger {audit} has another version")
            for key, call in ledger["calls"].items():
                keys[f"{audit}/{key}"] = len(calls)
                calls.append(policy.Call_Call(bool(call["settled"]), amount(call["reserved"]), listed(attempt(entry, now) for entry in call["attempts"])))
        need(all(ask in keys for ask in told["open"]), "the statement lists an ask that no ledger holds")
        need(type(told["halted"]) is bool and type(told["clear"]) is bool, "halted and clear must be true or false")
        statement = checker.Statement_Statement(*(amount(told[key]) for key in ("charged", "held", "committed", "cap", "live")), told["halted"], listed(keys[ask] for ask in told["open"]), told["clear"])
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    except (KeyError, TypeError, AttributeError, IndexError, ValueError) as error:
        return answer("malformed", message=f"the ledgers or the statement have not the expected shape: {type(error).__name__} {error}")
    verdict = checker.default__.Check(checker.Ledger_Ledger(listed(calls), told["cap"], WINDOW), statement)
    if verdict.is_Accepted:
        return answer("accepted")
    prop, message = PROPERTY[type(verdict.rule).__name__[len("Rule_"):]]
    return answer("rejected", property=prop, message=message)


if __name__ == "__main__":
    sys.exit(main())
