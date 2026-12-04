---
name: thulolab-gap-plan
description: "Turn a finished rival teardown and this repo into a gap map, grilled decisions and a build plan."
disable-model-invocation: true
---

# Gap map and plan

Takes one finished `/thulolab-teardown` folder and the app in this repo, and ends at a plan the owner decided: a gap map (what the rival has that we lack, each row with a verdict) and a polish plan (what to build, each item tied to a studio skill). The build starts later from `/to-spec`.

**Two sources, kept apart.** Facts about the rival come only from the teardown folder, cited by file and row. Facts about our app come only from this repo, cited by path and line. A fact found in neither is asked of the owner.

A **load-bearing** claim is a teardown row a decision would rest on. It must be CONFIRMED or TRACED before the owner decides on it; otherwise the decision waits on the open device check that would settle it.

**Grill** the owner at every fork they own, by the rule in [GRILLING.md](GRILLING.md).

**The line**: research only. Every screen, string, asset and price of our app is written from scratch. The plan describes what to build in our own words and ends with a do-not-copy list.

## Steps

### 1. Gate

Ask for the teardown folder, which may sit in another repo. Read its README count table.

Done when every row shows 100 percent or a stated reason under 100, and the output folder (default `docs/research/<rival>/plan/` in this repo, on a `plan/<rival>` branch) holds a README stub naming the teardown version read, our app and version, the decision this feeds, and the line. A row under 100 with no reason sends the owner back to the teardown.

### 2. Inventory our app

Dispatch one subagent, started with a fresh context window, to read this repo and write `ours.md`: one row for each area file of the teardown, saying what our app does there today, with path and line, or "nothing".

Done when `ours.md` has a row for every area file in the teardown's count table.

### 3. Gap map

Write `gap-map.md` from [OUTPUTS.md](OUTPUTS.md). Each row gets a verdict: **Close** (build our own version), **Reframe** (meet the same need in our voice) or **Skip** (with the reason).

Done when every teardown area has its table, every row has a verdict and a reason, each row cites its teardown row and its `ours.md` row, and the one-on-one comparison closes the file.

### 4. Check what the plan rests on

List every load-bearing claim behind a Close or Reframe verdict. For each one labelled INFERRED, ESTIMATE, READING or UNKNOWN, look for its open device check in the teardown README and ask the owner whether to run it now, decide without it, or wait. Fetch the platform's own documentation for every API a Close verdict needs, and write down each limit as the API, the platforms it runs on and what that rules out.

Done when every load-bearing claim is CONFIRMED or TRACED, or carries the owner's dated choice, and every platform limit that shapes scope has its doc link.

### 5. Grill the decisions

Walk the decision questions in GRILLING.md, plus every fork steps 3 and 4 raised. Record each answer where the app keeps decisions: glossary terms in `CONTEXT.md`, setup decisions under its decisions heading, scope in the plan.

Done when every decision carries the owner's answer and the date, and every glossary clash is settled in `CONTEXT.md`.

### 6. Write the plan

Sort the work into P0 (before 1.0), P1 (first month) and P2 (later). Each item cites its gap row, the teardown rows behind it, build notes and the thulolab skill that governs the build. End with the do-not-copy list: dark patterns, invented social proof, trackers, and anything that clashes with the glossary.

Done when every Close and Reframe verdict maps to a plan item or a stated deferral, and every item names its skill.

### 7. Store words

Offer the ASO hand-off. If the owner takes it, give the rival to `thulolab-aso`: track it as a rival across the app's tracked markets, then run the keyword check under that skill's gates. Write job counts as the job reports them (phrases by markets), and record any server that failed to connect as an open gap.

Done when the rival is tracked and the README links the first read, the owner said skip, or the gap is recorded.

### 8. Hand back

Write the README's five-line answer last, so it matches the files, and add each miss from this run as a dated line under Misses, naming the step it would change. Commit the folder and push. Summarise for the owner: the five lines, the decisions taken and the ones still open. Then offer `/to-spec` for the first P0 item.

Done when the README carries the Misses lines and the branch is pushed.
