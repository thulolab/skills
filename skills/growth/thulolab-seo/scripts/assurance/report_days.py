import re

from phrases import normalise, read_phrases
from reading import csv_rows, need, ordinal, read_any

STAMP = re.compile(r"[0-9]{4}-[0-9]{2}(-[0-9]{2})?")


def exported(path):
    stamps = [row[0].strip() for row in csv_rows(path) if row and STAMP.fullmatch(row[0].strip())]
    need(stamps, "the Trends export has no dated row")
    last = max(stamps)
    return last if len(last) == 10 else f"{last}-01"


def measured(folder, found, sources):
    ends = {one["id"]: one["window"]["end"] for one in sources if one["kind"] == "search-console"}
    rows = read_phrases(folder / "phrases.csv")
    groups = {}
    for one in found["phrases"]:
        counted = [ends[row["source"]] for row in rows[normalise(one["phrase"]), one["country"], one["language"]] if row["value"] is not None and row["source"] in ends]
        groups.setdefault(one["group"], []).extend(counted)
    return [max(days) for days in groups.values() if days]


def researched(folder, found):
    told = read_any(folder / "sources.json")
    return [found["judge"]["on"], *measured(folder, found, told["sources"]), read_any(folder / "coverage.json")["on"], *(one["on"] for key in ("sources", "results") for one in told[key])]


def briefed(folder, found):
    rivals, base = (found["compares"] or {"rivals": []})["rivals"], folder / "keywords"
    decided = researched(base, read_any(base / "decisions.json")) if found["page"] == "new" or found["listed"] is None else []
    return [found["judge"]["on"], *(one["seen"] for one in [*found["capabilities"], *rivals]), *decided]


def parts_of(found):
    seen = {one["source"]: one["observedAt"] for one in found["sources"]}
    read = {key: found[key]["windows"]["current"]["end"] for key in ("search", "ai") if found[key] and not found[key].get("withheld")}
    read |= {"gate": seen.get("gate"), "answers": found["answers"] and seen["answers"], "index": (found.get("watch") or {}).get("answer", {}).get("current")}
    return {key: day[:10] for key, day in read.items() if day}


def scored(folder, found):
    return [found["clock"], *parts_of(found).values()]


DAYS = {
    "opportunities": lambda folder, found: [found["end"]],
    "outlook": lambda folder, found: [exported(folder / "multiTimeline.csv")],
    "experiment": lambda folder, found: [found["baseline"]["end"]],
    "index-loss": lambda folder, found: [found["current"]],
    "quote": lambda folder, found: [found["price"]["readOn"]],
    "spending": lambda folder, found: [found["clock"]],
    "keywords": researched,
    "brief": briefed,
    "scorecard": scored,
    "public-pages": lambda folder, found: [read_any(folder / "policy.json")["day"]],
    "answer-audit": lambda folder, found: [found["first"]],
    "lifecycle": lambda folder, found: [found["read"]] if found["read"] else [],
    "schedule": lambda folder, found: [],
    "article": lambda folder, found: [],
}


def read_on(kind, folder, found, issued):
    days = [day[:10] for day in DAYS[kind](folder, found)]
    for day in days:
        ordinal(day)
    return min([*days, issued]) if days else None
