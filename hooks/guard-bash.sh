#!/bin/sh
command -v jq >/dev/null 2>&1 || exit 0
command=$(jq -r '.tool_input.command // empty' 2>/dev/null) || exit 0
[ -n "$command" ] || exit 0
printf '%s\n' "$command" | awk -f "$(dirname "$0")/guard-bash.awk"
[ "$?" -eq 3 ] && exit 2
exit 0
