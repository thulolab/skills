---
name: thulolab-article-sources
description: "Prove the evidence and outside link rules of the thulolab-seo article checker over every case in their scope. Use when changing article-evidence.mjs, the evidence or outside fields of an article record, or how nofollow, sponsored and ugc are decided."
---

# Prove the evidence and link rules

Run from the worktree root with Node 22 or newer. It takes about a minute of processor time, writes only to a temporary folder and removes it.

```sh
.agents/skills/thulolab-article-sources/prove.mjs
```

## What it proves

| Property | Harm if it breaks | Code | Scope |
|---|---|---|---|
| Every outside link carries the mark its relation calls for | A source we trust is marked as one we do not trust, or a paid link passes as a free one, which Google treats as spam | `relFault`, `renderedRels` | 4 relations, every set of 8 `rel` words, 3 separators, both cases, both quote marks, both attribute orders |
| Two evidence records need a story and a study or figures from distinct sources | A page of plain advice, or one with a source nobody read, passes as complete | `evidenceFaults` | two records of 4 kinds with every set of 6 flaws, shared or separate sources, 5 relations for the first source, 5 states of one extra link |
| Two parts of one page are one source | One page cited as `#a` and `#b` stands in for two sources, or a paid page is evidence under another `#part` | `evidenceFaults` | no part or two parts on each of two sources, shared or separate pages, 5 relations for a listed link to any part |
| Link words name more than the kind of thing | "a study" tells the reader nothing about what they will open | `vagueLinks` | 10 things with 7 openings, 3 set phrases, both cases, alone and followed by a name |
| A reason for omitting both needs 20 trimmed characters and leaves link checks in force | A short excuse or an unexplained outside link passes | `evidenceFaults` | 0, 1, 19, 20 and 21 ASCII characters, with and without padding, one absent, cited or undeclared link |

It runs the real functions on every case and compares them with rules written a second time in `prove.mjs`. No verifier for plain JavaScript was found worth its setup here, and the scope is small enough to try completely. Outside that scope it proves nothing: three or more records, other `rel` words, broken HTML, other link words, reading the file (`checkEvidence`), and whether a story is true. Tests in `scripts/tests/article-evidence.test.mjs` cover the first command line path of those.

Then it breaks the code in 19 ways and has to catch each one. A proof that cannot fail shows nothing.

## Read the result

- `holds` and `caught` on every line, then `Proved.`: done.
- `BROKEN`: one case in plain words. Look it up in SOURCES.md. If the code is wrong, fix the code. If the rule was changed on purpose, change `GUIDANCE` or `expected` in `prove.mjs`, never only to make it pass.
- `MISSED`: the scope no longer reaches a rule. Widen the scope.
- `STALE`: the code was reworded. Write that break again against the new words.
- `CHANGED`: the code differs from what was last confirmed.

## After a change

1. Read the diff of `skills/growth/thulolab-seo/scripts/article-evidence.mjs`.
2. A new relation, flaw, kind or field goes into the lists in `prove.mjs`, with a break of its own.
3. Run it. When only `CHANGED` is left and the lists describe the code, write the new value below. It is a hash of the content and not a commit, because pull requests here are squashed.

Last checked at `405f4c0`. The proof calls the predicates directly. The CLI maps `record.outside` to the local parameter `links`. The internal link audit, narrative checks in `article-told.mjs` and the adequacy of a reason are outside these bounds. Use [the article verifier](../thulolab-verify-seo/SKILL.md) for integration tests. Record the checked commit alongside the content hash after rerunning.

Confirmed content: `4b704bdb324fbda9`
