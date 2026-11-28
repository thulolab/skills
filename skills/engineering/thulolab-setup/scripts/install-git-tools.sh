#!/bin/sh
set -eu

assume_yes=0
overwrite=0
dry_run=0
bin_dir="${HOME}/.local/bin"
installed=0

die() {
  printf 'install-git-tools.sh: %s\n' "$*" >&2
  exit 2
}

usage() {
  printf 'usage: install-git-tools.sh [--yes] [--overwrite] [--dry-run] [--bin-dir DIR]\n' >&2
  exit 2
}

while [ $# -gt 0 ]; do
  case "$1" in
    --yes) assume_yes=1 ;;
    --overwrite) overwrite=1 ;;
    --dry-run) dry_run=1 ;;
    --bin-dir) shift; [ $# -gt 0 ] || usage; bin_dir=$1 ;;
    *) usage ;;
  esac
  shift
done

setup_dir=$(cd "$(dirname "$0")/.." && pwd -P)
source_dir="$setup_dir/assets/bin"
[ -d "$source_dir" ] || die "missing $source_dir"

say() {
  printf '%s\n' "$*"
}

agreed() {
  [ "$assume_yes" -eq 1 ] && return 0
  [ -t 0 ] || return 1
  printf '%s [y/N] ' "$1"
  read -r reply
  [ "$reply" = y ] || [ "$reply" = Y ]
}

copy_file() {
  name=$1
  mode=$2
  cp "$source_dir/$name" "$bin_dir/$name"
  chmod "$mode" "$bin_dir/$name"
}

unit_differs() {
  for name in $2; do
    if [ -e "$bin_dir/$name" ] && ! cmp -s "$source_dir/$name" "$bin_dir/$name"; then
      return 0
    fi
  done
  return 1
}

unit_complete() {
  for name in $2; do
    [ -f "$bin_dir/$name" ] || return 1
    cmp -s "$source_dir/$name" "$bin_dir/$name" || return 1
  done
  return 0
}

install_unit() {
  command_name=$1
  files=$2
  main_mode=755
  if unit_complete "$command_name" "$files"; then
    say "$command_name: up to date in $bin_dir"
    return 0
  fi
  if unit_differs "$command_name" "$files"; then
    if [ "$overwrite" -ne 1 ]; then
      say "$command_name: $bin_dir holds a different copy; left alone. Rerun with --overwrite once the owner agrees to replace it"
      return 0
    fi
  elif existing=$(command -v "$command_name" 2>/dev/null); then
    say "$command_name: already available at $existing; skipped"
    return 0
  fi
  if [ "$dry_run" -eq 1 ]; then
    say "$command_name: would install $files into $bin_dir"
    return 0
  fi
  if ! agreed "Install $command_name ($files) into $bin_dir?"; then
    say "$command_name: not installed. Ask the owner, then rerun with --yes"
    return 0
  fi
  mkdir -p "$bin_dir"
  for name in $files; do
    if [ "$name" = "$command_name" ]; then
      copy_file "$name" 755
    else
      copy_file "$name" 644
    fi
  done
  installed=$((installed + 1))
  say "$command_name: installed $files into $bin_dir"
}

install_unit git-pr "git-pr"
install_unit git-stack "git-stack git-stack-land.sh git-stack-report.sh git-stack-usage.sh"
install_unit gwrm "gwrm"

case ":${PATH}:" in
  *":$bin_dir:"*) ;;
  *) say "warning: $bin_dir is not on PATH. Add it, for example: export PATH=\"$bin_dir:\$PATH\"" ;;
esac

for needed in gh jq; do
  command -v "$needed" >/dev/null 2>&1 || say "note: $needed is not installed; git pr needs gh, and git stack merge needs gh and jq"
done

say "done: installed $installed"
