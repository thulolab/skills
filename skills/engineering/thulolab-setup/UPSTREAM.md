# Upstream skills

Upstream skills are live dependencies: never copied into the pack, never edited. Pstack skills and several of Matt's skills are user-invoked, so a thulolab skill reads their `SKILL.md` from `.agents/skills` and follows it. It does not call them with the Skill tool.

Run from the repo root.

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
2. Copies the plugin-only skills from `$(xcrun agent plugin path --plugin-format claude)/skills` into `.agents/skills`: the three `accessibility-*-specialist` skills, `translation` and `translation-coordinator`.
3. Writes `.agents/skills/.xcode-build` with the `xcodebuild -version` output.
4. Links these into `.claude/skills`: swiftui-specialist, swiftui-whats-new-27, app-intents-specialist, app-intents-whats-new-27, modernize-tests, xctrace, device-interaction, the three accessibility skills, translation and translation-coordinator.

As of 2026-11-28, Xcode 27.2 (27B52), the export holds more than the list above (adopt-c-bounds-safety, app-resizability, audit-xcode-security-settings, building-document-based-swiftui-applications). They stay on disk, unlinked. Link one by name when the app needs it: `sh "$SKILL_DIR/scripts/apple-skills.sh" app-resizability`.

A run with an unchanged build prints `exported skills already match` and only repairs links. After an Xcode update the stamp differs and the script exports again; `--force` exports regardless. Commit `.agents/skills` so CI and other machines see the same snapshot.

## This pack

```bash
npx skills add thulolab/skills -y
```

This installs every `thulolab-*` skill into `.agents/skills` and links them for Claude Code. The repo is private: the command needs GitHub access through `gh auth login` or an SSH key. It was not run against the published repo; the pack layout was proven with a local path source (`npx skills add /path/to/skills --skill thulolab-guardrails -y`), which found the skill under its bucket folder.

## Optional, if installed

These globally installed skills are called by name when present. Setup never copies them. It reports which are present in `~/.claude/skills` or the plugin list, and prints the install hint when one is missing.

| Skill | Called from | What it is for | When missing |
|---|---|---|---|
| `write-swift` | thulolab-verify (SKILL.md step 2, TEST-RUNS.md) | Swift test style | skip; `modernize-tests` (Apple, from the Xcode export) covers XCTest moves |
| `superwall-framework` | thulolab-apple-ecosystem (SKILL.md, COMMERCE.md), thulolab-swiftui FRAMEWORKS-APP.md | building Superwall surfaces: paywalls, onboarding, offers, as React code | read Superwall's docs link instead |
| `superwall` | the same files | account and CLI tasks: apps, products, entitlements, campaigns, analytics | use the `superwall` CLI help |
| `ios-aso-copilot` | thulolab-aso (SKILL.md, PHASE-3, PHASE-5, scaffold config.md) | rank ledger, collect, export, due and judge scripts | tell the owner and skip the steps that need its scripts |

Apple skills that live in the Xcode plugin and not in the plain export are called when the skill list shows them: `app-resizability` (thulolab-swiftui LAYOUT-AND-DUO.md), `audit-xcode-security-settings` (FRAMEWORKS-AI-SYSTEM.md) and the three accessibility audit skills (ACCESSIBILITY-L10N.md).

Machine tools the pack mentions and setup does not install: `simslim` (the owner's machine setup, see thulolab-verify SIMULATORS.md), `xcslot` (thulolab-verify XCSLOT.md) and `asc` (thulolab-ship).

Pinned third party: the ai-marks service is guillaumemeyer/watermarks-remover tag v0.7.0, commit 321d93d2efd6a8b26915c5eb5193d9d1701e2c4b, image ghcr.io/guillaumemeyer/watermarks-remover:v0.7.0. Details are in thulolab-ai-marks INSTALL.md.

## Done

- `jq -r '.skills | keys[]' skills-lock.json` lists every name from the first two commands and the thulolab skills.
- `.agents/skills/.xcode-build` matches `xcodebuild -version`.
- This loop prints nothing:

```bash
for link in .claude/skills/*; do [ -f "$link/SKILL.md" ] || echo "broken: $link"; done
```

## Refresh

`npx skills update` skips skills added upstream after the first `add`. Re-run the `add` commands above to pick those up. Re-run the Apple script after `xcodebuild -version` changes.
