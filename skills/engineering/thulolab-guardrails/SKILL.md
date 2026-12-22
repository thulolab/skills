---
name: thulolab-guardrails
description: "Guardrails for thulolab Swift and TypeScript: every blocked rule, its replacement, how to split a big file. Use when a thulolab check fails or names a section here, or when a file passes the size budget."
---

One source of truth for what thulolab code may not contain. The checks block it, and each error row names its section in the reference files linked below. No allowlist and no inline suppression exist: fix the code. `exempt` removes only files agents do not author: generated code, lockfiles, vendored code and assets.

## When a check fails

1. Read the row: `file:line: error: [rule-id] message`. The message ends with `See FILE.md#rule-id`.
2. Open that section, find the replacement and apply it. Do not delete the line, rename around the rule, or move the code to dodge the pattern.
3. Rerun the same mode (`scripts/thulolab-check --staged` before a commit). Done when it exits 0 and no row remains for the files you touched.

Exit codes: 0 clean, 1 findings, 2 the check itself could not run (missing `ast-grep` or `jq`, unreadable config, broken rule file, ESLint failure). Exit 2 never means clean. Install the tools with `brew install ast-grep jq`.

## How the checks run

`scripts/thulolab-check` is one POSIX `sh` file. It runs comments (Swift, TypeScript, Python, shell), file budget, suppression grep, Swift rules and, when the repo root has an ESLint flat config, the TypeScript rules.

| Mode | Used by | Reads |
|---|---|---|
| `--staged` | pre-commit hook | the staged blobs, never the working tree |
| `--all` | CI and by hand | every tracked and untracked, non-ignored file |
| `--build` | Xcode pre-build script phase | like `--all`, with absolute paths so Xcode lists each `file:line: error: msg` as a build error |

Options: `--repo DIR` (default: git root, or `$SRCROOT` for `--build`), `--config FILE` (default `.thulolab/config.json`; missing means the defaults below), `--counts` (print `file rule count` for the ratchet).

`scripts/thulolab-instructions` checks CLAUDE.md, AGENTS.md, `.claude` rules, commands and agents: dead skill links, named paths, package scripts and make targets that do not exist, and an always-loaded file over 8,000 bytes. `--tracked` skips what git does not track.

Config (`iosFloor`, `languages`, `exempt`, `ratchet`) and the ratchet for old repos are in [RATCHET.md](RATCHET.md).

Xcode: the script adds `/opt/homebrew/bin` and `/usr/local/bin` to `PATH` because Xcode starts script phases with a short one. Before relying on the phase, check at use time whether the `ENABLE_USER_SCRIPT_SANDBOXING` build setting stops it reading the repo (Xcode build settings reference), and build once to see the rows appear in the issue navigator.

## Rule index

Every id the checks print, in order. Errors block. Items 34 to 36 are warnings for reviewers.

Comments and suppression

1. [no-comments](COMMENTS.md#no-comments): zero comments, in Swift, TS, Python and shell.
2. [no-suppression](COMMENTS.md#no-suppression): no `ast-grep-ignore` directive.

File budget

3. [file-budget](FILE-BUDGET.md#file-budget): 5000 tokens (20000 bytes) per authored file. Splitting: [split-recipe](FILE-BUDGET.md#split-recipe).

Swift

4. [no-dispatch-queue](SWIFT-BANS.md#no-dispatch-queue)
5. [no-timer-ui](SWIFT-BANS.md#no-timer-ui)
6. [no-task-sleep-in-ui](SWIFT-BANS.md#no-task-sleep-in-ui)
7. [no-observable-object](SWIFT-BANS.md#no-observable-object)
8. [no-navigation-view](SWIFT-BANS.md#no-navigation-view)
9. [no-any-view](SWIFT-BANS.md#no-any-view)
10. [no-force-unwrap](SWIFT-BANS.md#no-force-unwrap)
11. [no-try-bang](SWIFT-BANS.md#no-try-bang)
12. [no-as-bang](SWIFT-BANS.md#no-as-bang)
13. [no-implicitly-unwrapped](SWIFT-BANS.md#no-implicitly-unwrapped)
14. [no-print](SWIFT-BANS.md#no-print)
15. [no-uiscreen-main](SWIFT-BANS.md#no-uiscreen-main)
16. [no-notification-center-post](SWIFT-BANS.md#no-notification-center-post)
17. [no-unchecked-sendable](SWIFT-BANS.md#no-unchecked-sendable)
18. [no-nonisolated-unsafe](SWIFT-BANS.md#no-nonisolated-unsafe)
19. [no-availability-below-floor](SWIFT-BANS.md#no-availability-below-floor)
20. [no-onchange-legacy](SWIFT-BANS.md#no-onchange-legacy)
21. [no-onappear-task](SWIFT-BANS.md#no-onappear-task)
22. [no-onchange-state-sync](SWIFT-BANS.md#no-onchange-state-sync)
23. [no-mutable-singleton](SWIFT-BANS.md#no-mutable-singleton)
24. [swiftui-deprecated](SWIFT-BANS.md#swiftui-deprecated): ids `no-deprecated-*`

TypeScript

25. [no-use-effect](TS-BANS.md#no-use-effect)
26. [you-might-not-need-an-effect](TS-BANS.md#you-might-not-need-an-effect)
27. [react-hooks](TS-BANS.md#react-hooks)
28. [no-timers](TS-BANS.md#no-timers)
29. [no-barrel-files](TS-BANS.md#no-barrel-files)
30. [no-explicit-any](TS-BANS.md#no-explicit-any)
31. [no-type-assertions](TS-BANS.md#no-type-assertions)
32. [no-non-null-assertion](TS-BANS.md#no-non-null-assertion)
33. [no-console](TS-BANS.md#no-console)

Reviewer standards (warnings)

34. [no-geometry-reader](SWIFT-BANS.md#no-geometry-reader)
35. [no-bool-state-phase](SWIFT-BANS.md#no-bool-state-phase)
36. [no-bool-use-state](TS-BANS.md#no-bool-use-state)

## Reviewer standards

Rules 34 to 36 print as warnings and never fail the check; `code-review` treats a new hit as a finding. The scan record and promotion rule are in [SWIFT-BANS.md](SWIFT-BANS.md#scan-record).

## Writing and reviewing

Write the replacement, not the workaround. Samples use iOS 27, Swift 6, `@Observable @MainActor` and explicit state machines. Phases belong to thulolab-state-machines and view code to thulolab-swiftui; read the sample here, then continue the task you were doing.

Reference files: [RATCHET.md](RATCHET.md), [COMMENTS.md](COMMENTS.md), [FILE-BUDGET.md](FILE-BUDGET.md), [SWIFT-BANS.md](SWIFT-BANS.md), [TS-BANS.md](TS-BANS.md). ESLint config: `assets/eslint.config.mjs`. Rules: `rules/` with `sgconfig.yml`. Tests: `tests/run.sh`.
