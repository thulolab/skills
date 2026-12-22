#!/bin/sh
set -u
number=${1:?"usage: check-handback.sh PR_NUMBER"}
problems=0

bad() {
  problems=$((problems + 1))
  printf '%s\n' "$1" >&2
}

for tool in git gh jq; do
  command -v "$tool" >/dev/null 2>&1 || { printf 'missing tool: %s\n' "$tool" >&2; exit 2; }
done

pr=$(gh pr view "$number" --json state,headRefOid,headRefName,baseRefName,body,statusCheckRollup,mergeable 2>/dev/null) || {
  printf 'cannot read PR %s\n' "$number" >&2
  exit 2
}
field() { printf '%s' "$pr" | jq -r "$1"; }

head=$(git rev-parse HEAD)
branch=$(git symbolic-ref --short -q HEAD || echo detached)
state=$(field .state)
base=$(field .baseRefName)

[ "$state" = OPEN ] || bad "PR $number is $state, not open"
[ "$branch" = "$(field .headRefName)" ] || bad "this worktree is on $branch, the PR is $(field .headRefName)"
[ "$(field .headRefOid)" = "$head" ] || bad "the PR ends at $(field '.headRefOid[0:9]'), this worktree at $(printf %.9s "$head"): push first"
[ -z "$(git status --porcelain)" ] || bad "uncommitted files: $(git status --porcelain | head -5 | tr '\n' ' ')"
[ "$(field .mergeable)" != CONFLICTING ] || bad "the PR conflicts with $base"

body=$(field .body)
[ "$(printf '%s' "$body" | wc -c)" -ge 80 ] || bad "the PR body is nearly empty"
printf '%s\n' "$body" | grep -qE '^hint: ' && bad "the PR body holds a tool's hint line"
printf '%s' "$body" | grep -qiE 'co-authored-by: *(claude|codex)|generated (with|by) .{0,20}(claude|codex)' && bad "the PR body says an AI wrote it"
printf '%s' "$body" | jq -Rse 'test("[\u2013\u2014]")' >/dev/null && bad "the PR body has an em or en dash"

failing=$(field '[.statusCheckRollup[]? | select((.conclusion // .state // "") | test("FAILURE|ERROR|TIMED_OUT|CANCELLED|ACTION_REQUIRED")) | .name // .context] | unique | join(", ")')
waiting=$(field '[.statusCheckRollup[]? | select((.status // "COMPLETED") != "COMPLETED" or (.state // "") == "PENDING") | .name // .context] | unique | join(", ")')
[ -z "$failing" ] || bad "failing checks: $failing"
[ -z "$waiting" ] || bad "checks still running: $waiting"

remote=$(git rev-parse -q --verify "origin/$base" || true)
if [ -n "$remote" ] && [ -d .argent/e2e/smoke ] && git diff --name-only "$remote...HEAD" | grep -qE '\.(swift|xib|storyboard)$'; then
  committed=$(git log -1 --format=%ct)
  for pass in 1 2; do
    log=".logs/e2e-smoke-$pass.json"
    if [ ! -s "$log" ]; then
      bad "no $log: run e2e-smoke.sh for two green passes"
    elif [ "$(stat -c %Y "$log" 2>/dev/null || stat -f %m "$log")" -lt "$committed" ]; then
      bad "$log is older than the last commit: run e2e-smoke.sh again"
    fi
  done
fi

if [ "$problems" -gt 0 ]; then
  printf '\n%s problem(s): PR %s is not ready to hand back\n' "$problems" "$number" >&2
  exit 1
fi
printf 'ready: PR %s at %.9s into %s\n' "$number" "$head" "$base"
