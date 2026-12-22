# What install.sh writes

`scripts/install.sh` is POSIX sh. It finds the target repo from the working directory (or `--repo DIR`), finds `thulolab-guardrails` next to `thulolab-setup`, and refuses to run inside the skill pack. It prints every change and ends with `no changes` when nothing moved.

| Flag | Effect |
|---|---|
| `--ratchet` | Config `ratchet` points at `.thulolab/baseline.json`; runs `thulolab-ratchet --init` when there is no baseline. |
| `--strict` | Config `ratchet` is `null`. The default. |
| `--ts` | Adds `ts` to `languages` (`python` and `shell` are always on), copies `eslint.config.mjs` into `.thulolab/`, and writes a root `eslint.config.mjs` that re-exports it when the repo has none. |
| `--instructions` | Installs only `thulolab-instructions` and its workflow, for a repo without the other checks. |
| `--floor X.Y` | Sets `iosFloor` instead of reading `project.yml`. Without a `project.yml` the floor is 27.0. |
| `--repo DIR` | Target repo instead of the working directory. |
| `--dry-run` | Prints what it would write and writes nothing. |

The config is written only when absent. Edit `.thulolab/config.json` by hand afterwards; the flags never overwrite it.

## Files

| Path | Content |
|---|---|
| `.thulolab/bin/thulolab-check`, `thulolab-ratchet`, `thulolab-instructions` | The checks, copied from `thulolab-guardrails`. |
| `.thulolab/sgconfig.yml`, `.thulolab/rules/` | The ast-grep rules. A rule the pack removed is removed here. |
| `.thulolab/VERSION` | `thulolab-guardrails` plus a 12 character hash of the installed sources. It changes only when the sources change. |
| `.thulolab/config.json` | `iosFloor`, `languages`, `exempt`, `ratchet`. |
| `.githooks/pre-commit` | `thulolab-check --staged`, `thulolab-instructions --tracked`, then each executable in `pre-commit.d/`. |
| `.githooks/commit-msg` | Rejects a Co-Authored-By line naming an AI tool, a Generated with line and the robot emoji, then runs `commit-msg.d/`. |
| `.githooks/pre-push` | Runs `git lfs pre-push` when the repo uses LFS, then each executable in `pre-push.d/`. Stdin is read once and replayed to each. |
| `.githooks/post-checkout`, `post-commit`, `post-merge` | LFS stubs, written only when LFS is in use or an existing hook of that name was kept. |
| `.github/workflows/thulolab-check.yml` | Ubuntu job: installs `@ast-grep/cli` and `jq`, runs `thulolab-check --all` and `thulolab-instructions --tracked`. For TypeScript it runs `npm ci` when `package-lock.json` exists. A workflow with steps of its own is left alone, and `thulolab-instructions.yml` is added beside it. |
| `.claude/settings.json` | Merged with `jq`: `extraKnownMarketplaces.thulolab` (github `thulolab/skills`) and `enabledPlugins["thulolab@thulolab"]`. Existing keys win. |
| `.gitignore` | `.logs/`, `.scratch/`, `.argent/recordings/`, `.argent/e2e-artifacts/`, each added once. |

`git config core.hooksPath .githooks` is set in the repo config.

## Existing hooks

Hooks found in `.git/hooks` (or in an earlier `core.hooksPath`) are copied once to `.githooks/<hook>.d/50-existing`, so they keep running after the check. A hook that is only an LFS stub is skipped. A `.githooks/<hook>` that is not ours moves to the same place before ours is written. Any other hook name is copied to `.githooks/<name>`. Add your own scripts to the `.d` folders; the files in them are executable and named so they sort.

## Layers

| Layer | Binds | Catches |
|---|---|---|
| `.githooks` | every agent and human, until `--no-verify` | staged comments, bans, file budget, AI attribution |
| Xcode pre-build phase | every build | the same checks, as build errors ([XCODEGEN.md](XCODEGEN.md)) |
| CI workflow | everyone | the same checks over the whole tree, including `--no-verify` commits |
| `thulolab` Claude plugin | Claude Code only | the check on each edited file, media metadata cleaning, and blocks on `--no-verify`, `gh pr merge`, `git pr merge`, `git stack merge`, `git add -A`, `git add .` and `git commit -a` |
| Global `~/.claude/hooks/block-dangerous-git.sh` | the owner's Claude Code | stash, reset, `checkout --`, `branch -D`, merge, force push, commits on main |

The last row is the owner's personal hook and lives in the dotfiles. The plugin does not repeat it.

The plugin comes from `.claude/settings.json`. Check at use time how Claude Code asks to trust the marketplace and install the plugin (Claude Code settings reference, `extraKnownMarketplaces` and `enabledPlugins`). It carries the media cleaner for `thulolab-ai-marks`, so do not also wire that skill's own `PostToolUse` hook: both would fire.

`git-stack` runs its merge worktree with hooks off on purpose. That is a merge, not authoring.

## Updating

Run `install.sh` again after the pack changes. Files that differ are overwritten and reported as `updated`. Commit the result.
