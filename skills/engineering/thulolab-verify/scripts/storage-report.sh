#!/bin/sh
set -u

temp=${TRACE_TEMP_DIR:-$(getconf DARWIN_USER_TEMP_DIR)}
temp=${temp%/}
scratch=${STORAGE_SCRATCH_DIR:-/private/tmp/claude-$(id -u)}
least_mb=${STORAGE_MIN_MB:-200}
idle_minutes=60

idle_traces() {
  find "$temp" -maxdepth 1 -name 'instruments*.ktrace' -mmin "+$idle_minutes" 2> /dev/null | while IFS= read -r raw; do
    lsof "$raw" > /dev/null 2>&1 || printf '%s\n' "$raw"
  done
}

megabytes() {
  du -skx "$1" 2> /dev/null | awk '{ print int($1 / 1024) }'
}

row() {
  kind=$1
  path=$2
  note=${3:-}
  [ -e "$path" ] || return 0
  size=$(megabytes "$path")
  [ "${size:-0}" -ge "$least_mb" ] || return 0
  printf '%s\t%s\t%s\t%s\t%s\n' "$size" "$kind" "$(date -r "$path" +%Y-%m-%d)" "$path" "$note"
}

raw_trace_row() {
  find "$temp" -maxdepth 1 -name 'instruments*.ktrace' -exec du -sk {} + 2> /dev/null |
    awk -v where="$temp/instruments*.ktrace" '{ kb += $1; n++ } END { if (n) printf "%d\traw-trace\t-\t%s\t%d files\n", kb / 1024, where, n }'
}

worktree_rows() {
  main=""
  git worktree list --porcelain 2> /dev/null | sed -n 's/^worktree //p' | while IFS= read -r tree; do
    [ -d "$tree" ] || continue
    if [ -z "$main" ]; then
      main=$tree
    else
      changed=$(git -C "$tree" status --porcelain | wc -l | tr -d ' ')
      ahead=$(git -C "$tree" log --oneline HEAD --not --remotes | wc -l | tr -d ' ')
      row worktree "$tree" "$changed uncommitted, $ahead unpushed"
    fi
    for folder in build .build DerivedData; do row build "$tree/$folder"; done
  done
}

rows() {
  raw_trace_row
  for path in "$temp"/*-cache; do row site-cache "$path"; done
  for path in "$scratch"/s/* "$scratch"/-*/*; do row scratch "$path"; done
  for path in "$HOME"/.claude/jobs/*/tmp; do row job "$path"; done
  row pods "${CP_CACHE_DIR:-$HOME/Library/Caches/CocoaPods}"
  row pods "$HOME/.local/share/cocoapods/cache"
  row bun "${BUN_INSTALL_CACHE_DIR:-$HOME/.bun/install/cache}"
  row bun "$HOME/.local/share/bun/install/cache"
  row xcode "$HOME/Library/Developer/Xcode/DerivedData"
  for path in "$HOME"/.local/state/watchman/*/log; do row watchman-log "$path"; done
  worktree_rows
}

case "${1:-}" in
  "")
    df -Ph "$temp" | awk 'NR == 2 { print "free: " $4 " of " $2 }'
    printf 'MB\tkind\tchanged\tpath\tnote\n'
    rows | sort -rn
    ;;
  --clean-traces)
    idle_traces | while IFS= read -r raw; do
      size=$(megabytes "$raw")
      rm -f "$raw" && printf 'removed %s MB %s\n' "$size" "$raw"
    done
    ;;
  *)
    echo "Usage: storage-report.sh [--clean-traces]" >&2
    exit 2
    ;;
esac
