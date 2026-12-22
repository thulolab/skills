#!/bin/sh
set -eu

dry_run=0
mode=strict
with_ts=0
only_instructions=0
floor=""
repo_arg=""
changes=0

die() {
  printf 'install.sh: %s\n' "$*" >&2
  exit 2
}

usage() {
  printf 'usage: install.sh [--instructions | --ratchet | --strict] [--ts] [--floor X.Y] [--repo DIR] [--dry-run]\n' >&2
  exit 2
}

while [ $# -gt 0 ]; do
  case "$1" in
    --ratchet) mode=ratchet ;;
    --strict) mode=strict ;;
    --instructions) only_instructions=1 ;;
    --ts) with_ts=1 ;;
    --dry-run) dry_run=1 ;;
    --floor) shift; [ $# -gt 0 ] || usage; floor=$1 ;;
    --repo) shift; [ $# -gt 0 ] || usage; repo_arg=$1 ;;
    *) usage ;;
  esac
  shift
done

for tool in git jq awk cmp; do
  command -v "$tool" >/dev/null 2>&1 || die "missing tool: $tool"
done

setup_dir=$(cd "$(dirname "$0")/.." && pwd -P)
assets="$setup_dir/assets"

if [ -n "$repo_arg" ]; then
  repo=$(cd "$repo_arg" && git rev-parse --show-toplevel) || die "not a git repository: $repo_arg"
else
  repo=$(git rev-parse --show-toplevel 2>/dev/null) || die "run this inside the target git repository, or pass --repo DIR"
fi
repo=$(cd "$repo" && pwd -P)

if [ -f "$repo/skills/engineering/thulolab-setup/SKILL.md" ]; then
  die "refusing to install into the skill pack itself: $repo"
fi

guardrails=""
for candidate in "$setup_dir/../thulolab-guardrails" "$repo/.agents/skills/thulolab-guardrails"; do
  if [ -f "$candidate/scripts/thulolab-check" ]; then
    guardrails=$(cd "$candidate" && pwd -P)
    break
  fi
done
[ -n "$guardrails" ] || die "thulolab-guardrails not found next to thulolab-setup; run: npx skills add thulolab/skills -y"

cd "$repo"

report() {
  changes=$((changes + 1))
  printf '%s\n' "$1"
}

put() {
  source_file=$1
  dest=$2
  want_exec=$3
  if [ -f "$dest" ] && cmp -s "$source_file" "$dest"; then
    if [ "$want_exec" = x ] && [ ! -x "$dest" ]; then
      report "chmod +x $dest"
      [ "$dry_run" -eq 1 ] || chmod +x "$dest"
    fi
    return 0
  fi
  verb=wrote
  [ -e "$dest" ] && verb=updated
  if [ "$dry_run" -eq 1 ]; then
    report "would have $verb $dest"
    return 0
  fi
  mkdir -p "$(dirname "$dest")"
  cp "$source_file" "$dest"
  if [ "$want_exec" = x ]; then chmod +x "$dest"; else chmod 644 "$dest"; fi
  report "$verb $dest"
}

put_text() {
  text_file=$(mktemp)
  printf '%s\n' "$1" > "$text_file"
  put "$text_file" "$2" "$3"
  rm -f "$text_file"
}

digest() {
  if command -v shasum >/dev/null 2>&1; then shasum -a 256; else sha256sum; fi
}

lfs_in_use() {
  grep -qs 'filter=lfs' .gitattributes || git grep -q 'filter=lfs' -- '*.gitattributes' 2>/dev/null
}

project_floor() {
  [ -f project.yml ] || return 0
  awk '
    /^[ \t]+deploymentTarget:[ \t]*$/ { inside = 1; next }
    inside && /^[ \t]+iOS:/ {
      value = $0
      sub(/^[ \t]+iOS:[ \t]*/, "", value)
      gsub(/["\047 \t]/, "", value)
      print value
      exit
    }
    inside && !/^[ \t]+[A-Za-z]+:/ { inside = 0 }
  ' project.yml
}

install_tools() {
  put "$guardrails/scripts/thulolab-check" .thulolab/bin/thulolab-check x
  put "$guardrails/scripts/thulolab-ratchet" .thulolab/bin/thulolab-ratchet x
  put "$guardrails/scripts/thulolab-instructions" .thulolab/bin/thulolab-instructions x
  put "$guardrails/sgconfig.yml" .thulolab/sgconfig.yml -
  for rule in "$guardrails"/rules/*.yml; do
    put "$rule" ".thulolab/rules/$(basename "$rule")" -
  done
  for installed in .thulolab/rules/*.yml; do
    [ -f "$installed" ] || continue
    if [ ! -f "$guardrails/rules/$(basename "$installed")" ]; then
      report "removed $installed"
      [ "$dry_run" -eq 1 ] || rm -f "$installed"
    fi
  done
  if [ "$with_ts" -eq 1 ]; then
    put "$guardrails/assets/eslint.config.mjs" .thulolab/eslint.config.mjs -
  fi
  version=$( (cd "$guardrails" && cat scripts/thulolab-check scripts/thulolab-ratchet scripts/thulolab-instructions sgconfig.yml rules/*.yml; [ "$with_ts" -eq 0 ] || cat assets/eslint.config.mjs) | digest | cut -c1-12)
  put_text "thulolab-guardrails $version" .thulolab/VERSION -
}

install_config() {
  if [ -f .thulolab/config.json ]; then
    return 0
  fi
  chosen_floor=$floor
  [ -n "$chosen_floor" ] || chosen_floor=$(project_floor)
  [ -n "$chosen_floor" ] || chosen_floor=27.0
  ratchet_value=null
  [ "$mode" = ratchet ] && ratchet_value='".thulolab/baseline.json"'
  languages='["swift","python","shell"]'
  [ "$with_ts" -eq 0 ] || languages='["swift","ts","python","shell"]'
  config_text=$(jq -n --arg floor "$chosen_floor" --argjson languages "$languages" --argjson ratchet "$ratchet_value" \
    '{iosFloor: $floor, languages: $languages, exempt: [], ratchet: $ratchet}')
  put_text "$config_text" .thulolab/config.json -
}

install_ratchet() {
  [ "$mode" = ratchet ] || return 0
  [ "$dry_run" -eq 0 ] || return 0
  baseline_rel=$(jq -er '.ratchet // empty' .thulolab/config.json 2>/dev/null || true)
  [ -n "$baseline_rel" ] || { printf 'skipped ratchet baseline: config ratchet is null\n'; return 0; }
  [ ! -f "$baseline_rel" ] || return 0
  sh .thulolab/bin/thulolab-ratchet --init
  changes=$((changes + 1))
}

relocate_ours() {
  name=$1
  [ -f ".githooks/$name" ] || return 0
  grep -q '^thulolab_hook=1' ".githooks/$name" && return 0
  target=".githooks/$name.d/50-existing"
  if [ -e "$target" ]; then
    die ".githooks/$name is not ours and $target already exists; merge them by hand"
  fi
  report "moved .githooks/$name to $target"
  [ "$dry_run" -eq 1 ] && return 0
  mkdir -p ".githooks/$name.d"
  cp ".githooks/$name" "$target"
  chmod +x "$target"
  rm -f ".githooks/$name"
}

stubs=""

adopt_existing() {
  source_dir=$1
  [ -d "$source_dir" ] || return 0
  for existing in "$source_dir"/*; do
    [ -f "$existing" ] && [ -x "$existing" ] || continue
    name=$(basename "$existing")
    case "$name" in *.sample) continue ;; esac
    grep -q '^thulolab_hook=1' "$existing" && continue
    is_lfs=0
    if grep -qE 'git[ -]lfs' "$existing" && [ "$(wc -l < "$existing")" -lt 10 ]; then is_lfs=1; fi
    [ "$is_lfs" -eq 0 ] || continue
    case "$name" in
      pre-commit|commit-msg|pre-push) target=".githooks/$name.d/50-existing" ;;
      post-checkout|post-commit|post-merge) target=".githooks/$name.d/50-existing"; stubs="$stubs $name" ;;
      *) target=".githooks/$name" ;;
    esac
    [ ! -e "$target" ] || continue
    report "kept existing hook $existing as $target"
    [ "$dry_run" -eq 1 ] && continue
    mkdir -p "$(dirname "$target")"
    cp "$existing" "$target"
    chmod +x "$target"
  done
}

install_hooks() {
  current=$(git config --get core.hooksPath || true)
  case "$current" in
    ""|.git/hooks) source_dir="$(git rev-parse --git-common-dir)/hooks" ;;
    .githooks|.githooks/) source_dir="" ;;
    *) source_dir=$current ;;
  esac
  for name in pre-commit commit-msg pre-push; do relocate_ours "$name"; done
  [ -z "$source_dir" ] || adopt_existing "$source_dir"
  for name in pre-commit commit-msg pre-push; do
    put "$assets/githooks/$name" ".githooks/$name" x
    if [ ! -e ".githooks/$name.d/.gitkeep" ] && [ ! -e ".githooks/$name.d/50-existing" ]; then
      report "wrote .githooks/$name.d/.gitkeep"
      if [ "$dry_run" -eq 0 ]; then mkdir -p ".githooks/$name.d"; : > ".githooks/$name.d/.gitkeep"; fi
    fi
  done
  if lfs_in_use; then stubs="$stubs post-checkout post-commit post-merge"; fi
  for name in $stubs; do
    put "$assets/githooks/lfs-stub" ".githooks/$name" x
  done
  if [ "$current" != .githooks ]; then
    report "set core.hooksPath to .githooks"
    [ "$dry_run" -eq 1 ] || git config core.hooksPath .githooks
  fi
}

install_workflow() {
  target=.github/workflows/thulolab-check.yml
  if [ -f "$target" ] && grep -vxF -f "$assets/workflows/thulolab-check.yml" "$target" | grep -q 'run:'; then
    printf 'note: %s has steps of its own and was left alone\n' "$target"
    put "$assets/workflows/thulolab-instructions.yml" .github/workflows/thulolab-instructions.yml -
    return 0
  fi
  put "$assets/workflows/thulolab-check.yml" "$target" -
}

install_eslint_root() {
  [ "$with_ts" -eq 1 ] || return 0
  for candidate in eslint.config.js eslint.config.mjs eslint.config.cjs eslint.config.ts eslint.config.mts eslint.config.cts; do
    if [ -f "$candidate" ]; then
      if ! grep -q 'thulolab/eslint.config' "$candidate"; then
        printf 'note: %s exists; merge .thulolab/eslint.config.mjs into it by hand\n' "$candidate"
      fi
      return 0
    fi
  done
  put_text "export { default } from './.thulolab/eslint.config.mjs';" eslint.config.mjs -
  if [ -f "$guardrails/tests/eslint-deps.json" ]; then
    printf 'note: install the ESLint dev dependencies: %s\n' "$(jq -r '.devDependencies | to_entries | map("\(.key)@\(.value)") | join(" ")' "$guardrails/tests/eslint-deps.json")"
  else
    printf 'note: install the ESLint dev dependencies listed in TS-BANS.md\n'
  fi
}

merge_claude_settings() {
  settings=.claude/settings.json
  existing='{}'
  if [ -f "$settings" ]; then
    jq -e 'type == "object"' "$settings" >/dev/null 2>&1 || { printf 'skipped %s: not a JSON object\n' "$settings"; return 0; }
    existing=$(cat "$settings")
  fi
  merged=$(printf '%s' "$existing" | jq '
    .extraKnownMarketplaces = ({thulolab: {source: {source: "github", repo: "thulolab/skills"}} } + (.extraKnownMarketplaces // {}))
    | .enabledPlugins = ({"thulolab@thulolab": true} + (.enabledPlugins // {}))')
  same=$(jq -n --argjson a "$existing" --argjson b "$merged" '$a == $b')
  [ "$same" = true ] && [ -f "$settings" ] && return 0
  put_text "$merged" "$settings" -
}

append_gitignore() {
  touch_needed=0
  while IFS= read -r line; do
    [ -n "$line" ] || continue
    if [ -f .gitignore ] && grep -qxF "$line" .gitignore; then continue; fi
    report "added $line to .gitignore"
    [ "$dry_run" -eq 1 ] && continue
    if [ -s .gitignore ] && [ -n "$(tail -c 1 .gitignore)" ]; then printf '\n' >> .gitignore; fi
    printf '%s\n' "$line" >> .gitignore
  done < "$assets/gitignore-lines.txt"
}

install_instructions() {
  put "$guardrails/scripts/thulolab-instructions" .thulolab/bin/thulolab-instructions x
  put "$assets/workflows/thulolab-instructions.yml" .github/workflows/thulolab-instructions.yml -
}

if [ "$only_instructions" -eq 1 ]; then
  install_instructions
else
  install_tools
  install_config
  install_hooks
  install_workflow
  install_eslint_root
  merge_claude_settings
  append_gitignore
  install_ratchet
fi

if [ "$changes" -eq 0 ]; then
  printf 'no changes\n'
else
  printf '%s change(s)%s\n' "$changes" "$([ "$dry_run" -eq 1 ] && printf ' (dry run, nothing written)')"
fi
