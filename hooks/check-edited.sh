#!/bin/sh
payload=$(cat)
command -v jq >/dev/null 2>&1 || exit 0
file=$(printf '%s' "$payload" | jq -r '.tool_input.file_path // empty' 2>/dev/null) || exit 0
[ -n "$file" ] && [ -f "$file" ] || exit 0
directory=$(cd "$(dirname "$file")" 2>/dev/null && pwd -P) || exit 0
repo=$(git -C "$directory" rev-parse --show-toplevel 2>/dev/null) || exit 0
check="$repo/.thulolab/bin/thulolab-check"
[ -f "$check" ] || exit 0
errors=$(mktemp)
trap 'rm -f "$errors"' EXIT
rows=$(cd "$repo" && sh "$check" --files "$directory/$(basename "$file")" 2>"$errors")
code=$?
if [ "$code" -eq 1 ]; then
  printf 'thulolab-check found problems in the file you just edited. Fix them now, using the replacement each row names:\n%s\n' "$rows" >&2
  cat "$errors" >&2
  exit 2
fi
if [ "$code" -ne 0 ]; then
  printf 'thulolab-check could not run (exit %s): %s\n' "$code" "$(cat "$errors")" >&2
fi
exit 0
