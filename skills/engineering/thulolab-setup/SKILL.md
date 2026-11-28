---
name: thulolab-setup
description: "Set up this repo for the thulolab skill pack: interview, guards, upstream skills, XcodeGen, argent and marketing scaffold."
disable-model-invocation: true
---

# Set up a thulolab repo

Run once per repo, and again after an Xcode or pack update. Every step is idempotent. Explore first, ask one question at a time with the recommendation first, confirm, then write. `SKILL_DIR` is the folder holding this file. Run commands from the repo root.

## 1. Explore

```bash
git rev-parse --show-toplevel
git branch --show-current
git status --short
git config --get core.hooksPath
ls .git/hooks | grep -v '\.sample$'
ls project.yml Package.swift package.json AGENTS.md CLAUDE.md CONTEXT.md skills-lock.json .gitattributes 2>/dev/null
grep -A2 deploymentTarget project.yml
grep -c 'filter=lfs' .gitattributes
git ls-files '*.swift' | wc -l
git ls-files '*.ts' '*.tsx' | wc -l
```

An app with Swift sources or a `project.yml` is existing. An empty repo is new. Then branch off the default branch: `git fetch origin`, then `git switch -c feat/thulolab-setup origin/<default>`, where `git symbolic-ref --short refs/remotes/origin/HEAD` names the default. When the checkout holds uncommitted work, ask before switching.

Done when you can state: new or existing; Swift and TypeScript file counts; the deployment target; whether git-lfs is in use; each existing hook and the `core.hooksPath` value; which of AGENTS.md, CLAUDE.md, CONTEXT.md and skills-lock.json exist; and the branch is `feat/thulolab-setup`.

## 2. Interview

Ask the questions in [INTERVIEW.md](INTERVIEW.md) in order, one per message. Each carries your recommendation first, the reason in one plain sentence and a concrete case. For targets, call the Skill tool with `thulolab-apple-ecosystem`, section 2, and recommend every row that fits.

Done when every question has a recorded answer, and each answer is read back to the owner for a yes.

## 3. Install the guards

```bash
sh "$SKILL_DIR/scripts/install.sh" --ratchet
```

Pick the flags from the answers: `--ratchet` for an existing app (recommended), `--strict` for a new one, `--ts` when TypeScript is present, `--floor X.Y` to override the project.yml floor, `--dry-run` to preview. The script prints each change. What it writes, and how it layers with the global git hook, is in [INSTALL.md](INSTALL.md).

With `--ts`, install the ESLint dev dependencies listed in the guardrails TS-BANS.md before the first commit: the pre-commit check exits 2 with `node_modules/.bin/eslint is missing` until they exist, and `--ratchet` needs ESLint to count. Rerun it after the install; it picks up where it stopped.

Done when it exits 0 and a second run prints `no changes`.

## 4. Install upstream skills

Run the commands in [UPSTREAM.md](UPSTREAM.md): Matt's skills, pstack, Apple's export plus plugin skills, and this pack.

Done when `skills-lock.json` lists every skill from the first two commands, `.agents/skills/.xcode-build` holds the `xcodebuild -version` output, and every link in `.claude/skills` resolves to a `SKILL.md`.

## 4b. Install the git merge tools

`git pr`, `git stack` and `gwrm` hand a PR back to the owner (reference in the `thulolab-verify` skill, GIT-TOOLS.md). Another machine may lack them, so the pack carries copies.

```bash
sh "$SKILL_DIR/scripts/install-git-tools.sh" --dry-run
```

Read the plan back to the owner and ask once for a yes. A tool that `command -v` already finds is skipped. `gwrm` is a zsh function on the owner's machine and `command -v` cannot see it from a script, so the plan offers it: the owner says no there. On yes:

```bash
sh "$SKILL_DIR/scripts/install-git-tools.sh" --yes
```

It copies into `~/.local/bin` (created if missing) and keeps `git-stack` with its three `git-stack-*.sh` files. It warns when `~/.local/bin` is not on `PATH`. A different file already in `~/.local/bin` is never replaced unless the owner agrees separately and you pass `--overwrite`. A rerun prints `up to date`.

Done when each of `git-pr`, `git-stack`, `gwrm` is either printed by `command -v` or the owner declined it, and a second run installs nothing.

## 5. Argent

```bash
command -v argent >/dev/null 2>&1 || { npm i -g @swmansion/argent@latest && argent init -y; }
argent doctor
mkdir -p .argent/e2e
touch .argent/e2e/.gitkeep
```

`install.sh` already ignored `.argent/recordings/` and `.argent/e2e-artifacts/`. The YAML tests in `.argent/e2e` are committed. Baselines are committed only after the owner reviews them. Ask before `argent config set recordings.directory ~/Movies/argent`: it is machine-wide, and it keeps videos out of repos.

Done when `argent doctor` exits 0, `.gitignore` holds both argent lines, and `.argent/e2e` is not ignored (`git check-ignore .argent/e2e/.gitkeep` prints nothing).

## 6. XcodeGen

Follow [XCODEGEN.md](XCODEGEN.md): a new app starts from `assets/project.yml`; an existing app gains the pre-build phase.

Done when `xcodegen generate` succeeds, `xcodebuild` builds the scheme, and a planted comment shows as a `file:line: error:` row in the build output.

## 7. Build slots

xcslot reuses build data across worktrees (details in the `thulolab-verify` skill, XCSLOT.md).

```bash
command -v xcslot >/dev/null 2>&1 || brew install ertembiyik/tap/xcslot
xcslot doctor
```

For an XcodeGen app, write `.xcslot.json` so each slot regenerates the project (xcslot's docs, configuration.md, give this shape):

```json
{
  "prepare": [
    { "name": "xcodegen", "run": ["xcodegen", "generate"], "inputs": ["project.yml"], "outputs": ["*.xcodeproj"] }
  ]
}
```

The Claude plugin adds a hook that rewrites every bare `xcodebuild` into `xcslot xcodebuild`. That is a machine-wide behaviour change, so ask the owner, recommend yes, and print the line for them to type, since a plugin install is a Claude Code command: `/plugin install xcslot --marketplace ertembiyik/xcslot`. `XCSLOT_HOOK=0` turns the hook off. When the owner says no, add one line to AGENTS.md: build through `xcslot xcodebuild`.

Done when `xcslot doctor` exits 0 and, for XcodeGen, `.xcslot.json` exists.

## 8. Simulator for this worktree

One named simulator per worktree, created now so verification has a UDID (rules in `thulolab-verify`, SIMULATORS.md). The name is `<app>-<slug>`, the slug being the worktree folder name.

```bash
xcrun simctl list devicetypes
xcrun simctl list runtimes
UDID=$(xcrun simctl create "<app>-<slug>" "<devicetype-id>" "<runtime-id>")
mkdir -p .logs
echo "$UDID" > .logs/sim.udid
command -v simslim >/dev/null 2>&1 && simslim on "$UDID" --profile "$HOME/.config/simslim/agents.json"
argent run boot-device --udid "$UDID" --headless
```

Pick the newest iPhone device type and the newest iOS runtime from the two lists. At 2 simulators booted machine-wide, stop and ask the owner before booting.

Done when `argent run list-devices` shows the UDID booted and `.logs/sim.udid` holds it.

## 9. Marketing scaffold

```bash
[ -e marketing ] || cp -R .agents/skills/thulolab-aso/assets/marketing-scaffold marketing
```

Fill `marketing/config.md` from the interview: Bundle ID, Brand in name, Shipped locales. Leave every other `TODO` for `thulolab-aso`. When the repo has generated media folders, write `.claude/clean-marks.json` as `{"dirs": ["marketing/assets", "store/screenshots"]}` with the folders that exist, so the plugin cleans them (call the Skill tool with `thulolab-ai-marks`).

Done when `marketing/config.md` has no `TODO` on the three lines above.

## 10. Repo docs

Seed the two docs from `assets/AGENTS.md` and `assets/CONTEXT.md`, replacing `{{APP}}`, `{{CONSENT}}`, `{{BRAND}}` and `{{LOCALES}}` with the answers.

- No AGENTS.md: write it as a plain file. The studio keeps no CLAUDE.md.
- AGENTS.md exists: add the pointer list as a `## thulolab skills` section at the end. Edit in place on a rerun.
- A CLAUDE.md exists (file or symlink): recommend moving its content into AGENTS.md and deleting CLAUDE.md. Show the exact path and wait for the owner's yes before deleting. If they decline, add the section to AGENTS.md anyway and leave CLAUDE.md as it is.
- CONTEXT.md exists: leave it, and add only the three decisions.

AGENTS.md holds navigation pointers only. Rules stay in the skills.

Done when AGENTS.md is a plain file (`test -f AGENTS.md && test ! -L AGENTS.md`) holding the `## thulolab skills` section, CLAUDE.md is gone or the owner chose to keep it, and CONTEXT.md holds the three decisions.

## 11. Verify

```bash
sh "$SKILL_DIR/scripts/verify.sh" --ratchet
```

Pass the same flags as step 3. It proves, with fixtures that never touch the working tree: a second install changes nothing, `thulolab-check --all` passes, `git hook run pre-commit` fails on a staged comment and passes on a clean file, `commit-msg` rejects an AI Co-Authored-By line, the CI workflow exists and the plugin is enabled. It needs an empty index. Add [VERIFY.md](VERIFY.md) checks for a TypeScript repo or one with git-lfs.

Done when every line prints `ok` and it exits 0.

## 12. Hand back

Stage explicit paths and commit on `feat/thulolab-setup`, then push it:

```bash
git add .thulolab .githooks .github/workflows/thulolab-check.yml .claude/settings.json .gitignore AGENTS.md CONTEXT.md skills-lock.json .agents/skills .claude/skills .argent/e2e marketing project.yml .xcslot.json .claude/clean-marks.json
git status --short
```

Drop paths that do not exist, and add `eslint.config.mjs`, `package.json` and `package-lock.json` for a TypeScript repo, and `node_modules/` to `.gitignore`. Open a plain PR with `gh pr create`. Report: the answers, what each step changed, the verify output, the `.thulolab/VERSION` line, and the hand-back lines from `thulolab-verify` HANDBACK.md (`git pr merge <N>`, then `gwrm` and `git branch -d`). Never merge.
