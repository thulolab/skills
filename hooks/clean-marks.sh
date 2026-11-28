#!/bin/sh
payload=$(cat)
command -v jq >/dev/null 2>&1 || exit 0
file=$(printf '%s' "$payload" | jq -r '.tool_input.file_path // empty' 2>/dev/null) || exit 0
[ -n "$file" ] || exit 0
directory=$(cd "$(dirname "$file")" 2>/dev/null && pwd -P) || exit 0
repo=$(git -C "$directory" rev-parse --show-toplevel 2>/dev/null) || exit 0
script="$repo/.agents/skills/thulolab-ai-marks/scripts/clean-marks.py"
[ -f "$script" ] || exit 0
command -v python3 >/dev/null 2>&1 || exit 0
printf '%s' "$payload" | CLAUDE_PROJECT_DIR="$repo" python3 -I "$script" --hook || true
exit 0
