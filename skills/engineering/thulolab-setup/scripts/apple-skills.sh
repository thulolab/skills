#!/bin/sh
set -eu

force=0
extra=""
for argument in "$@"; do
  case "$argument" in
    --force) force=1 ;;
    -*) printf 'usage: apple-skills.sh [--force] [extra-exported-skill ...]\n' >&2; exit 2 ;;
    *) extra="$extra $argument" ;;
  esac
done

repo=$(git rev-parse --show-toplevel 2>/dev/null) || { printf 'apple-skills.sh: run inside the target git repository\n' >&2; exit 2; }
cd "$repo"

core="swiftui-specialist swiftui-whats-new-27 app-intents-specialist app-intents-whats-new-27 modernize-tests xctrace device-interaction"
plugin_only="accessibility-dynamic-type-specialist accessibility-sufficient-contrast-specialist accessibility-voiceover-specialist translation translation-coordinator"

store="$repo/.agents/skills"
stamp="$store/.xcode-build"
current=$(xcodebuild -version) || { printf 'apple-skills.sh: xcodebuild -version failed; select Xcode 27 with xcode-select\n' >&2; exit 2; }

mkdir -p "$store"
if [ "$force" -eq 0 ] && [ -f "$stamp" ] && [ "$(cat "$stamp")" = "$current" ]; then
  printf 'exported skills already match: %s\n' "$(printf '%s' "$current" | tr '\n' ' ')"
else
  xcrun agent skills export --output-dir "$store" --replace-existing
  plugin=$(xcrun agent plugin path --plugin-format claude)
  for name in $plugin_only; do
    [ -d "$plugin/skills/$name" ] || { printf 'apple-skills.sh: %s is missing from the plugin at %s\n' "$name" "$plugin" >&2; exit 2; }
    rm -rf "$store/$name"
    cp -R "$plugin/skills/$name" "$store/$name"
  done
  printf '%s\n' "$current" > "$stamp"
  printf 'exported skills for: %s\n' "$(printf '%s' "$current" | tr '\n' ' ')"
fi

mkdir -p .claude/skills
for name in $core $plugin_only $extra; do
  [ -f "$store/$name/SKILL.md" ] || { printf 'apple-skills.sh: no skill named %s in %s\n' "$name" "$store" >&2; exit 2; }
  if [ -L ".claude/skills/$name" ] && [ ! -e ".claude/skills/$name" ]; then
    ln -sfn "../../.agents/skills/$name" ".claude/skills/$name"
    printf 'relinked .claude/skills/%s\n' "$name"
  fi
  if [ ! -e ".claude/skills/$name" ] && [ ! -L ".claude/skills/$name" ]; then
    ln -s "../../.agents/skills/$name" ".claude/skills/$name"
    printf 'linked .claude/skills/%s\n' "$name"
  fi
done
