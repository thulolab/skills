open_prs() {
  command -v gh >/dev/null 2>&1 || return 0
  gh pr list --state open --limit 200 --json number,headRefName \
    --jq '.[] | "\(.headRefName) \(.number)"' 2>/dev/null || true
}

land_plan() {
  local top=$1 base=$2; shift 2
  local chain="$*" prs upper lower n step w1=0 w2=0
  upper=$top
  for lower in $chain; do
    if [ ${#lower} -gt "$w1" ]; then w1=${#lower}; fi
    if [ ${#upper} -gt "$w2" ]; then w2=${#upper}; fi
    upper=$lower
  done
  prs=$(open_prs)
  printf 'landing %s onto %s (%s). merge order, highest first:\n' \
    "$top" "$base" "$(git rev-parse --short "$top")"
  upper=$top; step=0
  for lower in $chain; do
    step=$((step + 1))
    n=$(printf '%s\n' "$prs" | awk -v h="$upper" '$1 == h { print $2; exit }')
    if [ -n "$n" ]; then
      printf '  %d. push %-*s  fast-forwarded to %-*s  → closes #%s\n' \
        "$step" "$w1" "$lower" "$w2" "$upper" "$n"
    else
      printf '  %d. push %-*s  fast-forwarded to %s\n' \
        "$step" "$w1" "$lower" "$upper"
    fi
    upper=$lower
  done
  [ -n "$prs" ] || printf '%s\n' \
    "  (no PR numbers here: each push marks the PR whose head is the branch on the right as MERGED.)"
}

cmd_land() {
  local top="" base="" yes=0 dry=0 arg
  while [ $# -gt 0 ]; do
    arg=$1; shift
    case $arg in
      --yes|-y) yes=1 ;;
      --dry|--dry-run|-n) dry=1 ;;
      -*) die "unknown flag $arg" ;;
      *) if [ -z "$top" ]; then top=$arg; elif [ -z "$base" ]; then base=$arg; else die "too many arguments"; fi ;;
    esac
  done
  if [ -n "$top" ] && [ -z "$base" ]; then base=$top; top=$(git branch --show-current); fi
  [ -n "$base" ] || die "usage: git stack land [top] BASE [--yes|--dry]"
  base=${base#origin/}
  rebase_in_progress && die "a rebase is in progress: finish it first"
  [ "$dry" = 1 ] || [ -z "$(git status --porcelain)" ] || die "working tree is not clean"
  git rev-parse -q --verify "refs/heads/$top" >/dev/null || die "no local branch $top"
  git rev-parse -q --verify "refs/heads/$base" >/dev/null || die "no local branch $base"
  git fetch -q origin
  git merge-base --is-ancestor "$base" "$top" ||
    die "$base is not an ancestor of $top: rebase the stack onto it first (git stack rebase $top --onto $base)"
  if git rev-parse -q --verify "refs/remotes/origin/$base" >/dev/null &&
     ! git merge-base --is-ancestor "origin/$base" "$top"; then
    die "origin/$base has commits $top does not: rebase onto origin/$base first"
  fi
  local between chain
  between=$(stack_branches "$top" "$base" | grep -vx "$top" || true)
  chain=$(printf '%s\n' "$base" $between | sed '1!G;h;$!d')
  land_plan "$top" "$base" $chain
  if [ "$dry" = 1 ]; then
    printf 'dry run: nothing was pushed.\n'
    return
  fi
  if [ "$yes" != 1 ]; then
    printf 'continue? [y/N] '; read -r ans
    [ "$ans" = y ] || [ "$ans" = Y ] || die "aborted: nothing changed"
  fi
  local upper lower landed=""
  upper=$top
  for lower in $chain; do
    if ! ff_local_branch "$lower" "$upper" || ! git push origin "$lower"; then
      {
        printf '\n===== git stack: LAND STOPPED =====\n'
        printf 'failed at: fast-forwarding %s to %s (%s) and pushing it.\n' "$lower" "$upper" "$(git rev-parse --short "$upper")"
        printf 'already pushed, so their PRs are merged:%s\n' "${landed:- none}"
        printf 'not pushed: %s and every branch below it, so origin/%s is unchanged.\n' "$lower" "$base"
        printf 'local %s may already be fast-forwarded to %s; origin/%s is not.\n' "$lower" "$upper" "$lower"
        printf 'why: the output just above. "rejected (non-fast-forward)" or "fetch first" means origin/%s moved (rebase the rest onto it, land again);\n' "$lower"
        printf '     "declined" or "protected" means a server rule refused it; nothing was forced.\n'
        printf 'to finish: fix the cause, then git stack land %s %s again (the pushed upper layers are no-ops).\n' "$top" "$base"
        printf '===== end of land report =====\n'
      } >&2
      exit 1
    fi
    landed="$landed $lower"
    upper=$lower
  done
  git switch -q "$top"
  printf 'landed. origin/%s now points at %s; the intermediate branches equal it and can be deleted once GitHub shows their PRs merged.\n' "$base" "$(git rev-parse --short "$top")"
}

ff_local_branch() {
  local b=$1 to=$2 wt
  wt=$(git worktree list --porcelain | awk -v ref="branch refs/heads/$b" \
        '/^worktree /{w=substr($0,10)} $0==ref{print w; exit}')
  if [ -z "$wt" ] || [ "$wt" = "$(git rev-parse --show-toplevel)" ]; then
    git rebase -q "$to" "$b"
  elif [ -z "$(git -C "$wt" status --porcelain)" ]; then
    git -C "$wt" merge -q --ff-only "$to" &&
      printf 'fast-forwarded %s in its worktree %s\n' "$b" "$wt"
  else
    printf 'left local %s where it was: its worktree %s has uncommitted changes: pushing %s to origin/%s directly; run `git pull --ff-only` there.\n' "$b" "$wt" "$to" "$b" >&2
    git push origin "$to:refs/heads/$b"
  fi
}

worktree_of() {
  git worktree list --porcelain | awk -v ref="branch refs/heads/$1" \
    '/^worktree /{w=substr($0,10)} $0==ref{print w; exit}'
}

trunk_from_prs() {
  local b=$1 next seen=0
  while next=$(gh pr view "$b" --json baseRefName,state --jq 'select(.state == "OPEN") | .baseRefName' 2>/dev/null) &&
        [ -n "$next" ]; do
    b=$next; seen=$((seen + 1))
    [ "$seen" -lt 100 ] || die "PR bases from $1 do not end in a trunk"
  done
  [ "$seen" -gt 0 ] || die "$1 has no open PR"
  printf '%s' "$b"
}

gh_stack_json() { gh stack view --json; }

cmd_merge() {
  local top="" yes=0 dry=0 arg
  while [ $# -gt 0 ]; do
    arg=$1; shift
    case $arg in
      --yes|-y) yes=1 ;;
      --dry|--dry-run|-n) dry=1 ;;
      -*) die "unknown flag $arg" ;;
      *) [ -z "$top" ] || die "usage: git stack merge [top] [--yes|--dry]"; top=$arg ;;
    esac
  done
  git rev-parse --git-dir >/dev/null 2>&1 || die "not inside a git repository"
  top=${top:-$(git branch --show-current)}
  [ -n "$top" ] || die "usage: git stack merge [top] [--yes|--dry] (you are on a detached HEAD, so name the top branch)"
  command -v gh >/dev/null 2>&1 || die "gh is not installed"
  command -v jq >/dev/null 2>&1 || die "jq is not installed"
  git fetch -q origin
  if ! git rev-parse -q --verify "refs/heads/$top" >/dev/null; then
    git rev-parse -q --verify "refs/remotes/origin/$top" >/dev/null || die "no branch $top here or on origin"
    git branch -q --track "$top" "origin/$top"
    printf 'git stack: created local %s from origin/%s\n' "$top" "$top"
  fi

  local dir tmp="" common
  common=$(git rev-parse --path-format=absolute --git-common-dir)
  dir=$(worktree_of "$top")
  if [ -z "$dir" ] && [ "$dry" = 0 ]; then
    tmp=$(mktemp -d "$(temp_base)/git-stack-merge.XXXXXX")
    git -c core.hooksPath=/dev/null worktree add -q "$tmp/wt" "$top"
    dir="$tmp/wt"
    GS_TMP=$tmp GS_TMP_WT=$dir GS_COMMON=$common GS_KEEP=0
    trap remove_temp_worktree EXIT
    export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/dev/null
    printf 'git stack: %s is not checked out anywhere; working in a temporary worktree %s\n' "$top" "$dir"
  fi
  if [ -n "$dir" ]; then
    cd "$dir"
    rebase_in_progress && die "a rebase is in progress in $dir, the worktree that holds $top. Finish it (git rebase --continue or --abort) first"
    if [ -n "$(git status --porcelain)" ]; then
      printf 'git stack: %s holds %s and has uncommitted changes:\n' "$dir" "$top" >&2
      git status --short | sed 's/^/  /' >&2
      [ "$dry" = 1 ] || die "commit or stash them in $dir, then run again"
      printf 'git stack: a real merge would stop here until they are committed or stashed.\n\n' >&2
    fi
  fi

  if [ "$dry" = 1 ]; then
    local trunk
    trunk=$(trunk_from_prs "$top")
    printf 'merging the stack under %s onto %s, in %s:\n' "$top" "$trunk" "${dir:-a temporary worktree (no worktree holds $top)}"
    printf '  gh stack checkout %s\n  gh stack sync\n  (every open layer must equal origin)\n' "$top"
    printf '  git stack land %s %s\n' "$top" "$trunk"
    local between chain found=0
    between=$(stack_branches "$top" "origin/$trunk" | grep -vx "$top" || true)
    if ! git merge-base --is-ancestor "origin/$trunk" "$top"; then
      printf 'note: the stack is not on origin/%s yet (%s commits behind); the sync step rebases it first.\n' \
        "$trunk" "$(git rev-list --count "$top..origin/$trunk")"
      ( replay_conflicts "$trunk" $between "$top" ) || found=$?
      if [ "$found" = 1 ]; then
        printf '\n===== the sync WOULD CONFLICT (preview above); a real merge would stop at it =====\n'
        resolve_hint "${dir:-a worktree that holds $top}" "$trunk" "$top"
        printf '\n'
      elif [ "$found" = 0 ]; then
        printf 'the stack replays onto origin/%s with no conflict.\n' "$trunk"
      fi
    fi
    chain=$(printf '%s\n' "$trunk" $between | sed '1!G;h;$!d')
    land_plan "$top" "$trunk" $chain
    printf 'dry run: nothing was checked out, synced or pushed.\n'
    return
  fi

  printf 'git stack: gh stack checkout %s (in %s)\n' "$top" "$dir"
  gh stack checkout "$top" || die "gh stack checkout $top failed (its output is above). Is $top on a gh stack? gh stack checkout <stack-number> picks one."
  [ "$(git branch --show-current)" = "$top" ] || git switch -q "$top"

  local json trunk branches
  json=$(gh_stack_json) || die "gh stack view --json failed in $dir"
  trunk=$(jq -r '.trunk' <<<"$json")
  [ -n "$trunk" ] && [ "$trunk" != null ] || die "gh stack view gave no trunk"
  jq -e --arg t "$top" 'any(.branches[]; .name == $t)' <<<"$json" >/dev/null ||
    die "$top is not on the stack gh stack checked out (stack: $(jq -r '[.branches[].name] | join(", ")' <<<"$json"))"
  branches=$(jq -r '.branches[] | select(.isMerged | not) | .name' <<<"$json")

  printf 'git stack: gh stack sync (onto origin/%s)\n' "$trunk"
  local log="" status=0
  if [ -t 1 ]; then
    gh stack sync || status=$?
  else
    log=$(mktemp "$(temp_base)/git-stack-sync.XXXXXX")
    gh stack sync 2>&1 | tee "$log" || status=${PIPESTATUS[0]}
  fi
  if [ "$status" != 0 ]; then
    git fetch -q origin
    report_sync_failure "$trunk" "$log" $branches
    if [ -n "$tmp" ]; then
      GS_KEEP=1
      printf 'git stack: kept the temporary worktree %s for resolving; remove it after with: git worktree remove --force %s\n' "$dir" "$dir" >&2
    fi
    exit 1
  fi
  [ -z "$log" ] || rm -f "$log"

  json=$(gh_stack_json) || die "gh stack view --json failed after the sync"
  branches=$(jq -r '.branches[] | select(.isMerged | not) | .name' <<<"$json")
  git fetch -q origin
  local b stale=""
  for b in $branches; do
    [ "$(git rev-parse "refs/heads/$b")" = "$(git rev-parse -q --verify "refs/remotes/origin/$b" || echo none)" ] ||
      stale="$stale"$'\n'"  $b  local $(git rev-parse --short "refs/heads/$b")  origin $(git rev-parse -q --short --verify "refs/remotes/origin/$b" || echo missing)"
  done
  [ -z "$stale" ] || die "after the sync these layers still differ from origin:$stale
push or sync them (git stack push $top), then run again"
  printf 'git stack: every layer matches origin; landing on %s\n' "$trunk"
  git rev-parse -q --verify "refs/heads/$trunk" >/dev/null || git branch -q --track "$trunk" "origin/$trunk"

  local flags=()
  [ "$yes" = 1 ] && flags+=(--yes)
  cmd_land "$top" "$trunk" ${flags[@]+"${flags[@]}"}
}

GS_TMP="" GS_TMP_WT="" GS_COMMON="" GS_KEEP=0
temp_base() { local t=${TMPDIR:-/tmp}; printf '%s' "${t%/}"; }
remove_temp_worktree() {
  [ -n "$GS_TMP" ] && [ "$GS_KEEP" = 0 ] || return 0
  cd /
  git --git-dir="$GS_COMMON" worktree remove --force "$GS_TMP_WT" 2>/dev/null || true
  git --git-dir="$GS_COMMON" worktree prune 2>/dev/null || true
  rm -rf "$GS_TMP"
}
