---
name: thulolab-verify-seo
description: "Verify the thulolab-seo article, lifecycle and owner report CLIs. Use when changing draft, archive, editor, reader, lifecycle or report checks. Run positive and planted-failure journeys locally."
---

# Verify the article checker

## Launch

Run from this worktree's root with Node 22.18 or newer and Python 3.9 or newer. No packages, credentials or site build are needed. Each command exits on its own.

```sh
node --version
python3 --version
```

## Doctor

```sh
node --check skills/growth/thulolab-seo/scripts/check-article.mjs
node scripts/check-skills.mjs
```

Require exit 0 and a nonzero skill count after `pack ok`.

## Drive

Read [the feature map](features/README.md). Run the helper below once. Each run uses a private temporary directory. It exercises the real CLI and the repository's article tests, including both accepted and rejected inputs. Keep the working tree stable while running. Run the [browser journey](features/contents.md) separately with Chrome. A CLI pass alone leaves that journey unverified.

## Evidence

Read `run.log` and both `input.md` and `question.txt` in the printed `.scratch/article-proof-*` directory. Check commands, exit codes, matching hashes, both archive outcomes and named tests with zero failures. A draft-only pass cannot certify a finished article. The test records simulate reviewers. They cannot establish factual accuracy, reviewer independence in the real world, or publication approval.

## Cleanup

The helper removes its temporary drafts and readings even on test failure. Confirm the printed directory still holds all three proof files. Leave it in place. No process remains to stop.

## Helpers

```sh
.agents/skills/thulolab-verify-seo/verify.py
```
