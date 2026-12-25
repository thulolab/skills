#!/bin/sh
set -u

queue=${TURN_DIR:-$HOME/.cache/thulolab/turns}
pause=${TURN_POLL_SECONDS:-3}
kinds="build package sim"

usage() {
  printf 'usage: turn.sh build|package|sim <label> -- <command>\n       turn.sh list | waiting\n' >&2
  exit 64
}

started() {
  if [ -r "/proc/$1/stat" ]; then
    sed 's/.*) //' "/proc/$1/stat" 2> /dev/null | cut -d' ' -f20
    return
  fi
  set -- $(LC_ALL=C TZ=UTC ps -o lstart= -p "$1" 2> /dev/null)
  printf '%s' "$*"
}

alive() {
  [ -n "$1" ] && kill -0 "$1" 2> /dev/null || return 1
  seen=$(started "$1")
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
  build | package | sim) kind=$1 ;;
  *) usage ;;
esac
[ $# -ge 4 ] && [ "$3" = "--" ] && [ -n "$2" ] || usage
label=$2
shift 3

if [ -f "$queue/PAUSED" ]; then
  printf 'The queue is paused: %s\n' "$(cat "$queue/PAUSED")" >&2
  exit 75
fi
if [ -f "$queue/HOLD" ]; then
  while read -r held why; do
    [ -n "$held" ] || continue
    case "$label" in "$held" | "$held"-*) printf '%s is on hold: %s\n' "$held" "$why" >&2; exit 75 ;; esac
  done < "$queue/HOLD"
fi

turn="$queue/$kind.turn"
ticket="$queue/waiting/$kind.$$"
birth=$(started $$)
mine=""
leave() {
  rm -f "$ticket"
  [ -n "$mine" ] && [ "$(readlink "$turn" 2> /dev/null)" = "$mine" ] && rm -f "$turn"
}
trap leave EXIT
trap 'exit 130' INT TERM HUP

printf '%s %s\n%s\n' "$(date +%s)" "$label" "$birth" > "$queue/waiting/.new.$$"
mv "$queue/waiting/.new.$$" "$ticket"
told=0
while [ -z "$mine" ]; do
  if is_free "$turn"; then
    first=$(line "$kind" | head -n 1 | cut -d' ' -f3)
    claim="$$|$birth|$(date '+%H:%M')|$label"
    if [ "${first:-$$}" = "$$" ] && clear_dead_turn "$turn" && ln -s "$claim" "$turn" 2> /dev/null; then
      mine=$claim
      break
    fi
  fi
  if [ "$told" -eq 0 ]; then
    read_turn "$turn"
    printf 'waiting for the %s turn, held by %s\n' "$kind" "${held_by:-another session}" >&2
    told=1
  fi
  sleep "$pause"
done
rm -f "$ticket"
"$@"
