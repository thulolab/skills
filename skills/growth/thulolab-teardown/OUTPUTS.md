# Teardown outputs

Two folders. The **research folder** is in the repo where the teardown was invoked, default `docs/research/<rival>/<version>/` on a `research/<rival>` branch. The **evidence store** is outside git, `~/thulolab-research/<rival>/<version>/` ([EVIDENCE.md](EVIDENCE.md)).

`<rival>` is the app's name in lower case with hyphens, and `<version>` is the version string the listing shows. Plain words, no em or en dashes, a date on every file.

## Research folder

| Path | Holds |
|---|---|
| `README.md` | The index and the state of the run |
| one file per area | The tables of [AREAS.md](AREAS.md) |
| `machines/` | One file per flow, and `README.md` listing every state enum and where it went |
| `decisions.md` | The decision map |
| `functions.csv` | The function map |
| `web.md`, `reviews.md` | The web research of [WEB.md](WEB.md) |
| `scripts/count_functions.py` | Copied from this skill's `scripts/` |

## README.md

1. One line: the rival, its App Store id, the version read, the date, and the research-only line.
2. The evidence store path.
3. **Count table**, one row per area and per map:

   | Area | File | Rows | Denominator | Kind | From | Percent | Under 100 because |
   |---|---|---|---|---|---|---|---|

   This table is the run's state. Update a row the moment its area file is written.
4. **Label mix**: the count of each label across all files.
5. **Open device checks**: each with the screen to reach, what to look at, and the row it would settle.
6. **Gaps**: servers that did not connect, sources marked absent.
7. **Misses**: one dated line per wrong turn in this run that a clearer step would have prevented, naming the step it would change.

## Every area file

A first line with the count as rows over denominator and the inventory file it came from, then the table, then a Gaps section listing each UNKNOWN row with the rungs tried.
