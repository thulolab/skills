# Extra checks

`scripts/verify.sh` covers every repo. Add these when they apply.

## TypeScript repo

After the ESLint dependencies are installed, run `sh .thulolab/bin/thulolab-check --all`. Exit 2 with `node_modules/.bin/eslint is missing` means the dependencies are not installed yet; exit 2 never means clean. Then prove the staged path with a fixture that never touches the working tree:

```bash
blob=$(printf 'export function wait(run: () => void) {\n  setTimeout(run, 10);\n}\n' | git hash-object -w --stdin)
git update-index --add --cacheinfo "100644,$blob,ThulolabFixture.ts"
git hook run pre-commit
git update-index --force-remove ThulolabFixture.ts
```

Done when `git hook run pre-commit` exits 1 and prints `[no-timers]`.

## Repo with git-lfs

```bash
git lfs env | grep -i hooks
ls .githooks
git hook run pre-push < /dev/null
```

Done when `.githooks` holds `post-checkout`, `post-commit` and `post-merge`, and `git hook run pre-push` exits 0 with git-lfs installed. Without git-lfs the hook exits 2 and says to install it.

## Existing hooks kept

`ls .githooks/*.d` shows each earlier hook as `50-existing`. Stage a clean file, commit it, and expect the old hook's own output after the check passes.

## Claude plugin

Open the repo in Claude Code, accept any marketplace or plugin prompt, and confirm in `/plugin` that `thulolab@thulolab` is enabled. Check the prompt wording at use time. In the pack repo, `sh hooks/tests/run.sh` pipes sample payloads through every hook script and asserts the exit codes, and `claude plugin validate .` checks both manifests.

## The check on one file

```bash
sh .thulolab/bin/thulolab-check --files path/to/File.swift
```

Exit 0 means that file is clean. The plugin runs exactly this after each edit.
