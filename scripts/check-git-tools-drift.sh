#!/bin/sh
set -eu

pack_root=$(cd "$(dirname "$0")/.." && pwd -P)
stamp="$pack_root/skills/engineering/thulolab-setup/assets/bin/SOURCE.txt"
dotfiles_home=${GIT_TOOLS_DOTFILES_HOME:-$HOME}
git_pr="$dotfiles_home/.config/git/bin/git-pr"
git_stack="$dotfiles_home/.config/git/bin/git-stack"
zsh_functions="$dotfiles_home/.config/zsh/.functions"

usage() {
  printf 'usage: check-git-tools-drift.sh [--stamp]\n' >&2
  exit 2
}

sha256_of() {
  if command -v shasum >/dev/null 2>&1; then
    shasum -a 256 | awk '{print $1}'
  else
    sha256sum | awk '{print $1}'
  fi
}

gwrm_block() {
  awk '
    /^# Remove the worktree checked out for a branch/ { on = 1 }
    on { print }
    on && /^_gwrm_has_merged_pr\(\)/ { finished = 1 }
    finished && /^}/ { exit }
  ' "$zsh_functions"
}

current_hashes() {
  printf '%s  git-pr\n' "$(sha256_of < "$git_pr")"
  printf '%s  git-stack\n' "$(sha256_of < "$git_stack")"
  printf '%s  gwrm-function\n' "$(gwrm_block | sha256_of)"
}

mode=check
case "${1:-}" in
  "") ;;
  --stamp) mode=stamp ;;
  *) usage ;;
esac

if [ ! -f "$git_pr" ] || [ ! -f "$git_stack" ] || [ ! -f "$zsh_functions" ]; then
  printf 'check-git-tools-drift: dotfiles originals not found under %s; nothing to compare\n' "$dotfiles_home"
  exit 0
fi

if [ "$mode" = stamp ]; then
  current_hashes
  exit 0
fi

[ -f "$stamp" ] || { printf 'check-git-tools-drift: missing %s\n' "$stamp" >&2; exit 1; }

if current_hashes | diff "$stamp" - >/dev/null; then
  printf 'check-git-tools-drift: ports match the dotfiles originals\n'
  exit 0
fi

printf 'check-git-tools-drift: the dotfiles originals changed since the ports were made\n' >&2
current_hashes | diff "$stamp" - >&2 || true
printf 'Re-port the changed tool into assets/bin, update GIT-TOOLS.md, then run: sh scripts/check-git-tools-drift.sh --stamp > skills/engineering/thulolab-setup/assets/bin/SOURCE.txt\n' >&2
exit 1
