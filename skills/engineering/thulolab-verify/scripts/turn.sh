#!/bin/sh
set -u

queue=${TURN_DIR:-$HOME/.cache/thulolab/turns}
pause=${TURN_POLL_SECONDS:-3}
kinds="build sim"
compilers='xcodebuild|swift-build|swift-test'

usage() {
  printf 'usage: turn.sh build|sim <label> -- <command>\n       turn.sh list | waiting\n' >&2
  exit 64
}

started() {
  if [ -r "/proc/$1/stat" ]; then
    set -- $(sed 's/.*) //' "/proc/$1/stat" 2> /dev/null)
    [ "${1:-}" = Z ] && printf ended || printf '%s' "${20:-}"
    return
  fi
  set -- $(LC_ALL=C TZ=UTC ps -o stat= -o lstart= -p "$1" 2> /dev/null)
  case "${1:-}" in
    Z*) printf ended ;;
    ?*) shift; printf '%s' "$*" ;;
  esac
}

alive() {
  [ -n "$1" ] && kill -0 "$1" 2> /dev/null || return 1
  seen=$(started "$1")
  [ "$seen" != ended ] || return 1
  [ -z "$seen" ] || [ -z "$2" ] || [ "$seen" = "$2" ]
}

read_turn() {
  IFS='|' read -r holder born since held_by << TURN
$(readlink "$1" 2> /dev/null)
TURN
}

is_free() {
  [ -L "$1" ] || return 0
  read_turn "$1"
  ! alive "$holder" "$born"
}

clear_dead_turn() {
  [ -L "$1" ] || return 0
  if ! mkdir "$1.clearing" 2> /dev/null; then
    [ -n "$(find "$1.clearing" -maxdepth 0 -mmin +5 2> /dev/null)" ] && rmdir "$1.clearing" 2> /dev/null
    return 1
  fi
  is_free "$1" && rm -f "$1"
  rmdir "$1.clearing"
}

rank() {
  place=$(grep -nxF -- "$1" "$queue/ORDER" 2> /dev/null | head -n 1 | cut -d: -f1)
  printf '%s' "${place:-999}"
}

line() {
  for file in "$queue/waiting/$1".*; do
    [ -f "$file" ] || continue
    waiter=${file##*.}
    { read -r since label; read -r born; } < "$file" 2> /dev/null || continue
    if ! alive "$waiter" "$born"; then rm -f "$file"; continue; fi
    printf '%s %s %s %s\n' "$(rank "$label")" "$since" "$waiter" "$label"
  done | sort -n -k1,1 -k2,2 -k3,3
}

list() {
  for kind in $kinds; do
    if is_free "$queue/$kind.turn"; then
      printf '%s: free\n' "$kind"
    else
      printf '%s: %s, pid %s, since %s\n' "$kind" "$held_by" "$holder" "$since"
    fi
  done
}

mkdir -p "$queue/waiting"
case "${1:-}" in
  list) list; exit 0 ;;
  waiting) for kind in $kinds; do line "$kind" | cut -d' ' -f4- | sed "s/^/$kind: /"; done; exit 0 ;;
  build | sim) kind=$1 ;;
  *) usage ;;
esac
[ $# -ge 4 ] && [ "$3" = "--" ] && [ -n "$2" ] || usage
label=$2
shift 3

turn="$queue/$kind.turn"
ancestors=$(ps -A -ww -o pid= -o ppid= -o comm= | awk -v at=$$ '
  { pid = $1; above[pid] = $2; sub(/^ *[0-9]+ +[0-9]+ +/, ""); sub(/.*\//, ""); name[pid] = $0 }
  END { while (at > 1) { print at, name[at]; at = above[at] } }')
runs_inside() { printf '%s\n' "$ancestors" | grep -qxE "$1"; }
holder_is_above() { ! is_free "$queue/$1.turn" && runs_inside "$holder .*"; }

if holder_is_above "$kind"; then exec "$@"; fi
if [ "$kind" = build ]; then
  if runs_inside "[0-9]+ ($compilers)"; then exec "$@"; fi
  if holder_is_above sim; then
    printf 'This asks for the build turn inside the sim turn of %s, and two sessions that do so can wait for each other for good. Take the build turn first: turn.sh build <label> -- turn.sh sim <label> -- <command>\n' "$held_by" >&2
    exit 64
  fi
fi

refuse_when_stopped() {
  if [ -f "$queue/PAUSED" ]; then
    printf 'The queue is paused: %s\n' "$(cat "$queue/PAUSED")" >&2
    exit 75
  fi
  [ -f "$queue/HOLD" ] || return 0
  while read -r held why || [ -n "$held" ]; do
    [ -n "$held" ] || continue
    case "$label" in "$held" | "$held"-*) printf '%s is on hold: %s\n' "$held" "$why" >&2; exit 75 ;; esac
  done < "$queue/HOLD"
}

builds_elsewhere() {
  [ "$kind" = build ] || return 0
  pgrep -x "$compilers" 2> /dev/null | tr '\n' ' '
}

told=""
tell() {
  [ "$told" = "$1" ] || printf 'waiting for %s\n' "$1" >&2
  told=$1
}

ticket="$queue/waiting/$kind.$$"
birth=$(started $$)
trap 'rm -f "$ticket"' EXIT
trap 'exit 130' INT TERM HUP

printf '%s %s\n%s\n' "$(date +%s)" "$label" "$birth" > "$queue/waiting/.new.$$"
mv "$queue/waiting/.new.$$" "$ticket"
while :; do
  refuse_when_stopped
  [ -f "$ticket" ] || { printf 'lost the place in line, %s is gone\n' "$ticket" >&2; exit 74; }
  if ! is_free "$turn"; then
    tell "the $kind turn, held by $held_by"
  elif [ "$(line "$kind" | head -n 1 | cut -d' ' -f3)" != "$$" ]; then
    tell "the $kind turn, others are ahead in the line"
  else
    running=$(builds_elsewhere)
    claim="$$|$birth|$(date '+%H:%M')|$label"
    if [ -n "$running" ]; then
      tell "a build that is already running, pid ${running% }"
    elif clear_dead_turn "$turn" && ln -s "$claim" "$turn" 2> /dev/null; then
      break
    fi
  fi
  sleep "$pause"
done
rm -f "$ticket"
refuse_when_stopped
trap - EXIT
exec "$@"
