#!/bin/sh
set -u

here=$(cd "$(dirname "$0")" && pwd -P)
skill=$(dirname "$here")
check="$skill/scripts/thulolab-check"
ratchet="$skill/scripts/thulolab-ratchet"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
trap 'exit 2' INT TERM HUP

GIT_CONFIG_GLOBAL=/dev/null
GIT_CONFIG_SYSTEM=/dev/null
export GIT_CONFIG_GLOBAL GIT_CONFIG_SYSTEM

passes=0
failures=0

ok() {
  passes=$((passes + 1))
  printf 'ok   %s\n' "$1"
}

bad() {
  failures=$((failures + 1))
  printf 'FAIL %s\n' "$1"
}

expect_equal() {
  if [ "$2" = "$3" ]; then
    ok "$1"
  else
    bad "$1"
    printf '  want:\n%s\n  got:\n%s\n' "$2" "$3"
  fi
}

expect_true() {
  name=$1
  shift
  if "$@"; then ok "$name"; else bad "$name"; fi
}

histogram() {
  sed -E -n 's/^[^:]*:[0-9]+: (error|warning): \[([^]]*)\].*/\1 \2/p' | sort | uniq -c | awk '{ printf "%s %s %s\n", $2, $3, $1 }' | sort
}

eslint_modules=${THULOLAB_ESLINT_MODULES:-${TMPDIR:-/tmp}/thulolab-guardrails-eslint/node_modules}
if [ ! -x "$eslint_modules/.bin/eslint" ]; then
  deps_dir=$(dirname "$eslint_modules")
  mkdir -p "$deps_dir"
  cp "$here/eslint-deps.json" "$deps_dir/package.json"
  (cd "$deps_dir" && npm install --silent --no-audit --no-fund) || { printf 'cannot install eslint dependencies into %s\n' "$deps_dir"; exit 2; }
fi

prepare() {
  dest="$tmp/$1"
  rm -rf "$dest"
  mkdir -p "$dest"
  cp -R "$here/cases/$1/." "$dest/"
  if [ -e "$dest/needs-eslint" ]; then
    rm "$dest/needs-eslint"
    cp "$skill/assets/eslint.config.mjs" "$dest/"
    ln -s "$eslint_modules" "$dest/node_modules"
  fi
}

run_in() {
  (cd "$1" && shift && dash "$check" "$@" 2>"$tmp/stderr.txt")
}

summary() {
  out=$(run_in "$1" "$2")
  code=$?
  printf 'exit=%s\n%s' "$code" "$(printf '%s\n' "$out" | histogram)"
}

for case_dir in "$here"/cases/*/; do
  name=$(basename "$case_dir")
  prepare "$name"
  want=$(cat "$here/expected/$name.txt")
  got=$(summary "$tmp/$name" --all)
  expect_equal "case $name" "$want" "$got"
done

new_repo() {
  dest="$tmp/$1"
  rm -rf "$dest"
  mkdir -p "$dest"
  git -C "$dest" init -q
  git -C "$dest" config user.email t@example.invalid
  git -C "$dest" config user.name tester
  git -C "$dest" config core.hooksPath /dev/null
}

thirty_eight_kb_of_lines() {
  awk 'BEGIN { for (i = 0; i < 2000; i++) print "0123456789abcdefgh" }'
}

new_repo staged
printf 'let value: Int? = nil\nlet forced = value!\n' > "$tmp/staged/Bad.swift"
git -C "$tmp/staged" add Bad.swift
printf 'let value = 1\n' > "$tmp/staged/Bad.swift"
run_in "$tmp/staged" --staged > "$tmp/staged-out.txt"; code=$?
expect_equal "staged blob bad, worktree fixed: fails" "1" "$code"
expect_true "staged blob bad: names the staged line" grep -q 'Bad.swift:2: error: \[no-force-unwrap\]' "$tmp/staged-out.txt"
run_in "$tmp/staged" --all > /dev/null; code=$?
expect_equal "same repo, --all sees the fixed worktree: passes" "0" "$code"

new_repo staged-clean
printf 'let value = 1\n' > "$tmp/staged-clean/Clean.swift"
git -C "$tmp/staged-clean" add Clean.swift
printf 'let value: Int? = nil\nlet forced = value!\n' > "$tmp/staged-clean/Clean.swift"
printf '// untracked comment\nlet other = 1\n' > "$tmp/staged-clean/Untracked.swift"
run_in "$tmp/staged-clean" --staged > /dev/null; code=$?
expect_equal "staged blob clean, worktree dirty: passes" "0" "$code"
run_in "$tmp/staged-clean" --all > /dev/null; code=$?
expect_equal "same repo, --all sees the dirty worktree: fails" "1" "$code"

new_repo staged-ts
cp "$skill/assets/eslint.config.mjs" "$tmp/staged-ts/"
ln -s "$eslint_modules" "$tmp/staged-ts/node_modules"
printf 'export function wait(callback: () => void) {\n  setTimeout(callback, 10);\n}\n' > "$tmp/staged-ts/Timer.ts"
git -C "$tmp/staged-ts" add Timer.ts
printf 'export const value = 1;\n' > "$tmp/staged-ts/Timer.ts"
run_in "$tmp/staged-ts" --staged > "$tmp/staged-ts-out.txt"; code=$?
expect_equal "staged ts blob bad, worktree fixed: fails" "1" "$code"
expect_true "staged ts blob bad: names the staged line" grep -q '^Timer.ts:2: error: \[no-timers\]' "$tmp/staged-ts-out.txt"
printf 'export const value = 2;\n' > "$tmp/staged-ts/Timer.ts"
git -C "$tmp/staged-ts" add Timer.ts
printf 'export function wait(callback: () => void) {\n  setTimeout(callback, 10);\n}\n' > "$tmp/staged-ts/Timer.ts"
run_in "$tmp/staged-ts" --staged > /dev/null; code=$?
expect_equal "staged ts blob clean, worktree dirty: passes" "0" "$code"

new_repo files
printf '// named comment\nlet a = 1\n' > "$tmp/files/Named.swift"
printf '// unnamed comment\nlet b = 1\n' > "$tmp/files/Unnamed.swift"
printf 'let c = 1\n' > "$tmp/files/Clean.swift"
printf '// ignored comment\nlet d = 1\n' > "$tmp/files/Ignored.swift"
printf 'Ignored.swift\n' > "$tmp/files/.gitignore"
run_in "$tmp/files" --files Named.swift > "$tmp/files-out.txt"; code=$?
expect_equal "files: a named file with a finding fails" "1" "$code"
expect_equal "files: only the named file is reported" "Named.swift:1: error: [no-comments]" "$(sed -E -n 's/^(Named\.swift:1: error: \[no-comments\]).*/\1/p' "$tmp/files-out.txt")"
expect_true "files: the unnamed file is not scanned" test -z "$(grep Unnamed "$tmp/files-out.txt")"
run_in "$tmp/files" --files Clean.swift > /dev/null; code=$?
expect_equal "files: a clean named file passes" "0" "$code"
real_files=$(cd "$tmp/files" && pwd -P)
run_in "$tmp/files" --files "$real_files/Named.swift" "$real_files/Clean.swift" > "$tmp/files-abs.txt"; code=$?
expect_equal "files: absolute paths resolve to repo paths" "1" "$code"
expect_true "files: absolute path reports the relative name" grep -q '^Named.swift:1: error: \[no-comments\]' "$tmp/files-abs.txt"
run_in "$tmp/files" --files Ignored.swift Missing.swift /etc/hosts > /dev/null; code=$?
expect_equal "files: ignored, missing and outside paths are skipped" "0" "$code"
mkdir -p "$tmp/files/Sub"
printf '// sub comment\nlet e = 1\n' > "$tmp/files/Sub/Deep.swift"
(cd "$tmp/files/Sub" && dash "$check" --files Deep.swift > "$tmp/files-sub.txt" 2>/dev/null); code=$?
expect_equal "files: relative paths resolve from the working directory" "1" "$code"
expect_true "files: the row carries the repo-relative path" grep -q '^Sub/Deep.swift:1: error: \[no-comments\]' "$tmp/files-sub.txt"
(cd "$tmp/files" && dash "$check" --files > /dev/null 2>&1); code=$?
expect_equal "files: no paths is a usage error" "2" "$code"
(cd "$tmp/files" && dash "$check" --all > /dev/null 2>&1); code=$?
expect_equal "files: --all still sees every file" "1" "$code"

new_repo files-ts
cp "$skill/assets/eslint.config.mjs" "$tmp/files-ts/"
ln -s "$eslint_modules" "$tmp/files-ts/node_modules"
printf 'export function wait(callback: () => void) {\n  setTimeout(callback, 10);\n}\n' > "$tmp/files-ts/Timer.ts"
printf 'export const value = 1;\n' > "$tmp/files-ts/Fine.ts"
run_in "$tmp/files-ts" --files Fine.ts > /dev/null; code=$?
expect_equal "files ts: a clean file passes while another file is bad" "0" "$code"
run_in "$tmp/files-ts" --files Timer.ts > "$tmp/files-ts-out.txt"; code=$?
expect_equal "files ts: a bad named file fails" "1" "$code"
expect_true "files ts: names the timer rule" grep -q '^Timer.ts:2: error: \[no-timers\]' "$tmp/files-ts-out.txt"

mkdir -p "$tmp/eslint-missing"
cp "$skill/assets/eslint.config.mjs" "$tmp/eslint-missing/"
printf 'export const value = 1;\n' > "$tmp/eslint-missing/A.ts"
(cd "$tmp/eslint-missing" && dash "$check" --all > /dev/null 2>&1); code=$?
expect_equal "eslint config without installed eslint: exit 2" "2" "$code"

new_repo staged-size
thirty_eight_kb_of_lines > "$tmp/staged-size/Big.md"
git -C "$tmp/staged-size" add Big.md
printf 'short\n' > "$tmp/staged-size/Big.md"
run_in "$tmp/staged-size" --staged > "$tmp/size-out.txt"; code=$?
expect_equal "staged size: fails on the oversized blob" "1" "$code"
expect_equal "staged size: only the oversized blob is named" "Big.md" "$(sed -E -n 's/^([^:]*):1: error: \[file-budget\].*/\1/p' "$tmp/size-out.txt")"

new_repo size
thirty_eight_kb_of_lines > "$tmp/size/Over.md"
awk 'BEGIN { for (i = 0; i < 1050; i++) print "0123456789abcdefgh" }' > "$tmp/size/Under.md"
head -c 30000 /dev/zero > "$tmp/size/Binary.bin"
{ printf '@generated by a tool\n'; thirty_eight_kb_of_lines; } > "$tmp/size/Gen.json"
thirty_eight_kb_of_lines > "$tmp/size/package-lock.json"
mkdir -p "$tmp/size/Assets.xcassets/Icon"
thirty_eight_kb_of_lines > "$tmp/size/Assets.xcassets/Icon/Contents.json"
run_in "$tmp/size" --all > "$tmp/size-all.txt"; code=$?
expect_equal "size --all: exit" "1" "$code"
expect_equal "size --all: only Over.md breaks the budget" "Over.md" "$(sed -E -n 's/^([^:]*):1: error: \[file-budget\].*/\1/p' "$tmp/size-all.txt")"
expect_true "size message carries the split recipe" grep -q 'Type+Concern.swift' "$tmp/size-all.txt"

edge_dir="$tmp/size-edge"
mkdir -p "$edge_dir"
head -c 20000 /dev/zero | tr '\0' 'a' > "$edge_dir/AtLimit.txt"
head -c 20001 /dev/zero | tr '\0' 'a' > "$edge_dir/OverLimit.txt"
run_in "$edge_dir" --all > "$tmp/edge-out.txt"
expect_equal "size edge: 20000 bytes passes, 20001 fails" "OverLimit.txt" "$(sed -E -n 's/^([^:]*):1: error: \[file-budget\].*/\1/p' "$tmp/edge-out.txt")"

mkdir -p "$tmp/size-build"
thirty_eight_kb_of_lines > "$tmp/size-build/Over.md"
run_in "$tmp/size-build" --build > "$tmp/build-out.txt"; code=$?
expect_equal "build mode: exit" "1" "$code"
real_build=$(cd "$tmp/size-build" && pwd -P)
expect_true "build mode: absolute file:line: error: format" grep -q "^$real_build/Over.md:1: error: " "$tmp/build-out.txt"

mkdir -p "$tmp/missing-tool"
printf 'let x = 1\n' > "$tmp/missing-tool/A.swift"
(cd "$tmp/missing-tool" && PATH=/usr/bin:/bin THULOLAB_EXTRA_PATH= dash "$check" --all > /dev/null 2>&1); code=$?
expect_equal "missing ast-grep: exit 2, never a clean pass" "2" "$code"

rm -rf "$tmp/broken-skill"
mkdir -p "$tmp/broken-skill"
cp -R "$skill/scripts" "$skill/rules" "$skill/sgconfig.yml" "$tmp/broken-skill/"
printf 'id: broken\nlanguage: swift\nrule: [this is: not valid\n' > "$tmp/broken-skill/rules/zz-broken.yml"
mkdir -p "$tmp/broken-repo"
printf 'let x = 1\n' > "$tmp/broken-repo/A.swift"
(cd "$tmp/broken-repo" && dash "$tmp/broken-skill/scripts/thulolab-check" --all > /dev/null 2>&1); code=$?
expect_equal "broken rule file: exit 2, never a clean pass" "2" "$code"

mkdir -p "$tmp/bad-config/.thulolab"
printf '{not json' > "$tmp/bad-config/.thulolab/config.json"
printf 'let x = 1\n' > "$tmp/bad-config/A.swift"
(cd "$tmp/bad-config" && dash "$check" --all > /dev/null 2>&1); code=$?
expect_equal "unreadable config: exit 2" "2" "$code"

ratchet_repo="$tmp/ratchet"
mkdir -p "$ratchet_repo/.thulolab"
printf '{"iosFloor":"27.0","languages":["swift","ts"],"exempt":[],"ratchet":".thulolab/baseline.json"}\n' > "$ratchet_repo/.thulolab/config.json"
printf '// one\n// two\nlet a = 1\n' > "$ratchet_repo/Old.swift"
printf 'let b = 1\n' > "$ratchet_repo/Clean.swift"
run_in "$ratchet_repo" --all > /dev/null; code=$?
expect_equal "ratchet: configured baseline missing: exit 2" "2" "$code"
(cd "$ratchet_repo" && dash "$ratchet" --init > "$tmp/ratchet-init.txt" 2>&1); code=$?
expect_equal "ratchet --init: exit" "0" "$code"
expect_equal "ratchet --init: records Old.swift comments" '{"Old.swift":{"no-comments":2}}' "$(jq -c . "$ratchet_repo/.thulolab/baseline.json")"
run_in "$ratchet_repo" --all > /dev/null; code=$?
expect_equal "ratchet: counts equal the baseline, passes" "0" "$code"
printf '// one\n// two\n// three\nlet a = 1\n' > "$ratchet_repo/Old.swift"
run_in "$ratchet_repo" --all > "$tmp/ratchet-up.txt"; code=$?
expect_equal "ratchet: a count above baseline fails" "1" "$code"
expect_true "ratchet: message states the allowance" grep -q 'baseline allows 2' "$tmp/ratchet-up.txt"
(cd "$ratchet_repo" && dash "$ratchet" > /dev/null 2>&1); code=$?
expect_equal "ratchet tool refuses to raise the baseline" "1" "$code"
expect_equal "ratchet tool left the baseline untouched" '{"Old.swift":{"no-comments":2}}' "$(jq -c . "$ratchet_repo/.thulolab/baseline.json")"
printf '// new file comment\nlet c = 1\n' > "$ratchet_repo/New.swift"
printf '// one\n// two\nlet a = 1\n' > "$ratchet_repo/Old.swift"
run_in "$ratchet_repo" --all > "$tmp/ratchet-new.txt"; code=$?
expect_equal "ratchet: a new file must be clean" "1" "$code"
expect_true "ratchet: names the new file" grep -q '^New.swift:1: error' "$tmp/ratchet-new.txt"
rm "$ratchet_repo/New.swift"
printf '// one\nlet a = 1\n' > "$ratchet_repo/Old.swift"
run_in "$ratchet_repo" --all > "$tmp/ratchet-down.txt"; code=$?
expect_equal "ratchet: a count below baseline still passes" "0" "$code"
expect_true "ratchet: warns that the baseline is loose" grep -q 'warning: \[ratchet-loose\]' "$tmp/ratchet-down.txt"
(cd "$ratchet_repo" && dash "$ratchet" > /dev/null 2>&1); code=$?
expect_equal "ratchet tool tightens downward: exit" "0" "$code"
expect_equal "ratchet tool tightens downward: baseline" '{"Old.swift":{"no-comments":1}}' "$(jq -c . "$ratchet_repo/.thulolab/baseline.json")"
printf 'let a = 1\n' > "$ratchet_repo/Old.swift"
(cd "$ratchet_repo" && dash "$ratchet" > /dev/null 2>&1)
expect_equal "ratchet tool drops entries that reach zero" '{}' "$(jq -c . "$ratchet_repo/.thulolab/baseline.json")"
(cd "$ratchet_repo" && dash "$ratchet" --init > /dev/null 2>&1); code=$?
expect_equal "ratchet --init refuses when a baseline exists" "2" "$code"

ratchet_size="$tmp/ratchet-size"
mkdir -p "$ratchet_size/.thulolab"
printf '{"iosFloor":"27.0","languages":["swift","ts"],"exempt":[],"ratchet":".thulolab/baseline.json"}\n' > "$ratchet_size/.thulolab/config.json"
thirty_eight_kb_of_lines > "$ratchet_size/Legacy.md"
(cd "$ratchet_size" && dash "$ratchet" --init > /dev/null 2>&1)
expect_equal "ratchet size: baseline stores bytes" '{"Legacy.md":{"file-budget":38000}}' "$(jq -c . "$ratchet_size/.thulolab/baseline.json")"
run_in "$ratchet_size" --all > /dev/null; code=$?
expect_equal "ratchet size: a legacy file at its baseline passes" "0" "$code"
printf 'more\n' >> "$ratchet_size/Legacy.md"
run_in "$ratchet_size" --all > /dev/null; code=$?
expect_equal "ratchet size: growing a legacy file fails" "1" "$code"

samples="$tmp/samples"
mkdir -p "$samples/good/Features" "$samples/banned/Features"
for side in good banned; do
  cp "$skill/assets/eslint.config.mjs" "$samples/$side/"
  ln -s "$eslint_modules" "$samples/$side/node_modules"
done
for doc in "$skill"/*.md; do
  base=$(basename "$doc" .md)
  awk -v base="$base" -v good="$samples/good/Features" -v banned="$samples/banned/Features" '
    BEGIN { fence = sprintf("%c%c%c", 96, 96, 96) }
    index($0, fence) == 1 && !open {
      tag = substr($0, 4)
      kind = ""
      if (tag == "swift" || tag == "ts" || tag == "tsx") { kind = "good"; ext = tag }
      if (tag == "swift-banned" || tag == "ts-banned" || tag == "tsx-banned") { kind = "banned"; ext = tag; sub(/-banned$/, "", ext) }
      open = 1
      if (kind != "") { count++; target = (kind == "good" ? good : banned) "/" base "-" count "." ext; printf "" > target }
      next
    }
    index($0, fence) == 1 && open { open = 0; kind = ""; close(target); next }
    open && kind != "" { print >> target }
  ' "$doc"
done
good_total=$(find "$samples/good/Features" -type f | wc -l | tr -d ' ')
banned_total=$(find "$samples/banned/Features" -type f | wc -l | tr -d ' ')
expect_true "doc samples: found good and banned samples ($good_total good, $banned_total banned)" test "$good_total" -gt 10 -a "$banned_total" -gt 10
run_in "$samples/good" --all > "$tmp/good-samples.txt"; code=$?
expect_equal "doc samples: every good sample is clean" "0" "$code"
expect_equal "doc samples: no findings of any severity in good samples" "" "$(cat "$tmp/good-samples.txt")"
run_in "$samples/banned" --all > "$tmp/banned-samples.txt"
missed=""
for sample in "$samples"/banned/Features/*; do
  name=$(basename "$sample")
  if ! grep -q "^Features/$name:[0-9]*: " "$tmp/banned-samples.txt"; then missed="$missed $name"; fi
done
expect_equal "doc samples: every banned sample trips a rule" "" "$missed"

anchors=$(grep -ohE '[A-Z]+(-[A-Z]+)*\.md#[a-z0-9-]+' "$skill"/rules/*.yml "$check" "$skill/assets/eslint.config.mjs" | sort -u)
missing_headings=""
for ref in $anchors; do
  doc=${ref%%#*}
  anchor=${ref##*#}
  if [ ! -f "$skill/$doc" ] || ! grep -qxE "#{2,3} $anchor" "$skill/$doc"; then missing_headings="$missing_headings $ref"; fi
done
expect_equal "every message anchor is a heading in its reference file" "" "$missing_headings"
unindexed=""
for ref in $anchors; do
  if ! grep -qF "]($ref)" "$skill/SKILL.md"; then unindexed="$unindexed $ref"; fi
done
expect_equal "every message anchor is linked from the SKILL.md index" "" "$unindexed"
eslint_anchors=$(sed -n '/def anchor_of/,/else "" end;/p' "$check" | grep -oE 'then "[a-z-]+"' | sed -E 's/then "([a-z-]+)"/TS-BANS.md#\1/' | sort -u)
missing_eslint=""
for ref in $eslint_anchors; do
  anchor=${ref##*#}
  if ! grep -qxE "#{2,3} $anchor" "$skill/TS-BANS.md" || ! grep -qF "]($ref)" "$skill/SKILL.md"; then missing_eslint="$missing_eslint $ref"; fi
done
expect_equal "every eslint rule anchor has a heading and an index entry" "" "$missing_eslint"
silent_rules=$(awk -v RS='\n---\n' '/severity: (error|warning)/ && !/\.md#/ { match($0, /id: [^\n]*/); print substr($0, RSTART, RLENGTH) }' "$skill"/rules/*.yml)
expect_equal "every error or warning rule message names its section" "" "$silent_rules"

new_repo pysh-names
mkdir -p "$tmp/pysh-names/bin"
cp "$here/cases/py-sh-comments/comments.py" "$here/cases/py-sh-comments/clean.py" "$here/cases/py-sh-comments/second-line.sh" "$tmp/pysh-names/"
cp "$here/cases/py-sh-comments/bin/"* "$tmp/pysh-names/bin/"
run_in "$tmp/pysh-names" --all > "$tmp/pysh-all.txt"
expect_equal "py/sh: flagged files and lines" "bin/pytool:2
bin/tool:2
comments.py:2
comments.py:7
comments.py:8
comments.py:17
comments.py:21
second-line.sh:2" "$(sed -E -n 's/^([^:]*:[0-9]+): error: \[no-comments\].*/\1/p' "$tmp/pysh-all.txt")"
expect_true "py/sh: docstring rows say a bare string is a comment" grep -q '^comments.py:2: error: \[no-comments\] A bare string statement' "$tmp/pysh-all.txt"
expect_true "py/sh: a line-1 shebang is exempt" test -z "$(grep -E '^(clean\.py|bin/clean-tool):' "$tmp/pysh-all.txt")"
expect_true "py/sh: an extensionless file without a shebang is not scanned" test -z "$(grep '^bin/notes:' "$tmp/pysh-all.txt")"

git -C "$tmp/pysh-names" add bin/tool comments.py
printf 'echo clean\n' > "$tmp/pysh-names/bin/tool"
printf 'value = 1\n' > "$tmp/pysh-names/comments.py"
run_in "$tmp/pysh-names" --staged > "$tmp/pysh-staged.txt"; code=$?
expect_equal "py/sh staged: exit" "1" "$code"
expect_true "py/sh staged: reads the staged shebang blob" grep -q '^bin/tool:2: error: \[no-comments\]' "$tmp/pysh-staged.txt"
expect_true "py/sh staged: reads the staged python blob" grep -q '^comments.py:8: error: \[no-comments\]' "$tmp/pysh-staged.txt"

run_in "$tmp/pysh-names" --files bin/pytool clean.py > "$tmp/pysh-files.txt"; code=$?
expect_equal "py/sh --files: exit" "1" "$code"
expect_equal "py/sh --files: only the named bad file is reported" "bin/pytool:2" "$(sed -E -n 's/^([^:]*:[0-9]+): error.*/\1/p' "$tmp/pysh-files.txt")"

new_repo pysh-exempt
mkdir -p "$tmp/pysh-exempt/.venv/lib" "$tmp/pysh-exempt/gen"
printf 'value = 1  # vendored\n' > "$tmp/pysh-exempt/.venv/lib/dep.py"
printf 'value = 1  # generated\n' > "$tmp/pysh-exempt/gen/api.py"
printf '{"exempt":["gen/**"]}\n' > "$tmp/pysh-exempt/cfg.json"
run_in "$tmp/pysh-exempt" --all --config "$tmp/pysh-exempt/cfg.json" > /dev/null; code=$?
expect_equal "py/sh exempt: a virtualenv and a configured generated path pass" "0" "$code"

. "$here/installed.sh"
. "$here/large-files.sh"

printf '\n%s passed, %s failed\n' "$passes" "$failures"
[ "$failures" -eq 0 ]
