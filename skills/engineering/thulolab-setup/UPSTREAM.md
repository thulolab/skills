# Upstream skills

Upstream skills are live dependencies: never copied into the pack, never edited. The copies installed below mark pstack and several of Matt's skills as user-invoked, so a thulolab skill reads their `SKILL.md` from `.agents/skills`. Where a plugin supplies a skill and there is no copy, call it by its plugin name with the Skill tool: `pstack:<name>` or `mattpocock-skills:<name>`.

Run from the repo root.

```bash
sh "$SKILL_DIR/scripts/upstream-skills.sh" --dry-run
sh "$SKILL_DIR/scripts/upstream-skills.sh"
```

The script reads the two lists below and copies in only the skills that no enabled Claude Code plugin supplies, `mattpocock-skills` for the first list and `pstack` for the second. A copy beside a plugin loads the same skill twice in every session. It names copies the plugins have made spare; ask the owner before deleting one.

Pass `--copies` when the repo is also worked on with Codex, or by someone without the plugins. It copies every skill that is not there yet.

## Matt Pocock's skills

```bash
npx skills add mattpocock/skills --skill grill-with-docs grilling to-spec to-tickets implement implement-spec tdd code-review diagnosing-bugs domain-modeling codebase-design improve-codebase-architecture retro pr triage handoff prototype wayfinder writing-for-agents -y
```

## Pstack

```bash
npx skills add cursor/plugins --skill no-comments unslop create-formal-verification-skill maintain-formal-verification-skill statechart principle-model-the-domain principle-type-system-discipline principle-test-behavior-not-implementation principle-fix-root-causes principle-prove-it-works principle-subtract-before-you-add -y
```

Left out on purpose: poteto-mode, setup-pstack, never-block-on-the-human (it fights grilling), outcome-oriented-execution.

## Apple's Xcode skills

```bash
sh "$SKILL_DIR/scripts/apple-skills.sh"
```

The script, in order:

1. `xcrun agent skills export --output-dir "$PWD/.agents/skills" --replace-existing`. The output directory must be absolute: a relative path resolved to `/.agents/skills` and failed on Xcode 27.2 (27B52).
2. Copies the plugin-only skills from `$(xcrun agent plugin path --plugin-format claude)/skills` into `.agents/skills`: `accessibility-voiceover-specialist`, `accessibility-dynamic-type-specialist`, `accessibility-sufficient-contrast-specialist`, `translation` and `translation-coordinator`.
3. Writes `.agents/skills/.xcode-build` with the `xcodebuild -version` output.
4. Links these into `.claude/skills`: swiftui-specialist, swiftui-whats-new-27, app-intents-specialist, app-intents-whats-new-27, modernize-tests, xctrace, device-interaction, the three accessibility skills, translation and translation-coordinator.

As of 2026-11-28, Xcode 27.2 (27B52), the export holds more than the list above (adopt-c-bounds-safety, app-resizability, audit-xcode-security-settings, building-document-based-swiftui-applications). They stay on disk, unlinked. Link one by name when the app needs it: `sh "$SKILL_DIR/scripts/apple-skills.sh" app-resizability`.

A run with an unchanged build prints `exported skills already match` and only repairs links. After an Xcode update the stamp differs and the script exports again; `--force` exports regardless. Commit `.agents/skills` so CI and other machines see the same snapshot.

## This pack

```bash
npx skills add thulolab/skills -y
```

This installs every `thulolab-*` skill into `.agents/skills`, links them into `.claude/skills` for Claude Code and records the source, ref and commit in `skills-lock.json`. The repo is public, so no GitHub sign-in is needed. Add `#<branch>` after `thulolab/skills` to install from a branch under review; the lock then records that ref. Run on 2026-11-28 in a scratch repo: 11 skills installed and scripts kept their executable bits.

## xcslot

Setup installs the CLI and configures it ([SKILL.md](SKILL.md) step 7):

```bash
command -v xcslot >/dev/null 2>&1 || brew install ertembiyik/tap/xcslot
xcslot doctor
```

The Claude plugin is a command the owner types in Claude Code, so setup prints it and does not run it:

```
/plugin install xcslot --marketplace ertembiyik/xcslot
```

It adds a skill and a hook that rewrites a bare `xcodebuild` into `xcslot xcodebuild`. Set `XCSLOT_HOOK=0` in the environment to turn the hook off. It needs Claude Code 2.1.275 or later; on an older one the commands are `claude plugin marketplace add ertembiyik/xcslot` and `claude plugin install xcslot@xcslot`. Both forms come from xcslot's `docs/installation.md`, read on 2026-11-28.

## Optional, if installed

These globally installed skills are called by name when present. Setup never copies them. It reports which are present in `~/.claude/skills` or the plugin list, and prints the install hint when one is missing.

| Skill | Called from | What it is for | When missing |
|---|---|---|---|
| `write-swift` | thulolab-verify (SKILL.md step 2, TEST-RUNS.md) | Swift test style | skip; `modernize-tests` (Apple, from the Xcode export) covers XCTest moves |
| `superwall-framework` | thulolab-apple-ecosystem (SKILL.md, COMMERCE.md), thulolab-swiftui FRAMEWORKS-APP.md | building Superwall surfaces: paywalls, onboarding, offers, as React code | read Superwall's docs link instead |
| `superwall` | the same files | account and CLI tasks: apps, products, entitlements, campaigns, analytics | use the `superwall` CLI help |
| `ios-aso-copilot` | thulolab-aso (SKILL.md, PHASE-3, PHASE-5, scaffold config.md) | rank ledger, collect, export, due and judge scripts | tell the owner and skip the steps that need its scripts |
| `argent-create-e2e`, `argent-targets`, `argent-ui-testing`, `argent-profiler` | thulolab-verify and the apple skills | driving, recording and profiling an app | call argent's `get-skill` tool with the name |
| `animate`, `improve-animations` | thulolab-swiftui MOTION.md | building and auditing motion | follow MOTION.md alone |
| `openaeo:openaeo` | thulolab-seo AEO.md | the AI answer audit | tell the owner and skip the audit |
| `openseo:competitor-analysis` | thulolab-seo COVERAGE.md | rival keyword lookups | use `seo-utils`, or the owner's own export |
| `reverse-engineer-anything` (REA) with Ghidra 12.2+ | thulolab-teardown (SKILL.md, DECODE.md, MAPS.md) | static decode of a decrypted rival IPA, with Ghidra checkpoints | the teardown asks the owner and installs on a yes; setup leaves it out |

Apple skills that live in the Xcode plugin and not in the plain export are called when the skill list shows them: `app-resizability` (thulolab-swiftui LAYOUT-AND-DUO.md), `audit-xcode-security-settings` (FRAMEWORKS-AI-SYSTEM.md) and the three accessibility audit skills (ACCESSIBILITY-L10N.md).

Machine tools the pack mentions and setup does not install: `simslim` (the owner's machine setup, see thulolab-verify SIMULATORS.md) and `asc` (thulolab-ship).

Pinned third party: the ai-marks service is guillaumemeyer/watermarks-remover tag v0.7.0, commit 321d93d2efd6a8b26915c5eb5193d9d1701e2c4b, image ghcr.io/guillaumemeyer/watermarks-remover:v0.7.0. Details are in thulolab-ai-marks INSTALL.md.

## Done

- `sh "$SKILL_DIR/scripts/upstream-skills.sh"`, with the same flags, prints `nothing to install` for both lists.
- `jq -r '.skills | keys[]' skills-lock.json` lists every skill that was copied in, and the thulolab skills.
- `.agents/skills/.xcode-build` matches `xcodebuild -version`.
- `sh .thulolab/bin/thulolab-instructions` exits 0: it fails on a link in `.claude/skills` with no `SKILL.md`.

## Refresh

`sh "$SKILL_DIR/scripts/check-vendored.sh"` exits 1 and names each `thulolab-*` copy that differs from the pack.

`npx skills update` skips skills added upstream after the first `add`. Re-run `upstream-skills.sh` with the same flags to pick up names new to the lists above. Re-run the Apple script after `xcodebuild -version` changes.
