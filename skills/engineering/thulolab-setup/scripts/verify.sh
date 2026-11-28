#!/bin/sh
set -u

here=$(cd "$(dirname "$0")" && pwd -P)
repo=$(git rev-parse --show-toplevel 2>/dev/null) || { printf 'verify.sh: run inside the target git repository\n' >&2; exit 2; }
cd "$repo"

failures=0
fixture=ThulolabVerifyFixture.swift
message_file=$(mktemp)
work=$(mktemp -d)
cleanup() {
  git update-index --force-remove "$fixture" >/dev/null 2>&1
  rm -f "$message_file"
  rm -rf "$work"
}
trap cleanup EXIT
trap 'exit 2' INT TERM HUP

ok() { printf 'ok   %s\n' "$1"; }
bad() { failures=$((failures + 1)); printf 'FAIL %s\n' "$1"; }

digest() {
  if command -v shasum >/dev/null 2>&1; then shasum -a 256; else sha256sum; fi
}

snapshot() {
  {
    git status --short
    find .thulolab .githooks .github/workflows .claude/settings.json eslint.config.mjs .gitignore -type f 2>/dev/null | sort | while IFS= read -r path; do
      printf '%s ' "$path"
      digest < "$path"
    done
  } | digest
}

if ! git diff --cached --quiet; then
  printf 'verify.sh: the index holds staged changes; commit or unstage them first\n' >&2
  exit 2
fi

before=$(snapshot)
sh "$here/install.sh" "$@" > "$work/second-install.txt" 2>&1
second_code=$?
after=$(snapshot)
if [ "$second_code" -eq 0 ] && [ "$(tail -n 1 "$work/second-install.txt")" = "no changes" ] && [ "$before" = "$after" ]; then
  ok "install.sh run again changes nothing"
else
  bad "install.sh run again changed something"
  cat "$work/second-install.txt"
fi

if [ "$(git config --get core.hooksPath)" = .githooks ]; then ok "core.hooksPath is .githooks"; else bad "core.hooksPath is not .githooks"; fi

sh .thulolab/bin/thulolab-check --all > "$work/all.txt" 2>&1
all_code=$?
ratchet=$(jq -er '.ratchet // empty' .thulolab/config.json 2>/dev/null || true)
if [ "$all_code" -eq 0 ]; then
  if [ -n "$ratchet" ]; then ok "thulolab-check --all passes under the ratchet ($ratchet)"; else ok "thulolab-check --all passes (strict)"; fi
else
  bad "thulolab-check --all exited $all_code"
  grep -v 'warning:' "$work/all.txt" | head -20
fi

bad_blob=$(printf '// a comment\nstruct VerifyBad {}\n' | git hash-object -w --stdin)
good_blob=$(printf 'struct VerifyGood {}\n' | git hash-object -w --stdin)
git update-index --add --cacheinfo "100644,$bad_blob,$fixture"
git hook run pre-commit > "$work/pre-commit-bad.txt" 2>&1
if [ "$?" -ne 0 ] && grep -q '\[no-comments\]' "$work/pre-commit-bad.txt"; then ok "pre-commit rejects a staged comment"; else bad "pre-commit let a staged comment through"; fi
git update-index --add --cacheinfo "100644,$good_blob,$fixture"
git hook run pre-commit > "$work/pre-commit-good.txt" 2>&1
if [ "$?" -eq 0 ]; then ok "pre-commit accepts a clean staged file"; else bad "pre-commit rejected a clean file"; cat "$work/pre-commit-good.txt"; fi
git update-index --force-remove "$fixture"

printf 'Add a thing\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n' > "$message_file"
git hook run commit-msg -- "$message_file" > /dev/null 2>&1
if [ "$?" -ne 0 ]; then ok "commit-msg rejects an AI Co-Authored-By line"; else bad "commit-msg accepted an AI Co-Authored-By line"; fi
printf 'Add a thing\n' > "$message_file"
git hook run commit-msg -- "$message_file" > /dev/null 2>&1
if [ "$?" -eq 0 ]; then ok "commit-msg accepts a plain message"; else bad "commit-msg rejected a plain message"; fi

if [ -f .github/workflows/thulolab-check.yml ]; then ok "the CI workflow file exists"; else bad "the CI workflow file is missing"; fi

if jq -e '.enabledPlugins["thulolab@thulolab"] == true and (.extraKnownMarketplaces.thulolab != null)' .claude/settings.json > /dev/null 2>&1; then ok ".claude/settings.json enables the thulolab plugin"; else bad ".claude/settings.json does not enable the thulolab plugin"; fi

printf '\n%s failure(s)\n' "$failures"
[ "$failures" -eq 0 ]
