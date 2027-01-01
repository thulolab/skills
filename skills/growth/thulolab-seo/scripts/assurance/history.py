import argparse
import re
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here / "kernel/run-store")]
sys.setrecursionlimit(20000)

from reading import UNREADABLE, Malformed, answer, listed, load_json, moment, need, near
import _dafny
import RunChecker as checker
import RunPolicy as policy

FILE = re.compile(r"(?:([0-9]{9})-)?([0-9]{8}T[0-9]{6}(?:[0-9]{3})?Z-[0-9a-f]{6})\.json\.gz")
JOBS = ("weekly-run", "monthly-refresh")
PROPERTY = {
    "OrderRule": ("SEO-RUN-02", "The runs are not in the order they were stored."),
    "PruneRule": ("SEO-RUN-08", "The runs that were removed are not the ones the retention limit gives."),
    "ContentRule": ("SEO-RUN-11", "A stored run is missing or came in without being recorded."),
    "ReferenceRule": ("SEO-RUN-07", "The history points to a run that is not stored."),
    "LatestRule": ("SEO-RUN-03", "The run called latest is not the last one stored."),
    "MissingRule": ("SEO-RUN-13", "A run that vanished is not named as missing."),
    "PlaceRule": ("SEO-RUN-14", "The highest place is not the one the runs were given, so a place could be given twice."),
    "BytesRule": ("SEO-RUN-16", "A stored run changed after it was recorded."),
    "JobRule": ("SEO-RUN-12", "A job is marked done without a run that ended well at that time."),
}


def second(run):
    return moment(f"{run[:4]}-{run[4:6]}-{run[6:8]}T{run[9:11]}:{run[11:13]}:{run[13:15]}Z") // 1000


def parts(name):
    found = FILE.fullmatch(name)
    return found and (int(found[1] or 0), second(found[2]), found[2])


def changed(history, folder):
    digests = history["store"]["digests"]
    return ", ".join(entry["name"] for entry in folder if parts(entry["name"]) and digests.get(entry["name"]) != entry["digest"])


def board(history, folder):
    store = history["store"]
    before, expected, missing = ([parts(name) for name in store[key]] for key in ("before", "expected", "missing"))
    need(all([*before, *expected, *missing]), "the history lists a file that is no run")
    strange = next((entry["name"] for entry in folder if entry["name"].endswith(".json.gz") and not parts(entry["name"])), None)
    need(strange is None, f"{strange} is not named like a stored run. A newer copy of the skill may have written it: update this one, or move the file out of runs/")
    here_now = sorted(found for found in (parts(entry["name"]) for entry in folder) if found)
    references = [entry["run"] for name in ("gate", "answers") for entry in history[name]]
    needed = [entry["run"] for name in ("gate", "answers") for entry in history[name][-2:]]
    names = sorted({run for _, _, run in [*before, *here_now, *expected]} | {*references, *store["removed"]} | ({store["latest"]} - {None}))
    ids = {run: at for at, run in enumerate(names)}
    runs = {run: policy.Run_Run(ids[run], place, at) for place, at, run in [*here_now, *expected, *before]}
    listing = lambda entries: listed(policy.Run_Run(ids[run], place, at) for place, at, run in entries)
    need(all(run in runs for run in store["removed"]), "a removed run was never listed")
    need(all(run in ids for _, _, run in missing), "a missing run was never expected")
    need(all(parts(name) and isinstance(digest, str) for name, digest in store["digests"].items()), "the history has a digest of a file that is no run")
    codes = {}
    marks = lambda pairs: _dafny.Map({ids[parts(name)[2]]: codes.setdefault(digest, len(codes)) for name, digest in pairs if parts(name) and parts(name)[2] in ids})

    def job(name):
        date, done = history["jobs"].get(name), history["done"].get(name)
        outcome = checker.Option_None() if done is None else checker.Option_Some(checker.Outcome_Outcome(moment(done["at"]) // 1000, second(done["run"]), done["code"]))
        return checker.Job_Job(checker.Option_None() if date is None else checker.Option_Some(moment(date) // 1000), outcome)

    return checker.Store_Store(
        listing(before), listing(here_now), store["keep"] or 0, listed(runs[run] for run in store["removed"]),
        listed(ids[run] for run in references), _dafny.Set(ids[run] for run in needed),
        checker.Option_None() if store["latest"] is None else checker.Option_Some(ids[store["latest"]]),
        listed(job(name) for name in JOBS), moment(store["since"]) // 1000, listing(expected), listing(missing), store["floor"], store["top"],
        marks(store["digests"].items()), marks((entry["name"], entry["digest"]) for entry in folder),
    )


def main():
    parser = argparse.ArgumentParser()
    for name in ("history", "folder"):
        parser.add_argument(name)
    for name in ("--as-of", "--site", "--name"):
        parser.add_argument(name, required=True)
    args = parser.parse_args()
    try:
        history = load_json(Path(args.history).read_bytes())
        folder = load_json(Path(args.folder).read_bytes(), list)
        need(history.get("store"), "the history was written by an older version. Run: certify.mjs migrate --site <folder>")
        need(history["store"]["site"] == args.site and history["store"]["latest"] == args.name, "the history belongs to another site or latest run")
        need(isinstance(history["store"].get("address"), str) and history["store"]["address"], "the history does not say which address its runs are of")
        claim = board(history, folder)
    except (Malformed, *UNREADABLE) as error:
        return answer("malformed", message=str(error))
    except (KeyError, TypeError, AttributeError, IndexError, ValueError) as error:
        return answer("malformed", message=f"the history has not the expected shape: {type(error).__name__} {error}")
    verdict = checker.default__.Check(claim)
    if verdict.is_Accepted:
        return answer("accepted")
    prop, message = PROPERTY[type(verdict.rule).__name__[len("Rule_"):]]
    if verdict.rule.is_BytesRule:
        message = f"{changed(history, folder)} changed after it was stored. Put the file back from a backup, or run scorecard.mjs rebuild --site <folder>, which moves it out and names it as missing."
    return answer("rejected", property=prop, message=message)


if __name__ == "__main__":
    sys.exit(main())
