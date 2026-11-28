# Audit: find every implicit machine and convert it

Use this on an existing repo. The job: find every implicit machine, convert it to an explicit, exhaustive one, raise UX, DX and AX, and break nothing.

## The prompt this skill answers

> Find all of the implicit state machines in my app and convert them to explicit state machines. Make the best decision that elevates the user experience (UX), developer experience (DX) and agent experience (AX), without breaking anything. Convert the whole app, use proper subagents with proper models, and from now on always use explicit state machines.

Add the word the olivet run learned late: **exhaustive**. A first pass that only says "explicit" keeps catch-all defaults and tasks beside the state, and needs a second audit.

## Phases

1. **Survey** (read-only). Find candidates, fill the inventory. Done when every candidate has a row.
2. **Decide scope** with the user. Ask the questions below, recommendation first. Done when scope and bug-fix policy are answered.
3. **Convert**, one machine per stacked PR. Done when every layer is green and the stack is synced.
4. **Review** the top of the stack with a fresh reviewer. Done when blockers and should-fix items are closed or filed.
5. **Re-audit** from scratch until zero drift. Done when the re-audit finds nothing new.
6. **File the umbrella issue** for leftovers and record the standing rule. Done when the rule sits in the three places from [SKILL.md](SKILL.md).

## Detection signals

Run these from the repo root. Each hit is a candidate, not a verdict. `git ls-files` scopes every search to tracked source, so build folders, `node_modules` and package checkouts stay out (a search over `.` took three minutes in olivet and hit vendored code). Each command ran against olivet without error, and the two ast-grep patterns matched a fixture that should hit.

1. Bool flags named like phases. Files with 2 or more are candidates: flags that must stay in sync.

```bash
git ls-files -z '*.swift' | xargs -0 grep -cE '^[[:space:]]*(@State |@Published |private\(set\) )*(private )?var (is|did|has|should|will|can)[A-Z][A-Za-z]*[[:space:]]*(:[[:space:]]*Bool[[:space:]]*)?=[[:space:]]*(true|false)' | grep -v ':0$' | sort -t: -k2 -nr
```

2. Task handles stored beside state. A flag plus a stored task is a machine whose state lives in two places.

```bash
git ls-files -z '*.swift' | xargs -0 grep -nE 'var [A-Za-z]+: Task<[^>]*>\?'
```

3. Timing by sleep, delay or timer. A sequence driven by wall time: model each wait as an event.

```bash
ast-grep run -l swift -p 'Task.sleep($$$A)' .
git ls-files -z '*.swift' | xargs -0 grep -nE 'asyncAfter|Timer\.scheduledTimer'
```

4. One state synced into another with onChange. Two sources of truth.

```bash
ast-grep run -l swift -p '$X.onChange(of: $A) { $$B }' .
ast-grep run -l swift -p '$X.onChange(of: $A, $$R) { $$B }' .
```

5. Continuations. A wait that must resume exactly once.

```bash
git ls-files -z '*.swift' | xargs -0 grep -nE 'with(Checked|Unsafe)(Throwing)?Continuation'
```

6. Catch-alls inside existing machines. Each hit is drift: name the cases.

```bash
git ls-files -z '*.swift' | xargs -0 grep -lE 'func reduce|func handle' | tr '\n' '\0' | xargs -0 grep -nE '^[[:space:]]*default:'
```

7. Loading, error and data together. Open each hit and look for a nearby error property: a triplet can describe a moment that cannot happen.

```bash
ast-grep run -l swift -p 'var isLoading: Bool' .
```

8. The same enum switched in 3 or more files. Count hits per enum: scattered transition logic.

```bash
git ls-files -z '*.swift' | xargs -0 grep -nE 'switch .*\.(phase|state|status|mode)' | sort
```

9. TypeScript: boolean state, effects and timers.

```bash
git ls-files -z '*.tsx' '*.ts' | xargs -0 grep -nE 'useState(<boolean>)?\((true|false)\)|useEffect|setTimeout|setInterval'
```

10. An if-else chain that gains a branch. Read the diff of the last five commits touching a flow. "A second boolean that must stay in sync with the first" is the sign.

Then read the flows the greps cannot see: purchase and restore, onboarding and paywall gates, permission asks, playback and interruption, sync and retry, gestures with phases, watch and widget freshness, launch paths (Clip, deep link).

Spawn parallel read-only survey agents, one per area (app and services, features, shared targets). Brief each with: never run `git stash`, `git reset` or `git checkout --`; write nothing; return rows in the inventory format.

## Inventory table

One row per machine, plus a second table for what stays.

| # | Name | File:line | Owner | States | Events | Persisted fields | Live bug? | Value | Size | Placement | Verdict | Layer |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | PurchaseActivity | Services/PurchaseActivity.swift | PurchaseService | idle, buying, syncing, reading | beginBuy, syncReturned, timedOut | none | yes: tap Yearly while prices load | high | about 200 lines | next to owner | convert | illustrative layer 6 |

Second table: `Name | File:line | Why it stays` for each single sheet flag, single optional with one cancellable task, layout measurement or haptic sequence. This is the "not worth converting" list.

Rank by live bug first, then value, then size. Order layers lowest risk first, so the stack lands the easy wins before the purchase and playback machines.

Concrete value check from olivet: 17 real machines and about 22 single toggles left alone. The conversions fixed roughly 10 live bugs, among them a reader that did not resume after a phone call, a tap on Yearly while prices were loading, a watch complication that showed a 0 streak after midnight, and an App Clip spinner that never ended after a failed load.

## Questions to ask before converting

Each carries a recommendation first.

1. Scope: the real machines only, or every Bool? Recommend the real machines. A single sheet flag costs more to convert than it saves.
2. Bug policy: fix each live bug inside its layer, test-first? Recommend yes, so each PR shows a failing test, then the fix.
3. Stacking: one stacked PR per machine with `gh stack`, lowest risk first. Recommend yes. On a fork, use plain PRs, because `gh stack` cannot work there.
4. Models: the strongest model for purchase, playback and hand-off machines, a smaller one for small layers.

## Convert

Per layer, in its own worktree:

1. Write a failing test for the layer's bug. Call the Skill tool with `tdd` when the repo has no habit yet.
2. Keep the old reducer as a `reference` in the test, then write the explicit machine from [SWIFT-SHAPE.md](SWIFT-SHAPE.md) or [TS-SHAPE.md](TS-SHAPE.md).
3. Add the table test and the BFS from [PROVING.md](PROVING.md). Add a TLA+ model for purchase, entitlement and sync.
4. Run the layer's tests only. Run the full UI suite and argent flows once, at the top of the stack. Call the Skill tool with `thulolab-verify` for the build-for-testing recipe and the simulator rules.
5. Declare every behaviour change in the PR body: name the old behaviour, the new one and why. In olivet two small changes were declared (a stray touch-end no longer selects the top-left letter; a VoiceOver tap mid-drag cancels the drag).

Worker brief, always: never run `git stash`, `git reset` or `git checkout --`; run verification in the foreground; the machine is exhaustive with no `default:`; no task kept beside the state; use the named simulator and its UDID.

## Review

After the stack is up, give a fresh reviewer the top of the stack with no earlier conclusions. In olivet this found no blockers, 6 should-fix items and 3 suspected ones. Fix the should-fix items in the layer they belong to. Call the Skill tool with `code-review` for the two-axis review.

## Re-audit until zero drift

Run the survey again from scratch, as if the first pass had not happened. Check each converted machine and each new file against this list:

- A `default:` or `_` in a machine switch.
- A Task, timer or token stored in the owner beside the state.
- A Bool or optional on the owner that mirrors the state.
- A reduce that awaits, reads a clock or calls a framework.
- A machine without a table test or without a BFS.
- A state or event case the table test does not name.
- A new implicit machine in code written since the first pass.

Fix findings as new layers, then audit again. Stop when one full pass finds none. In olivet the second pass found drift and 9 more spots, and a third round followed.

## Umbrella issue

File one issue listing every item left over: lower-value machines, suspected races from review, machines blocked on another PR. Each line gets a file, the reason it waits and a size. Tell the user the issue number. Do not sweep older issues with comments.

## Hand-off

Run `gh stack sync` (after `gh stack checkout <stack>` if needed) and confirm every layer matches its remote. Give the user `git stack merge <top-branch> -y` to run, with `--dry` available to preview the order. For plain PRs give `git pr merge <N> [<M> ...]`. Never merge.

## Lessons from the olivet run

- **No catch-all defaults.** The first pass was explicit but not exhaustive. Say "exhaustive" in the first prompt and in every worker brief.
- **No tasks kept beside the state.** The first pass left the handover task and the gesture anchor on the owner. They moved inside the phase enums in the second pass, and a token in the waiting state now tells a stale reply from a live one.
- **Stale builds cause false failures.** Twelve UI failures looked like a drag regression and were a stale build. Use build-for-testing into the worker's own DerivedData, never a shared one.
- **One simulator per worker.** Two agents collided on one simulator. Name the simulator and its UDID in each brief, and do not use the owner's own device.
- **Measure the suite first.** A 22 minute UI suite times nine layers is about 3.3 hours. Run only the layer's UI tests per layer and the full suite once at the top.
- **Argent flows go at the top of the stack only.**
- **Keep persisted shapes.** Add a computed state view over stored fields, so no migration is needed.
- **Existing failures on the base branch** get listed before layer one, so nobody blames a layer for them.