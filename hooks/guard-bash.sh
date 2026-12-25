#!/bin/sh
command -v jq >/dev/null 2>&1 || exit 0
payload=$(cat)
command=$(printf '%s' "$payload" | jq -r '.tool_input.command // empty' 2>/dev/null) || exit 0
tool=$(printf '%s' "$payload" | jq -r '.tool_name // empty' 2>/dev/null)

refuse_second_boot() {
  target=$1
  case "$target" in
    '$(cat '*')')
      file=${target#'$(cat '}
      file=${file%)}
      case "$file" in /*) ;; *) file="$(printf '%s' "$payload" | jq -r '.cwd // "."')/$file" ;; esac
      target=$(cat "$file" 2>/dev/null) ;;
  esac
  command -v xcrun >/dev/null 2>&1 || return 0
  booted=$(xcrun simctl list devices booted 2>/dev/null < /dev/null | grep '(Booted)')
  [ -n "$booted" ] || return 0
  [ -n "$target" ] && printf '%s' "$booted" | grep -qF "$target" && return 0
  printf 'Blocked: one simulator at a time on this machine, and this is booted:\n%s\nUse it, wait for it, or if this session booted it, shut it down first. Pass a literal UDID so the check can match it. See SIMULATORS.md in thulolab-verify.\n' "$booted" >&2
  exit 2
}

refuse_two_architectures() {
  [ "$(uname -m)" = arm64 ] || return 0
  printf 'Blocked: a generic simulator build compiles every file twice, for arm64 and for x86_64, packages included. This Mac runs only arm64 simulators. Add ARCHS=arm64 to the same command, or ARCHS="arm64 x86_64" when both are wanted.\n' >&2
  exit 2
}

refuse_crowded_build() {
  running=$(pgrep -x 'xcodebuild|swift-build|swift-test' 2>/dev/null | tr '\n' ' ')
  [ -n "$running" ] || return 0
  turn="$(cd "$(dirname "$0")/.." && pwd -P)/skills/engineering/thulolab-verify/scripts/turn.sh"
  printf 'Blocked: a build or package test is already running on this machine (pid %s), and side by side they slow each other down and push the Mac into swap. Wait for a turn with the same command:\n%s build <label> -- <command>\nSee TEST-RUNS.md in thulolab-verify.\n' "${running% }" "$turn" >&2
  exit 2
}

if [ "$tool" = mcp__argent__boot-device ]; then
  udid=$(printf '%s' "$payload" | jq -r '.tool_input.udid // empty')
  [ -n "$udid" ] || exit 0
  refuse_second_boot "$udid"
fi

[ -n "$command" ] || exit 0
found=$(printf '%s\n' "$command" | awk -f "$(dirname "$0")/guard-bash.awk")
[ $? -eq 3 ] && exit 2
while read -r finding detail; do
  case "$finding" in
    boot) refuse_second_boot "$detail" ;;
    architectures) refuse_two_architectures ;;
    build) refuse_crowded_build ;;
    ask) jq -n --arg reason "$detail" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: $reason}}' ;;
  esac
done << FOUND
$found
FOUND
exit 0
