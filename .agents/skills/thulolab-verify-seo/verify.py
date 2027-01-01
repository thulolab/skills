#!/usr/bin/env python3
from contextlib import suppress
from pathlib import Path
from tempfile import mkdtemp
import argparse
import os
import shutil
import signal
import sys
import time

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent / "scripts"))

from bench import ROOT, Bench, Session, TimedOut, Unexpected, Unreachable, need
from doctor import doctor
import article
import proof
import release
import research
import scorecard
import website

JOURNEYS = {**article.JOURNEYS, **research.JOURNEYS, **website.JOURNEYS, **release.JOURNEYS, **scorecard.JOURNEYS, **proof.JOURNEYS}
CODES = {"passed": 0, "FAILED": 1, "UNREACHABLE": 3, "TIMED OUT": 4}


def drive(session, name, work):
    b = Bench(session, name)
    said = ""
    try:
        doctor(b, [name])
        b.note("\nDRIVE", name)
        work(b)
        need(b.accepted and b.refusals, f"{name} has {len(b.accepted)} good paths and {len(b.refusals)} refused faults, and needs one of each")
        need(not b.outside(), f"{name} asked for {', '.join(b.outside())}, and nothing may leave this machine")
        state = "passed"
    except Unreachable as error:
        state, said = "UNREACHABLE", str(error)
    except TimedOut as error:
        state, said = "TIMED OUT", str(error)
    except Exception as error:
        state, said = "FAILED", f"{type(error).__name__}: {error}"
    b.note("\n" + state, said, f"\n{len(b.accepted)} good paths, {len(b.refusals)} planted faults refused")
    b.close()
    return state, said, len(b.accepted), len(b.refusals)


def clean(session):
    left = session.leftovers()
    for pid, _ in left:
        with suppress(ProcessLookupError):
            os.kill(int(pid), signal.SIGKILL)
    shutil.rmtree(session.top)
    return [f"stopped a process that was still running: {pid} {command[:200]}" for pid, command in left] + ([f"{session.top} is still there"] if session.top.exists() else [])


def main(journeys=JOURNEYS):
    asked = argparse.ArgumentParser(description="Drive the SEO journeys of this checkout as a user does, with a good path and planted faults in each.")
    asked.add_argument("journey", nargs="*", help="names from --list, or doctor. All of them when none is named")
    asked.add_argument("--list", action="store_true")
    options = asked.parse_args()
    if options.list:
        print("\n".join(journeys))
        return 0
    unknown = [name for name in options.journey if name not in {*journeys, "doctor"}]
    if unknown:
        asked.error(f"no journey called {', '.join(unknown)}. See --list")
    scratch = ROOT / ".scratch"
    scratch.mkdir(exist_ok=True)
    session = Session(Path(mkdtemp(prefix="seo-proof-", dir=scratch)).resolve(), Path(mkdtemp(prefix="seo-verify-")).resolve())
    print(session.proof, flush=True)
    results, problems = {}, []
    try:
        session.install()
        if options.journey == ["doctor"]:
            b = Bench(session, "doctor")
            doctor(b, journeys)
            b.close()
            print("doctor: every tool, command and package is here")
            return 0
        for name in options.journey or journeys:
            began = time.monotonic()
            results[name] = drive(session, name, journeys[name])
            state, said, good, refused = results[name]
            print(f"{state:12} {name:14} {good} good, {refused} refused, {time.monotonic() - began:.0f} s{chr(10) + said if said else ''}", flush=True)
    except (Unexpected, TimedOut, Unreachable) as error:
        print(f"doctor: {error}")
        return {TimedOut: 4, Unreachable: 3}.get(type(error), 1)
    finally:
        problems = clean(session)
        for problem in problems:
            print(f"cleanup: {problem}")
    lost = [name for name in results if not (session.proof / name / "run.log").stat().st_size]
    states = {state for state, *_ in results.values()}
    print(f"{len(results)} journeys, {sum(good for _, _, good, _ in results.values())} good paths, {sum(refused for *_, refused in results.values())} planted faults refused. Temporary files removed, evidence in {session.proof}")
    return 1 if problems or lost else next((CODES[state] for state in ("FAILED", "TIMED OUT", "UNREACHABLE") if state in states), 0)


if __name__ == "__main__":
    sys.exit(main())
