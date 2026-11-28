# Git merge tools: git pr, git stack, gwrm

The studio merges by rebase and fast-forward, never by merge commit or squash. Three commands do it. The pack ships portable copies in `skills/engineering/thulolab-setup/assets/bin/`, and `thulolab-setup` step 4b installs them into `~/.local/bin`. The originals live in the owner's dotfiles (`~/.config/git/bin/git-pr`, `~/.config/git/bin/git-stack`, and the `gwrm` zsh function in `~/.config/zsh/.functions`). When they change, re-port and update this file; `sh scripts/check-git-tools-drift.sh` reports the drift.

The agent prints these commands and stops. Merging is the owner's step (see [HANDBACK.md](HANDBACK.md)).

## Differences from the originals

- Comments are gone, so the long header of `git-stack` lives in this file and in `git-stack-usage.sh`, which prints the same text as before.
- Messages that held an em dash now use a colon, for example `gwrm: skipping 'x': main worktree`.
- `gwrm` is a standalone script. A script cannot change the caller's directory, so it refuses when you stand inside the worktree it would remove, prints the `cd` command to run, and exits 1. The zsh function moved you to the main worktree on its own.
- Everything else, including exit codes, prompts and flags, matches the originals.
## git pr

`git pr merge <number>... [--dry]` and `git pr sync <number>... [--dry]`. It stands in for `gh pr merge --rebase`.

Steps for one PR, in order:

1. `gh pr view` reads the head and base branch names. The PR must be OPEN and come from the same repo, not a fork.
2. `git fetch origin`.
3. Rebase the head onto `origin/<base>`. A missing local head is created from `origin/<head>`. A local head behind origin is brought up first. A local head that diverged from origin stops the run. A branch checked out in another worktree is rebased inside that worktree.
4. Push the head with `--force-with-lease`.
5. `merge` only: push `<head>:<base>` as a plain push. GitHub marks the PR merged because its head is now inside its base. If the base moved since step 3, git rejects the push, nothing is forced, and you run it again.
6. `merge` only: move the local base to `origin/<base>` (fast-forward only), and switch off the merged branch if you stood on it.

`sync` stops after step 4. Several numbers run one at a time in the order given and stop at the first failure, naming what finished and what did not. `--dry` prints the git commands and changes nothing. The remote branch and the local worktree stay; `gwrm` and `git branch -d` clean up.

Needs `gh`, signed in, and push access to the base branch.

## git stack

Works on a linear stack: every branch tip sits on one line between the base and the top branch. `top` defaults to the current branch. `B` defaults to `origin/<default branch>` (run `git remote set-head origin -a` once when it is unset).

| Subcommand | What it does |
|---|---|
| `ls [top]` | Lists the branches on the stack, bottom to top. |
| `rebase [top] [--onto B]` | Rebases every branch on the line onto B in one pass (`git rebase --update-refs`). Needs a clean tree. On a conflict it stops, pushes nothing, and prints a report. |
| `rebase --continue` / `--abort` | Finish after resolving, or put every branch back exactly where it was. `rerere` replays resolutions you made before. |
| `push [top]` | `--force-with-lease` push of each stack branch by name. It refuses to push the base branch. |
| `sync [top] [--onto B]` | `rebase`, then `push`. |
| `land [top] BASE [--yes]` | Fast-forwards BASE and every branch between it and top to top's commit, and pushes them. GitHub marks each PR merged. |
| `land [top] BASE --dry` | Prints the merge order and stops. |
| `merge [top] [--yes]` | Finds the `gh stack` that holds top, runs `gh stack checkout` and `gh stack sync`, checks that every open layer equals origin, then lands it on the stack's trunk. |
| `merge [top] --dry` | Prints the trunk, the steps and the merge order. Checks out, syncs and pushes nothing. |

How landing works. A PR is merged the moment its head commit is inside its base, so fast-forwarding each lower branch to the top's commit lands the whole run at once: no merge commits, no squash. `land` refuses unless BASE is an ancestor of top, and asks before pushing (`--yes` skips the question). It works top-down: the branch just under top first, then each one below, BASE last. The PRs close highest first, and an interrupted land leaves the upper PRs merged with BASE untouched. Landing on the integration branch bypasses required checks and merge queues, so use it only where a plain push to that branch is the team's real merge path.

How `merge` runs. It works from anywhere in the repo, on any branch, in any worktree, dirty or not. Only a worktree that holds top must be clean. It works in that worktree, or in a temporary worktree with hooks off when none holds top, and removes the temporary one after. The trunk comes from `gh stack view --json`, never from origin/HEAD. `--dry` replays the stack onto the trunk in memory first and previews any conflict the sync would hit. Needs `gh` with the `gh stack` extension, and `jq`.

Failure reports. Every stop prints a block between `===== git stack: ... =====` lines: the worktree, the branch and commit, the conflicting files, git's CONFLICT messages, the text between the markers with line numbers, the trunk commits that touched each file, and the exact commands to resolve or give up. A failed sync is replayed in memory to find the layer and commit that conflict. A stopped land says which PRs already merged and which did not.

Files. `git-stack` is the entry point. It finds its sibling files from its own real path, following symlinks: `git-stack-usage.sh` (the usage text), `git-stack-report.sh` (conflict and failure reports), `git-stack-land.sh` (land and merge). Keep the four together.

## gwrm

`gwrm [-f] [--stale] [<branch>]`

- `gwrm <branch>` removes the worktree that holds the branch. It asks `[y/N]` first unless `-f` is given. With `-f` it also removes a worktree that has uncommitted changes (`git worktree remove --force`). It never deletes the branch.
- `gwrm --stale` removes every worktree that is safe to delete, without asking: no uncommitted changes, and the branch is merged into the default branch or has a merged PR on GitHub (through `gh`). It skips the main worktree, detached worktrees and anything unmerged, and prints one line per skip and a final `removed N, skipped M`. It takes no branch argument. `-f` makes the removal use `--force`.
- The default branch is what the remote says HEAD is now (`git ls-remote --symref origin HEAD`), then the cached `origin/HEAD`, then `main` or `master`.
- Inside the worktree to remove: `gwrm` refuses before asking and prints `cd <main worktree>`. Run that, then run `gwrm` again. Under `--stale` it skips only that worktree and carries on.
- Exit codes: 0 done, 1 refused or failed.

On the owner's machine the zsh function wins over the script in an interactive zsh shell, and `command -v gwrm` does not see a function from a script. The installer therefore offers `gwrm` there. The owner answers no.
