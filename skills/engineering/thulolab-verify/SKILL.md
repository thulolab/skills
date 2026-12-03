---
name: thulolab-verify
description: "Verification of iOS work: one build, tests on the worktree's own simulator, argent e2e per acceptance criterion, Duo postures, reviewed baselines, two green passes. Use when about to say a change is done, when running tests, when writing or replaying an e2e, or when choosing a simulator in a worktree."
---

Done means evidence. Read `.agents/skills/principle-prove-it-works/SKILL.md` (pstack, user-invoked, so read it rather than call it) for the posture: run the real artifact, read the real value. This skill adds the iOS delta: which simulator, which commands, what counts as green.

## Gate before step 1

0. **Hooks.** `git config --get core.hooksPath` prints `.githooks` in this worktree. When it does not, run `git config core.hooksPath .githooks`, so a banned pattern fails at commit instead of in the Xcode build phase. Done when the command prints `.githooks`.
1. **Simulator.** Read `.logs/sim.udid`. Absent: follow [SIMULATORS.md](SIMULATORS.md) to create and boot `<app>-<slug>`. Done when `xcrun simctl list devices booted` shows your UDID and at most 2 simulators are booted machine-wide.
2. **Before shots (UI work).** Before the first UI edit, capture one screenshot per affected screen into `.logs/evidence/<slug>/before/` through the Skill tool with `argent-screenshot-diff`. Done when every affected screen has a file there.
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

Call the Skill tool with `argent-qa-e2e`. Our delta is in [E2E.md](E2E.md):

- List every acceptance criterion of the issue, then check each against HEAD across all commits touching the area, not only the one that says `closes`.
- One saved `qa-<area>-<behavior>` test per behavioural criterion, in `.argent/e2e/`, committed.
- Launch with the launch-arg contract in [E2E.md](E2E.md); when the app lacks it, add it first, so a rerun needs no manual reset.
- Pass `--device <udid>` on every call.

Done when a table maps each criterion to a test name and each test exits 0 through `argent e2e run`.

### 4. Duo posture matrix (only when layout changed)

A layout change is any edit to size-driven layout, a two-pane primitive, a sheet, a paywall, or safe-area handling. Follow [DUO.md](DUO.md) on the Duo simulator, holding the Duo lock.

Done when every changed screen passes closed-portrait, half-open, open-landscape and open-portrait snapshots, and the fold-continuity test passes. A logic-only change records "layout unchanged, step 4 skipped" in the report.

### 5. Screenshot diff against reviewed baselines

Call the Skill tool with `argent-screenshot-diff` for live comparisons. Saved `snapshot:` steps diff against committed baselines ([E2E.md](E2E.md), Baselines).

Done when every snapshot step passes without `--update-baselines`. A baseline update never counts as a pass: list the new PNG paths for the owner's review and wait.

### 6. Two consecutive green passes

Recycle this simulator's services (`stop-all-simulator-servers` with `--devices <udid>`), then run steps 2, 3, 4 (when it applies) and 5 as pass 1, and again unchanged as pass 2.

Done when both passes are green with every warning on a passing step resolved. Any edit, re-record, baseline update or manual recovery resets the streak to zero.

### 7. Profile on device (only when speed matters)

A speed change is any edit to a scrolling list, an animation, image decoding, launch, or a hot loop. Profile on a physical iPhone the owner names, never the simulator, through the Skill tool with `argent-native-profiler` or `xctrace` (SwiftUI, Animation Hitches and Time Profiler templates).

Done when the trace file path is in `.logs/`, hitch count and the slowest frame are written beside it, and both are no worse than the before trace from the Gate (step 3). A change that touches none of those records "speed unchanged, step 7 skipped".

### 8. Report evidence

Copy the after screenshots into `.logs/evidence/<slug>/after/` and open the `evidence/<slug>` directory for the owner. The report holds:

- the criteria table (criterion, test name, result)
- test counts per suite from the logs (executed, failed, seconds)
- paths to both pass logs
- before and after screenshot paths, with the posture for each Duo shot
- trace paths and hitch numbers from step 7, when it ran
- baseline PNG paths waiting for review
- the simulator name and UDID, plus any simulator you created
- every check-at-use item you could not settle
- the hand-back lines from [HANDBACK.md](HANDBACK.md): the merge command that fits, then `gwrm` and `git branch -d` for each worktree and branch you created, none of them run

Done when each line above is filled or marked "not applicable" with the reason.

## Reference

- [SIMULATORS.md](SIMULATORS.md): one named simulator per worktree, the cap, the Duo lock, scoped cleanup.
- [TEST-RUNS.md](TEST-RUNS.md): exact xcodebuild commands, logs, test plans, timings.
- [E2E.md](E2E.md): YAML location, launch args, baselines and LFS, smoke suite, headless run, pitfalls.
- [DUO.md](DUO.md): posture matrix, inner-panel capture and fold-continuity test.
- [XCSLOT.md](XCSLOT.md): install, usage, limits.
- [HANDBACK.md](HANDBACK.md): `git pr merge`, `git stack merge` and `gwrm`, handed to the owner.
