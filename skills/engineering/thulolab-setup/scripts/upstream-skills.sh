#!/bin/sh
set -eu

copies=0
dry_run=0
for argument in "$@"; do
  case "$argument" in
    --copies) copies=1 ;;
    --dry-run) dry_run=1 ;;
    *) printf 'usage: upstream-skills.sh [--copies] [--dry-run]\n' >&2; exit 2 ;;
  esac
done

command -v jq >/dev/null 2>&1 || { printf 'upstream-skills.sh: missing tool: jq\n' >&2; exit 2; }
repo=$(git rev-parse --show-toplevel 2>/dev/null) || { printf 'upstream-skills.sh: run inside the target git repository\n' >&2; exit 2; }
list=$(cd "$(dirname "$0")/.." && pwd -P)/UPSTREAM.md
cd "$repo"
repo=$(pwd -P)

claude=${CLAUDE_CONFIG_DIR:-$HOME/.claude}
installed="$claude/plugins/installed_plugins.json"

enabled_plugins() {
  for settings in "$claude/settings.json" .claude/settings.json .claude/settings.local.json; do
    [ -f "$settings" ] && jq '.enabledPlugins // {}' "$settings"
  done | jq -rs 'add // {} | to_entries[] | select(.value == true) | .key'
}

plugin_folders() {
  [ -f "$installed" ] || return 0
  enabled_plugins | while IFS= read -r plugin; do
    [ "${plugin%%@*}" = "$1" ] || continue
    jq -r --arg plugin "$plugin" --arg repo "$repo" \
      '.plugins[$plugin] // [] | .[] | select(.scope == "user" or .projectPath == $repo) | .installPath' "$installed"
  done
}

supplies() {
  printf '%s\n' "$1" | while IFS= read -r folder; do
    [ -d "$folder" ] || continue
    find "$folder" -path "*/$2/SKILL.md" -type f -print
  done | grep -q .
}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
trap 'exit 2' INT TERM HUP
grep '^npx skills add [^ ]* --skill ' "$list" > "$work/commands" || { printf 'upstream-skills.sh: no install commands in %s\n' "$list" >&2; exit 2; }

while read -r _ _ _ source _ names; do
  names=${names% -y}
  case "$source" in
    mattpocock/skills) plugin=mattpocock-skills ;;
    cursor/plugins) plugin=pstack ;;
    *) plugin="" ;;
  esac
  folders=""
  [ "$copies" -eq 1 ] || [ -z "$plugin" ] || folders=$(plugin_folders "$plugin")
  missing=""
  spare=""
  for name in $names; do
    if [ -n "$folders" ] && supplies "$folders" "$name"; then
      [ ! -f ".agents/skills/$name/SKILL.md" ] || spare="$spare $name"
    elif [ ! -f ".agents/skills/$name/SKILL.md" ]; then
      missing="$missing $name"
    fi
  done
  [ -z "$spare" ] || printf 'spare copies, the %s plugin supplies them:%s\n' "$plugin" "$spare"
  if [ -z "$missing" ]; then
    printf '%s: nothing to install\n' "$source"
  elif [ "$dry_run" -eq 1 ]; then
    printf '%s: would install%s\n' "$source" "$missing"
  else
    printf '%s: installing%s\n' "$source" "$missing"
    npx skills add "$source" --skill $missing -y < /dev/null
  fi
done < "$work/commands"
