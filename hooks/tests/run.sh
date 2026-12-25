#!/bin/sh
set -u

here=$(cd "$(dirname "$0")" && pwd -P)
hooks=$(dirname "$here")
pack=$(dirname "$hooks")
guardrails="$pack/skills/engineering/thulolab-guardrails"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
trap 'exit 2' INT TERM HUP
tab=$(printf '\t')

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
  if [ "$2" = "$3" ]; then ok "$1"; else bad "$1"; printf '  want: %s\n  got:  %s\n' "$2" "$3"; fi
}

expect_true() {
  name=$1
  shift
  if "$@"; then ok "$name"; else bad "$name"; fi
}

for tool in jq git awk python3; do
  command -v "$tool" >/dev/null 2>&1 || { printf 'missing tool: %s\n' "$tool"; exit 2; }
done

bash_payload() {
  jq -n --arg command "$1" '{hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: {command: $command}, cwd: "/tmp"}'
}

bash_payload_file() {
  jq -n --rawfile command "$1" '{hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: {command: $command}, cwd: "/tmp"}'
}

mkdir -p "$tmp/idle"
printf '%s\n' '#!/bin/sh' 'exit 1' > "$tmp/idle/pgrep"
chmod +x "$tmp/idle/pgrep"
run_guard() {
  PATH="$tmp/idle:$PATH" sh "$hooks/guard-bash.sh" 2> "$tmp/guard.err"
}

while IFS="$tab" read -r want command; do
  [ -n "$want" ] || continue
  bash_payload "$command" | run_guard > /dev/null
  code=$?
  if [ "$want" = block ]; then
    expect_equal "guard blocks: $command" "2" "$code"
    expect_true "guard explains: $command" test -s "$tmp/guard.err"
  else
    expect_equal "guard passes: $command" "0" "$code"
    expect_equal "guard stays silent: $command" "" "$(cat "$tmp/guard.err")"
  fi
done < "$here/guard-cases.tsv"

mkdir -p "$tmp/bin" "$tmp/work/.logs"
printf '%s\n' '#!/bin/sh' 'cat > /dev/null' '[ -n "${STUB_BOOTED:-}" ] && echo "    Test Phone ($STUB_BOOTED) (Booted)"' 'exit 0' > "$tmp/bin/xcrun"
chmod +x "$tmp/bin/xcrun"
sim_a=AAAAAAAA-0000-4000-8000-000000000001
sim_b=BBBBBBBB-0000-4000-8000-000000000002
printf '%s\n' "$sim_a" > "$tmp/work/.logs/sim.udid"

sim_guard() {
  jq -n --arg command "$2" --arg cwd "$tmp/work" '{tool_name: "Bash", tool_input: {command: $command}, cwd: $cwd}' |
    STUB_BOOTED="$1" PATH="$tmp/bin:$PATH" sh "$hooks/guard-bash.sh" 2> "$tmp/guard.err" > "$tmp/guard.out"
}

decision() {
  jq -r '.hookSpecificOutput.permissionDecision // empty' "$tmp/guard.out"
}

while IFS="$tab" read -r want booted command; do
  [ -n "$want" ] || continue
  case "$booted" in a) booted=$sim_a ;; *) booted="" ;; esac
  command=$(printf '%s' "$command" | sed "s/SIM_A/$sim_a/g; s/SIM_B/$sim_b/g")
  sim_guard "$booted" "$command"
  code=$?
  case "$want" in
    block) expect_equal "sim blocks: $command" "2" "$code"
      expect_true "sim names the booted one: $command" grep -q "$sim_a" "$tmp/guard.err" ;;
    ask) expect_equal "sim asks: $command" "0 ask" "$code $(decision)" ;;
    *) expect_equal "sim passes: $command" "0 " "$code $(decision)" ;;
  esac
done < "$here/sim-cases.tsv"

printf '%s\n' '#!/bin/sh' 'echo "${STUB_MACHINE:-arm64}"' > "$tmp/bin/uname"
chmod +x "$tmp/bin/uname"
printf '%s\n' '#!/bin/sh' 'printf "%s\\n" "${STUB_RUNNING:-none}" | grep -qxE "$2" && echo 4242' > "$tmp/bin/pgrep"
chmod +x "$tmp/bin/pgrep"
while IFS="$tab" read -r want running command; do
  [ -n "$want" ] || continue
  [ "$running" = - ] && running=""
  bash_payload "$command" | STUB_RUNNING="$running" PATH="$tmp/bin:$PATH" sh "$hooks/guard-bash.sh" 2> "$tmp/guard.err" > /dev/null
  code=$?
  if [ "$want" = arch ]; then
    expect_equal "one architecture: $command" "2" "$code"
    expect_true "one architecture says what to add: $command" grep -q 'Add ARCHS=arm64' "$tmp/guard.err"
  elif [ "$want" = block ]; then
    expect_equal "turn blocks beside $running: $command" "2" "$code"
    expect_true "turn names the queue: $command" grep -q 'thulolab-verify/scripts/turn.sh' "$tmp/guard.err"
    cp "$tmp/guard.err" "$tmp/guard.last"
  elif [ "$want" = sim ]; then
    expect_equal "sim turn refuses a compile: $command" "2" "$code"
    expect_true "sim turn points to the build turn: $command" grep -q 'Take the build turn' "$tmp/guard.err"
  elif [ "$want" = order ]; then
    expect_equal "build turn comes first: $command" "2" "$code"
    expect_true "build turn comes first, and it says so: $command" grep -q 'Take the build turn first' "$tmp/guard.err"
  else
    expect_equal "turn passes beside ${running:-nothing}: $command" "0" "$code"
  fi
done < "$here/turn-cases.tsv"
bash_payload "xcodebuild -scheme App -destination 'generic/platform=iOS Simulator' build" | STUB_MACHINE=x86_64 PATH="$tmp/bin:$PATH" sh "$hooks/guard-bash.sh" > /dev/null 2>&1
expect_equal "one architecture: an Intel Mac is left alone" "0" "$?"
queue=$(sed -n 's/^\(\/.*turn\.sh\) .*/\1/p' "$tmp/guard.last")
expect_true "the queue the guard names exists" test -x "$queue"
expect_equal "the guard and the queue look for the same builds" "$(grep -o "'xcodebuild|[^']*'" "$hooks/guard-bash.sh")" "$(grep -o "'xcodebuild|[^']*'" "$queue")"

verify="$pack/skills/engineering/thulolab-verify"
awk '/^```/ { code = !code; next } code && /xcodebuild |swift test/' "$verify/TEST-RUNS.md" "$verify/XCSLOT.md" > "$tmp/examples"
expect_true "the test run pages hold commands to check" test -s "$tmp/examples"
while IFS= read -r command; do
  bash_payload "$command" | STUB_RUNNING=xcodebuild PATH="$tmp/bin:$PATH" sh "$hooks/guard-bash.sh" 2> "$tmp/guard.err" > /dev/null
  expect_equal "a page's own command takes a turn: $command" "0" "$?"
done < "$tmp/examples"

for pair in "$sim_a 0" "$sim_b 2"; do
  udid=${pair% *}
  jq -n --arg udid "$udid" '{tool_name: "mcp__argent__boot-device", tool_input: {udid: $udid}, cwd: "/tmp"}' |
    STUB_BOOTED="$sim_a" PATH="$tmp/bin:$PATH" sh "$hooks/guard-bash.sh" > /dev/null 2>&1
  expect_equal "argent boot tool with $udid" "${pair#* }" "$?"
done

for case_file in "$here"/cases/block-*.txt "$here"/cases/pass-*.txt; do
  name=$(basename "$case_file" .txt)
  bash_payload_file "$case_file" | run_guard > /dev/null
  code=$?
  case "$name" in
    block-*) expect_equal "guard case $name" "2" "$code" ;;
    *) expect_equal "guard case $name" "0" "$code" ;;
  esac
done

printf '{"tool_name":"Bash","tool_input":{}}' | run_guard > /dev/null
expect_equal "guard: payload without a command passes" "0" "$?"
printf 'not json' | run_guard > /dev/null
expect_equal "guard: garbage input passes" "0" "$?"
: | run_guard > /dev/null
expect_equal "guard: empty input passes" "0" "$?"

bash_payload 'git commit --no-verify -m x' | run_guard > /dev/null
expect_true "guard message gives the replacement" grep -q 'thulolab-guardrails' "$tmp/guard.err"
bash_payload 'gh pr merge 4' | run_guard > /dev/null
expect_true "guard message hands the merge to the owner" grep -q 'git pr merge' "$tmp/guard.err"
bash_payload 'git add -A' | run_guard > /dev/null
expect_true "guard message names explicit paths" grep -q 'git add path/a path/b' "$tmp/guard.err"

repo="$tmp/repo"
mkdir -p "$repo/.thulolab/bin" "$repo/Sub"
git -C "$repo" init -q
cp "$guardrails/scripts/thulolab-check" "$guardrails/scripts/thulolab-ratchet" "$repo/.thulolab/bin/"
cp "$guardrails/sgconfig.yml" "$repo/.thulolab/"
cp -R "$guardrails/rules" "$repo/.thulolab/rules"
printf '// a comment\nlet value = 1\n' > "$repo/Bad.swift"
printf 'let value = 1\n' > "$repo/Good.swift"
printf '// a comment\nlet value = 1\n' > "$repo/Sub/Deep.swift"
real_repo=$(cd "$repo" && pwd -P)

edit_payload() {
  jq -n --arg tool "$1" --arg path "$2" '{hook_event_name: "PostToolUse", tool_name: $tool, tool_input: {file_path: $path}, tool_response: {success: true}, cwd: "/"}'
}

edit_payload Write "$real_repo/Bad.swift" | sh "$hooks/check-edited.sh" > /dev/null 2> "$tmp/edit.err"
expect_equal "check-edited: findings exit 2" "2" "$?"
expect_true "check-edited: rows reach stderr" grep -q 'Bad.swift:1: error: \[no-comments\]' "$tmp/edit.err"
expect_true "check-edited: tells Claude to fix them" grep -q 'Fix them now' "$tmp/edit.err"

edit_payload Edit "$real_repo/Bad.swift" | sh "$hooks/check-edited.sh" > /dev/null 2> "$tmp/edit.err"
expect_equal "check-edited: Edit payload exit 2" "2" "$?"
edit_payload MultiEdit "$real_repo/Sub/Deep.swift" | sh "$hooks/check-edited.sh" > /dev/null 2> "$tmp/edit.err"
expect_equal "check-edited: MultiEdit payload in a subfolder exit 2" "2" "$?"
expect_true "check-edited: subfolder row carries the repo path" grep -q 'Sub/Deep.swift:1: error' "$tmp/edit.err"

edit_payload Write "$real_repo/Good.swift" | sh "$hooks/check-edited.sh" > /dev/null 2> "$tmp/edit.err"
expect_equal "check-edited: a clean file exits 0" "0" "$?"
expect_equal "check-edited: a clean file is silent" "" "$(cat "$tmp/edit.err")"

edit_payload Write "$real_repo/Missing.swift" | sh "$hooks/check-edited.sh" > /dev/null 2>&1
expect_equal "check-edited: a missing file exits 0" "0" "$?"
printf '{"tool_name":"Write","tool_input":{}}' | sh "$hooks/check-edited.sh" > /dev/null 2>&1
expect_equal "check-edited: no file_path exits 0" "0" "$?"
printf 'not json' | sh "$hooks/check-edited.sh" > /dev/null 2>&1
expect_equal "check-edited: garbage input exits 0" "0" "$?"

plain="$tmp/plain"
mkdir -p "$plain"
git -C "$plain" init -q
printf '// a comment\nlet value = 1\n' > "$plain/Bad.swift"
real_plain=$(cd "$plain" && pwd -P)
edit_payload Write "$real_plain/Bad.swift" | sh "$hooks/check-edited.sh" > /dev/null 2>&1
expect_equal "check-edited: a repo without .thulolab exits 0" "0" "$?"
printf '// a comment\n' > "$tmp/loose.swift"
edit_payload Write "$tmp/loose.swift" | sh "$hooks/check-edited.sh" > /dev/null 2>&1
expect_equal "check-edited: a file outside any repo exits 0" "0" "$?"

edit_payload Write "$real_repo/Bad.swift" | env PATH=/usr/bin:/bin THULOLAB_EXTRA_PATH= sh "$hooks/check-edited.sh" > /dev/null 2> "$tmp/edit.err"
expect_equal "check-edited: a check that cannot run exits 0" "0" "$?"
expect_true "check-edited: says the check could not run" grep -q 'could not run' "$tmp/edit.err"

marks_repo="$tmp/marks"
mkdir -p "$marks_repo/.agents/skills/thulolab-ai-marks/scripts" "$marks_repo/assets"
git -C "$marks_repo" init -q
real_marks=$(cd "$marks_repo" && pwd -P)
cat > "$marks_repo/.agents/skills/thulolab-ai-marks/scripts/clean-marks.py" <<'STUB'
import os
import sys

with open(os.environ["STUB_LOG"], "w") as log:
    log.write(" ".join(sys.argv[1:]) + "\n" + sys.stdin.read() + "\n" + os.environ.get("CLAUDE_PROJECT_DIR", "") + "\n")
sys.exit(1)
STUB
STUB_LOG="$tmp/stub.log"
export STUB_LOG
edit_payload Write "$real_marks/assets/pic.png" | sh "$hooks/clean-marks.sh" > /dev/null 2>&1
expect_equal "clean-marks: a failing cleaner still exits 0" "0" "$?"
expect_true "clean-marks: the cleaner ran with --hook" grep -q '^--hook' "$tmp/stub.log"
expect_true "clean-marks: the payload reached the cleaner" grep -q 'assets/pic.png' "$tmp/stub.log"
expect_true "clean-marks: the project dir is the file repo" grep -qx "$real_marks" "$tmp/stub.log"
rm -f "$tmp/stub.log"
edit_payload Write "$real_repo/Good.swift" | sh "$hooks/clean-marks.sh" > /dev/null 2>&1
expect_equal "clean-marks: a repo without the skill exits 0" "0" "$?"
expect_true "clean-marks: a repo without the skill runs nothing" test ! -e "$tmp/stub.log"
printf 'not json' | sh "$hooks/clean-marks.sh" > /dev/null 2>&1
expect_equal "clean-marks: garbage input exits 0" "0" "$?"

if command -v exiftool >/dev/null 2>&1; then
  real_skill="$pack/skills/growth/thulolab-ai-marks/scripts/clean-marks.py"
  cp "$real_skill" "$marks_repo/.agents/skills/thulolab-ai-marks/scripts/clean-marks.py"
  python3 - "$marks_repo/assets/pic.png" <<'PNG'
import struct
import sys
import zlib

def chunk(kind, data):
    body = kind + data
    return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

header = struct.pack(">IIBBBBB", 2, 2, 8, 2, 0, 0, 0)
pixels = b"".join(b"\x00" + b"\xff\x00\x00" * 2 for _ in range(2))
with open(sys.argv[1], "wb") as handle:
    handle.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(pixels)) + chunk(b"IEND", b""))
PNG
  exiftool -q -overwrite_original -Software=GenTool "$marks_repo/assets/pic.png"
  expect_true "clean-marks: the planted tag is present before the hook" sh -c "exiftool -a -G1 '$marks_repo/assets/pic.png' | grep -qi software"
  mkdir -p "$marks_repo/.claude"
  printf '{"dirs": ["assets"]}\n' > "$marks_repo/.claude/clean-marks.json"
  edit_payload Write "$real_marks/assets/pic.png" | WATERMARKS_SERVICE_URL=http://127.0.0.1:9 sh "$hooks/clean-marks.sh" > /dev/null 2>&1
  expect_equal "clean-marks: the real cleaner exits 0" "0" "$?"
  expect_true "clean-marks: the planted tag is gone after the hook" sh -c "! exiftool -a -G1 '$marks_repo/assets/pic.png' | grep -qi software"
fi

expect_equal "hooks.json parses" "true" "$(jq -e 'type == "object"' "$hooks/hooks.json" > /dev/null && echo true)"
for script in $(jq -r '.. | .command? // empty' "$hooks/hooks.json" | sed -E 's|.*hooks/([a-z-]+\.sh).*|\1|'); do
  expect_true "hooks.json names an existing script: $script" test -f "$hooks/$script"
done

printf '\n%s passed, %s failed\n' "$passes" "$failures"
[ "$failures" -eq 0 ]
