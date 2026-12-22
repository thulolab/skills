# Hand back

Merging and worktree cleanup are the owner's steps. The agent prints the exact command and stops. These commands ship with the pack (see [GIT-TOOLS.md](GIT-TOOLS.md)) and `thulolab-setup` installs them into `~/.local/bin`. Check they exist with `command -v git-pr git-stack gwrm` before naming them. When one is missing, run `.agents/skills/thulolab-setup/scripts/install-git-tools.sh`; it asks the owner before copying anything.

## One PR: git pr merge

```sh
git pr merge <N> [<M> ...]
```

Rebases the PR branch onto its base, pushes it with `--force-with-lease`, then fast-forwards the base to it. GitHub marks the PR merged because its head is now in the base. No merge commit and no squash, so history lands exactly as reviewed. Several numbers run in order and stop at the first failure. `--dry` previews. `git pr sync <N>` does only the rebase and push.

Use it for every single PR. It replaces `gh pr merge`, which the thulolab plugin blocks.

## A stack: git stack merge

```sh
gh stack sync
git stack merge <top-branch> -y
```

Before handing it back: run `gh stack checkout <stack>` if the stack is not checked out, run `gh stack sync`, and confirm every layer matches its remote. `git stack merge` then lands the whole stack top-down by fast-forwards. `--dry` prints the trunk and the merge order and changes nothing.

Use it for any branch cut from a non-default base that went up as a `gh stack`.

## After the merge: gwrm

```sh
gwrm <branch>
git branch -d <branch>
```

`gwrm` removes the worktree that holds `<branch>`, asking first. Inside that worktree it refuses and prints the `cd` command to run first. `gwrm --stale` removes every worktree whose branch has merged. `git pr merge` leaves the remote branch and the local worktree alone, so this is the cleanup.

## What the agent writes at the end

- The PR URL, or the stack's top branch, after this exits 0:

  ```sh
  .agents/skills/thulolab-verify/scripts/check-handback.sh <N>
  ```

  It fails on uncommitted files, work not pushed, a conflict, a failing or running check, a PR body with a tool's hint line, a dash or an AI credit, and, when Swift changed in a repo with a smoke suite, on smoke passes missing or older than the last commit.
- The one merge command above that fits, with the real numbers or branch.
- The `gwrm` and `git branch -d` lines for every worktree and branch the work created.

Done when those lines are in the final message and the agent has run none of them.
