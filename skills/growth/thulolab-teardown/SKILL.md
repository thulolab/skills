---
name: thulolab-teardown
description: "Take one rival app apart from its decrypted IPA into a counted map of everything it decides for its user. Research only."
disable-model-invocation: true
---

# Rival teardown

A teardown maps **everything** one rival app decides for its user: what it asks, shows, charges, tracks, sends and remembers, and the logic behind each. It reads one version of one rival and ends at the map. Planning against the rival is `/thulolab-gap-plan`, run later on the finished folder.

**Counted.** Every area ends on a count: rows written over a **denominator** fixed before the first row is written. An area is done at 100 percent, or when each missing unit is a row saying what was tried. [AREAS.md](AREAS.md) names each area's unit, its denominator and which of the three kinds of denominator it is.

**Sources.** Every name, number and example comes from this run: the rival's IPA, its live listing, the web research of step 3 and the owner's answers. The teardown reads no studio app.

**Labels.** Every claim carries one evidence label from [EVIDENCE.md](EVIDENCE.md). UNKNOWN is the last resort.

**The line**: research only. Learn what the rival does, then write every screen, string, asset and price of our own apps from scratch. Quote at most a short phrase, describe art and decompiled logic in words, and put this line at the top of the README.

**Static.** This skill reads; it never launches the rival. What only a running app can show goes on the README's open device checks list.

**Resumable.** The README's count table is the state of the run. A resumed run reads it and starts at the first area under 100 percent.

## Steps

### 1. Intake

Ask the intake questions in [ASKING.md](ASKING.md). Run the Decrypted gate in [DECODE.md](DECODE.md) on the IPA the owner gives, then create the research branch and the two folders in [OUTPUTS.md](OUTPUTS.md).

Done when every executable reads `cryptid 0`, the branch and both folders exist, and the README stub names the rival with its App Store id and version, each source with its path or URL, the credit budget, the evidence store path, and the line.

### 2. Inventory

Pass the REA and Ghidra gates in DECODE.md, asking the owner to install whichever is missing. The lead then runs every row of the inventory table in DECODE.md, written to `inventory/` in the evidence store, one file per route.

Done when every file in that table exists for every executable, and each area whose denominator is of the **file** kind has its figure in the README count table with the file it came from.

### 3. Web research

Run the fixed set in [WEB.md](WEB.md) without asking. Stop for the owner only when the next query would pass the credit budget.

Done when every source in WEB.md is read or marked absent with the queries tried, each figure carries ESTIMATE with its source and date, and `reviews.md` holds every theme with its count.

### 4. Areas

Dispatch one subagent per worker in AREAS.md, each started with a fresh context window and given: the shared rules and its worker section of AREAS.md, EVIDENCE.md, the REA rules in DECODE.md, the evidence store path, `web.md`, and the line. Run the three rounds in the worker order of DECODE.md. Each worker fixes its denominators first, writes one file per area and returns its counts.

Done when all three rounds have returned, every area file exists, each row carries a label and its evidence, and the README count table shows rows over denominator for every area.

### 5. Maps

Build the three maps in [MAPS.md](MAPS.md) from the area files and the binary: the state machines, the decision map and the function map. Run `count_functions.py` as MAPS.md describes.

Done when every flow has a machine, every decision source in MAPS.md has its rows, and the script exits 0, or the README names each executable's shortfall with the routes tried.

### 6. Pin the reviews

Pin every praise and complaint theme in `reviews.md` to the screen, decision or machine it is about, by file and row.

Done when every theme is pinned or marked "about nothing in the map", with the count of each.

### 7. Close the unknowns

Walk every UNKNOWN and INFERRED row of the area files, the machines and the decision map. Raise each by the ladder in EVIDENCE.md: more code, the live listing, the web, then the owner. A row that only a running app can settle moves to the open device checks, with the exact steps to run.

Done when every UNKNOWN row lists each rung tried, and every open device check names the screen to reach, what to look at and the row it would settle.

### 8. Hand back

Fill the README from OUTPUTS.md: the count table, the open device checks, and one dated line per **miss**: a wrong turn in this run that a clearer step would have prevented, with the step it would change. Export the REA evidence bundle to the evidence store and close the binary. Commit the research folder on its branch and push. Summarise for the owner: the count table, the areas under 100 percent and why, the areas that are covered and shallow, and the open device checks. Offer `/thulolab-gap-plan`.

Done when the README carries the Misses lines, the bundle is in the evidence store and the branch is pushed.
