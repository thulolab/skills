git_stack_usage() {
  cat <<'EOF'
git stack: rebase and push a linear stack of branches as one unit.

  git stack ls     [top]            branches on the stack, bottom → top
  git stack rebase [top] [--onto B] rebase every branch on the line onto B
  git stack rebase --continue|--abort
  git stack push   [top]            force-with-lease each stack branch, by name
  git stack sync   [top] [--onto B] rebase, then push
  git stack land   [top] BASE [--yes] fast-forward BASE and every branch
                                    between it and top to top's commit, and
                                    push them: GitHub marks each PR merged
  git stack land   [top] BASE --dry print that merge order and stop
  git stack merge  [top] [--yes]    the gh stack that holds top: gh stack
                                    checkout, gh stack sync, check every
                                    layer matches origin, then land it on
                                    the stack's trunk (git pr merge, for a
                                    whole stack)
  git stack merge  [top] --dry      print the trunk, the steps and the merge
                                    order; checks out, syncs and pushes nothing

`top` defaults to the current branch. `B` defaults to origin/<default branch>
(origin/HEAD; run `git remote set-head origin -a` once if unset).

How it works: every branch tip in a stack sits on one linear line between the
base and the top, so `git rebase --update-refs` from the top moves all of them
in one pass. Pushing is one `--force-with-lease` per branch, by name: never a
tool that pushes the integration branch too.

Landing: a PR is marked merged the moment its head commit is contained in
its base, so fast-forwarding each lower branch to the top's commit lands the
whole run at once: no merge commits, no squash, the history exactly as
reviewed. `land` refuses unless BASE is an ancestor of top (a true
fast-forward) and asks before pushing. It works top-down: the branch just
under top first, then each one below it, BASE last: so the PRs close
highest-first, and an interrupted land leaves the upper PRs merged with BASE
untouched. Landing on the integration branch bypasses required checks and
merge queues, so only do it where a plain push to that branch is the team's
actual merge path.

Merging: run `merge` from anywhere in the repo, on any branch, in any
worktree, dirty or not; only a worktree that holds top must be clean. It
works there, or, when no worktree holds top, in a temporary worktree with
hooks off that is removed after, so your checkout is never touched.
`gh stack sync` rebases the stack onto its trunk and pushes it atomically;
merge then refuses unless every open layer equals origin, and lands with the
same top-down fast-forwards and confirmation as `land`. The trunk comes from
gh stack (`gh stack view --json`), never origin/HEAD. `--dry` replays the
stack onto the trunk in memory first and previews any conflict the sync
would hit.

Failure reports, written for whoever has to fix it (a person or an agent):
every stop prints a block between `===== git stack: ... =====` lines with
the worktree, the branch and commit, the conflicting files, git's CONFLICT
messages, the text between the markers with line numbers, the trunk commits
that touched each file, and the exact commands to resolve or give up. A
failed sync is replayed in memory to find the layer and commit that
conflict; a stopped land says which PRs already merged and which did not.

Conflicts: the rebase STOPS mid-way, nothing is pushed, and the stack refs are
untouched until the rebase completes (git restores them on --abort). Resolve,
`git add`, then `git stack rebase --continue`; or `git stack rebase --abort`
to put every branch back exactly where it was. rerere replays a resolution
you have made before, so the same conflict is not resolved twice.
EOF
}
