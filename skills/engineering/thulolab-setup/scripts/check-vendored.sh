#!/bin/sh
set -eu

repo=.
pack=""

usage() {
  printf 'usage: check-vendored.sh [--repo DIR] [--pack DIR]\n' >&2
  exit 2
}

while [ $# -gt 0 ]; do
  case "$1" in
    --repo) shift; [ $# -gt 0 ] || usage; repo=$1 ;;
    --pack) shift; [ $# -gt 0 ] || usage; pack=$1 ;;
    *) usage ;;
  esac
  shift
done

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
trap 'exit 2' INT TERM HUP

if [ -z "$pack" ]; then
  pack="$work/pack"
  git clone --quiet --depth 1 https://github.com/thulolab/skills "$pack" || { printf 'check-vendored: cannot fetch the pack; pass --pack DIR\n' >&2; exit 2; }
fi
[ -d "$pack/skills" ] || { printf 'check-vendored: no skills folder in %s\n' "$pack" >&2; exit 2; }

copies=0
stale=0
for copy in "$repo"/.agents/skills/thulolab*; do
  [ -d "$copy" ] || continue
  copies=$((copies + 1))
  name=$(basename "$copy")
  source=""
  for candidate in "$pack"/skills/*/"$name"; do
    [ -f "$candidate/SKILL.md" ] && source=$candidate
  done
  if [ -z "$source" ]; then
    printf '%s: error: [vendored-gone] the pack no longer has this skill\n' "$name"
    stale=$((stale + 1))
  elif ! diff -rq "$source" "$copy" > "$work/diff.txt" 2>&1; then
    printf '%s: error: [vendored-stale] %s file(s) differ from the pack\n' "$name" "$(wc -l < "$work/diff.txt" | tr -d ' ')"
    stale=$((stale + 1))
  fi
done

[ "$copies" -gt 0 ] || { printf 'check-vendored: no thulolab skills in %s/.agents/skills\n' "$repo" >&2; exit 2; }
if [ "$stale" -gt 0 ]; then
  printf 'check-vendored: %s of %s copies are out of date. Run: npx skills add thulolab/skills -y\n' "$stale" "$copies" >&2
  exit 1
fi
printf 'vendored ok: %s skills match the pack\n' "$copies"
