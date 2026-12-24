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
  set -- $(LC_ALL=C TZ=UTC ps -o lstart= -p "$1" 2> /dev/null)
  printf '%s' "$*"
}

alive() {
  [ -n "$1" ] && kill -0 "$1" 2> /dev/null || return 1
  seen=$(started "$1")
  [ -z "$seen" ] || [ -z "$2" ] || [ "$seen" = "$2" ]
}

is_free() {
  [ -d "$1" ] || return 0
  if [ ! -f "$1/pid" ]; then
    [ -n "$(find "$1" -maxdepth 0 -mmin +1 2> /dev/null)" ]
    return
  fi
  holder=""
  born=""
  { read -r holder; read -r born; } < "$1/pid" 2> /dev/null
  ! alive "$holder" "$born"
}

clear_dead_turn() {
  [ ! -d "$1" ] || { mv "$1" "$1.dead.$$" 2> /dev/null && rm -rf "$1.dead.$$"; }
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
    turn="$queue/$kind.turn"
    if is_free "$turn"; then printf '%s: free\n' "$kind"; else printf '%s: %s\n' "$kind" "$(cat "$turn/who" 2> /dev/null)"; fi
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
holding=0
leave() {
  rm -f "$ticket"
  [ "$holding" -eq 1 ] && rm -rf "$turn"
}
trap leave EXIT
trap 'exit 130' INT TERM HUP

printf '%s %s\n%s\n' "$(date +%s)" "$label" "$birth" > "$queue/waiting/.new.$$"
mv "$queue/waiting/.new.$$" "$ticket"
told=0
while [ "$holding" -eq 0 ]; do
  if is_free "$turn"; then
    first=$(line "$kind" | head -n 1 | cut -d' ' -f3)
    if [ "${first:-$$}" = "$$" ] && clear_dead_turn "$turn" && mkdir "$turn" 2> /dev/null; then
      holding=1
      printf '%s, pid %s, since %s\n' "$label" "$$" "$(date '+%H:%M')" > "$turn/who"
      printf '%s\n%s\n' "$$" "$birth" > "$turn/pid"
      break
    fi
  fi
  if [ "$told" -eq 0 ]; then
    printf 'waiting for the %s turn, %s\n' "$kind" "$(cat "$turn/who" 2> /dev/null || echo 'others are ahead')" >&2
    told=1
  fi
  sleep "$pause"
done
rm -f "$ticket"
"$@"
