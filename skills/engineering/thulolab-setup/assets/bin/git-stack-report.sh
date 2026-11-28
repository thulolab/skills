report_conflict() {
  local gp head_name onto
  gp=$(git rev-parse --git-path rebase-merge)
  {
    printf '\n===== git stack: REBASE CONFLICT =====\n'
    printf 'Nothing was pushed. Every stack branch is still where it was until the rebase completes.\n'
    printf 'worktree:    %s\n' "$(git rev-parse --show-toplevel)"
    if [ -f "$gp/head-name" ]; then head_name=$(sed 's#^refs/heads/##' "$gp/head-name"); printf 'rebasing:    %s\n' "$head_name"; fi
    if [ -f "$gp/onto" ]; then onto=$(cat "$gp/onto"); printf 'onto:        %s\n' "$(git log -1 --format='%h %s' "$onto")"; fi
    if git rev-parse -q --verify REBASE_HEAD >/dev/null; then
      printf 'stopped at:  %s\n' "$(git log -1 --format='%h %s' REBASE_HEAD)"
      printf '             (the commit being replayed; its own change is the "theirs" side)\n'
    fi
    if [ -f "$gp/msgnum" ] && [ -f "$gp/end" ]; then printf 'progress:    commit %s of %s\n' "$(cat "$gp/msgnum")" "$(cat "$gp/end")"; fi
    printf '\nconflicting files:\n'
    git diff --name-only --diff-filter=U | sed 's/^/  /'
    printf '\ngit status --short:\n'
    git status --short | sed 's/^/  /'
    printf '\nconflict hunks (git diff of the unmerged files, markers included):\n'
    git --no-pager diff --diff-filter=U || true
    printf '\nto resolve:\n'
    printf '  edit the files above, then:  git add <files> && git stack rebase --continue\n'
    printf '  or give up:                  git stack rebase --abort\n'
    printf '===== end of conflict report =====\n'
  } >&2
  exit 1
}

conflicted_regions() {
  awk '/^<<<<<<< /{on=1} on{printf "  %5d  %s\n", NR, $0} /^>>>>>>> /{on=0; print "  -----"}'
}

replay_conflicts() {
  local trunk=$1; shift
  local new old b c out tree status files f
  cd "$(git rev-parse --show-toplevel)"
  new=$(git rev-parse "origin/$trunk")
  old=$(git merge-base "origin/$trunk" "$1")
  for b in "$@"; do
    for c in $(git rev-list --reverse --no-merges "$old..$b"); do
      status=0
      out=$(git merge-tree --write-tree --name-only --messages --merge-base="$c^" "$new" "$c") || status=$?
      tree=$(printf '%s\n' "$out" | head -n 1)
      if [ "$status" = 1 ]; then
        files=$(printf '%s\n' "$out" | sed -n '2,/^$/p' | sed '/^$/d')
        printf '\nreplaying the stack onto origin/%s conflicts:\n' "$trunk"
        printf '  layer:   %s\n' "$b"
        printf '  commit:  %s\n' "$(git log -1 --format='%h %s' "$c")"
        printf '\nconflicting files:\n'
        printf '%s\n' "$files" | sed 's/^/  /'
        printf '\ngit merge-tree messages:\n'
        printf '%s\n' "$out" | sed '1,/^$/d' | sed 's/^/  /'
        for f in $files; do
          printf '\n%s (with conflict markers; first side = origin/%s plus the layers below, last side = %s):\n' "$f" "$trunk" "$(git rev-parse --short "$c")"
          git cat-file -p "$tree:$f" 2>/dev/null | conflicted_regions || printf '  (no text: a delete, rename or binary conflict; see the messages above)\n'
          printf '  commits on origin/%s since the stack forked that touch it:\n' "$trunk"
          git log --format='    %h %s' "$(git merge-base "origin/$trunk" "$1")..origin/$trunk" -- "$f" | head -n 20
        done
        return 1
      elif [ "$status" != 0 ]; then
        printf '\ngit merge-tree failed on %s (exit %s); cannot locate the conflict.\n' "$(git rev-parse --short "$c")" "$status"
        return 2
      fi
      new=$(git commit-tree "$tree" -p "$new" -m replay)
    done
    old=$b
  done
  return 0
}

resolve_hint() {
  printf '\nto resolve, in %s:\n' "$1"
  printf '  gh stack rebase                  rebase the stack interactively, fixing each conflict\n'
  printf '  (or) git stack rebase %s --onto origin/%s\n' "$3" "$2"
  printf '  then run git stack merge %s again\n' "$3"
}

report_sync_failure() {
  local trunk=$1 log=$2 found=0; shift 2
  {
    printf '\n===== git stack: gh stack sync FAILED =====\n'
    printf 'gh stack sync restores every branch when it gives up, so nothing moved and nothing was pushed.\n'
    printf 'worktree:  %s\n' "$(git rev-parse --show-toplevel)"
    printf 'trunk:     origin/%s at %s\n' "$trunk" "$(git log -1 --format='%h %s' "origin/$trunk")"
    if [ -n "$log" ] && [ -s "$log" ]; then
      printf '\nlast lines gh stack sync printed:\n'
      tail -n 40 "$log" | sed 's/^/  | /'
    fi
    replay_conflicts "$trunk" "$@" || found=$?
    if [ "$found" = 0 ]; then
      printf '\nthe stack replays onto origin/%s with no conflict, so the sync failed for another reason: read its output above.\n' "$trunk"
      printf 'common causes: the local and GitHub stacks diverged (sync prompts only in a terminal), a push was rejected, or gh lost auth.\n'
    fi
    resolve_hint "$(git rev-parse --show-toplevel)" "$trunk" "${*: -1}"
    printf '===== end of sync failure report =====\n'
  } >&2
}
