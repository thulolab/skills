---
name: thulolab-verify
description: "Verification of iOS work: one build, tests chosen by what changed, one existing simulator, argent e2e per acceptance criterion, Duo postures, reviewed baselines, two green passes. Use when about to say a change is done, when running tests, when writing or replaying an e2e, or when choosing a simulator."
---

Done means evidence. Read `.agents/skills/principle-prove-it-works/SKILL.md`, or call the Skill tool with `pstack:principle-prove-it-works` where that file is missing, for the posture: run the real artifact, read the real value. This skill adds the iOS delta: how much to run, which simulator, which commands, what counts as green.

## How much to run

Verify once the change has settled. While the design is still moving, build, show it and stop: the owner is the test.

| The change | Run |
|---|---|
| Copy, a comment, an asset, a doc | Build once, run the tests that read it, look at one screenshot, report. Skip steps 3 to 7 |
| One area | Steps 1 to 8 with `-only-testing` lists for the suites that cover the changed files |
| Shared state, purchases, sync, a migration, a release, or the top of a stack | Steps 1 to 8 with the full suite, once, at the end |

Leave the slowest suites to the end of the run. Name every test skipped and why; a skipped test is never reported as passed. In a stack, each layer runs its own tests and the top runs the full suite once.

## Gate before step 1

0. **Hooks.** `git config --get core.hooksPath` prints `.githooks` in this worktree. When it does not, run `git config core.hooksPath .githooks`, so a banned pattern fails at commit instead of in the Xcode build phase. Done when the command prints `.githooks`.
1. **Simulator.** Follow [SIMULATORS.md](SIMULATORS.md): pick an existing one, one booted machine-wide, ask before creating. Recycle its services once now, so the first green run counts. Done when `xcrun simctl list devices booted` shows your UDID and nothing else.
2. **Before shots (UI work).** Open every image the issue links. Before the first UI edit, capture one screenshot per affected screen into `.logs/evidence/<slug>/before/` through the Skill tool with `argent-ui-testing`. Done when every affected screen has a file there.
3. **Before trace (speed work).** Before the first edit to a list, animation, image path, launch or hot loop, record a device trace into `.logs/trace-before-<slug>.trace` with its hitch count beside it. Done when both files exist.

## Steps

Run steps 1 to 8 in order. Run steps 2 and 3 one after the other: xcodebuild and argent share a simulator only in turn, because both at once crash it.

### 1. Build once

Build for testing through xcslot into the slot ([XCSLOT.md](XCSLOT.md), exact command in [TEST-RUNS.md](TEST-RUNS.md)). Every later step reuses this build.

Done when the exit code is 0, the log `.logs/build.log` holds `** TEST BUILD SUCCEEDED **`, and xcslot's stderr lines (slot number, products path) are in that log. Any source edit afterwards sends you back to step 1.

### 2. Unit tests

Run the Swift package tests, then `test-without-building` on your simulator with `-only-testing` lists ([TEST-RUNS.md](TEST-RUNS.md)). Swift Testing is the default framework; call the Skill tool with `modernize-tests` when moving XCTest over, and with `write-swift` (if installed) for test style.

Done when the exit code is 0, the log holds `** TEST EXECUTE SUCCEEDED **`, and the executed count is above zero and equals the count `-enumerate-tests` listed for the same filter.

### 3. E2E per acceptance criterion

Call the Skill tool with `argent-create-e2e`. Our delta is in [E2E.md](E2E.md):

- List every acceptance criterion and user story of the issue as written; the plan may add to them and never narrows them. Then check each against HEAD across all commits touching the area, not only the one that says `closes`.
- One saved `qa-<area>-<behavior>` test per behavioural criterion, in `.argent/e2e/`, committed.
- Walk the refused path as well as the happy one: permission denied, purchase cancelled, offline, a relaunch halfway. Each ends somewhere the person can continue from.
- For anything gated, cover the new user from a fresh install, the free user and the paying one.
- Launch with the launch-arg contract in [E2E.md](E2E.md); when the app lacks it, add it first, so a rerun needs no manual reset.
- Pass `--device <udid>` on every call.

Done when a table maps each criterion to a test name and each test exits 0 through `argent e2e run`.

### 4. Duo posture matrix (only when layout changed)

A layout change is any edit to size-driven layout, a two-pane primitive, a sheet, a paywall, or safe-area handling. Follow [DUO.md](DUO.md) on the Duo simulator, holding the Duo lock.

Done when every changed screen passes closed-portrait, half-open, open-landscape and open-portrait snapshots, and the fold-continuity test passes. A logic-only change records "layout unchanged, step 4 skipped" in the report.

### 5. Screenshot diff against reviewed baselines

Call the Skill tool with `argent-ui-testing` for live comparisons. Saved `snapshot:` steps diff against committed baselines ([E2E.md](E2E.md), Baselines).

Done when every snapshot step passes without `--update-baselines`. A baseline update never counts as a pass: list the new PNG paths for the owner's review and wait.

### 6. Two consecutive green passes

The first fully green run of steps 2 to 5 is pass 1. Run the same selection again, unchanged, as pass 2.

Done when both passes are green with every warning on a passing step resolved. Any edit, re-record, baseline update or manual recovery resets the streak to zero.

### 7. Profile on device (only when speed matters)

A speed change is any edit to a scrolling list, an animation, image decoding, launch, or a hot loop. Profile on a physical iPhone the owner names, never the simulator, through the Skill tool with `argent-profiler` or `xctrace` (SwiftUI, Animation Hitches and Time Profiler templates). Record with `scripts/record-trace.sh`, never bare `xctrace record` ([STORAGE.md](STORAGE.md)).

Done when the trace file path is in `.logs/`, hitch count and the slowest frame are written beside it, and both are no worse than the before trace from the Gate (step 3). A change that touches none of those records "speed unchanged, step 7 skipped".

### 8. Report evidence

Copy the after screenshots into `.logs/evidence/<slug>/after/` and open the `evidence/<slug>` directory for the owner. The report holds:

- the criteria table (criterion, test name, result)
- test counts per suite from the logs (executed, failed, seconds)
- paths to both pass logs
- before and after screenshot paths, with the posture for each Duo shot; the same pictures go in the PR body, one per changed screen
- what no check covered, and what still needs the owner's eye or a real phone
- trace paths and hitch numbers from step 7, when it ran
- baseline PNG paths waiting for review
- the simulator name and UDID
- every check-at-use item you could not settle
- after deleting your own build folders, traces and scratch files, the `scripts/storage-report.sh` rows you leave behind, each with its size and reason ([STORAGE.md](STORAGE.md))
- the hand-back lines from [HANDBACK.md](HANDBACK.md): the merge command that fits, then `gwrm` and `git branch -d` for each worktree and branch you created, none of them run

Done when `scripts/check-handback.sh <N>` exits 0 and each line above is filled or marked "not applicable" with the reason.

## Reference

- [SIMULATORS.md](SIMULATORS.md): picking an existing simulator, one booted at a time, the Duo lock, the physical iPhone, cleanup.
- [TEST-RUNS.md](TEST-RUNS.md): exact xcodebuild commands, logs, test plans, timings.
- [E2E.md](E2E.md): YAML location, launch args, baselines and LFS, smoke suite, headless run, pitfalls.
- [DUO.md](DUO.md): posture matrix, inner-panel capture and fold-continuity test.
- [XCSLOT.md](XCSLOT.md): install, usage, limits.
- [STORAGE.md](STORAGE.md): recording a trace, what fills the disk, who may delete it. Read it when free space is under 30 GB.
- [WEB-PARITY.md](WEB-PARITY.md): a website that plays the app's game, held to the Swift by a check.
- [HANDBACK.md](HANDBACK.md): `git pr merge`, `git stack merge` and `gwrm`, handed to the owner.
