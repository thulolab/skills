---
name: thulolab-verify-seo-formal
description: "Machine-checked proofs behind certified thulolab-seo outputs. Use when adding or changing an SEO script or output, opportunities.py, certify.mjs, next-month.py, lifecycle.mjs, owner-report.mjs, page-groups.ts, baseline.ts, release*.ts, public-pages.ts, anything under scripts/assurance or verification/seo, a threshold those rules use, or when a proof, mutant or drift check fails."
---

# Prove the SEO rules

An output such as the opportunity list is accepted by a small checker that ships with the skill. Dafny proves that the checker accepts exactly the outputs the rules allow. Run from the repo root with Node 22 or newer.

```sh
node scripts/prove-seo.mjs setup
node scripts/prove-seo.mjs all
node scripts/prove-seo.mjs mutations
node --test scripts/tests/seo-*.test.mjs
node scripts/check-seo-coverage.mjs --final
node scripts/check-seo-drift.mjs
```

`all` runs `proofs`, `models` and `correspondence`, which also run alone. For one area run `node scripts/prove-seo.mjs <area>`, `mutate <area>` to break its rules, and the tests that name the script you changed: `node --test $(grep -l opportunities.py scripts/tests/*.test.mjs)`. The proof does not read the script itself, so only those tests tell a wrong script from a right one. `correspondence` covers `budget`, `public-pages`, `release`, `run-store` and `schedule`. `setup` downloads the pinned Dafny (about 55 MB) and TLC (about 5 MB) into `.scratch/tools`. Both are MIT, with checksums in `verification/seo/tools.lock.json`. TLC needs Java 21. Ask the user before the first download. Use this archive, not the deprecated Homebrew formula.

## What is proved

`verification/seo/registry/<area>.json` is the record for each area: every property with its promise, its lemmas or model rules, and the broken variant that must fail for it. The fields of the area hold for each of its properties: the code and functions it covers, its assumptions, and the last review with its commit and digest. Read it first.

[AREAS.md](AREAS.md) says for each area what goes wrong when it breaks, how far the proof reaches, what it leaves out, and how the rule reaches the code that runs. Read the row of an area before you touch it.

A `run-store`, `lock`, `budget`, `schedule` or `lifecycle` property backed by a lemma holds at every size. One backed only by a model rule holds inside the bounds in that table, so never call it proved beyond them. What we trust without proof is in [ASSUMPTIONS.md](ASSUMPTIONS.md).

## Every output has a class

`verification/seo/outputs/<family>.json` lists each thing the SEO skills write, print or send: its producer, consumers, owner, trusted parts and one class for each promise. `verification/seo/surfaces.json` counts the writes, network and process calls in each producing file. `node scripts/check-seo-coverage.mjs` finds those calls itself and fails on any that are not listed.

- `class` is what holds today. `target` is what the named stage still has to reach.
- A path in the website kit names the source. Run the copy inside an installed site, where the kit's own tests also run.
- `acceptance` reads the owner's file and refuses a wrong one. A test suite never does. `seo-acceptance-*.test.mjs` plants the faults.
- PROVED and CERTIFIED need `certify.mjs check`.
- `"about": "tool"`: a part of the pack itself, with `tests` and no acceptance.
- `--final` refuses every pending output. Run it before a release that claims the work is finished.
- **`is not registered`** or **`now has`**: a script gained an output. Describe the output first, then correct the count.
- The scan reads the code and cannot see a write reached through a computed name. List such an output by hand.

## What others say

Nothing proves a claim about Google, Bing or Cloudflare. `verification/seo/guidance/claims.json` lists the 41 claims that were checked, each EVIDENCED or UNKNOWN, with its limit and the page or test that holds it. `sources.json` has the address and the day each source was read. `node --test scripts/tests/seo-guidance-regressions.test.mjs` fails when a page brings a refused claim back, or states something from outside without the day it was read.

- To change a page's claim, open the source again, then change the page, the claim and both dates. A source that will not open supports nothing.
- It finds the refused wording and near variants. Another wording of the same claim gets through, so read a new external claim against the list.
- It finds a link or a price without a date. A bare "Google says" without a link gets through. `pending` names pages that still have undated links.

## Does the skill help?

No proof answers that. A blind comparison of two versions can, and `check-seo-trials.mjs` holds it to rules fixed before the first reply. Prompts, files, replies and grades stay in a private folder outside git.

```sh
node scripts/check-seo-trials.mjs validate --trials <folder>
node scripts/check-seo-trials.mjs freeze --candidate <commit> --trials <folder>
node scripts/check-seo-trials.mjs deterministic --phase pilot --trials <folder>
node scripts/check-seo-trials.mjs summarize --phase pilot --trials <folder>
```

- `freeze` hashes every file, the two commits and the analysis code. An edit after it is refused, so a change means a new folder and new replies.
- Run `deterministic` before anybody grades. Leave out `--phase` for the full run.
- `summarize` exits 0 for a pass, 1 for a failure and 2 for inconclusive. One critical failure fails the release at any mean. The pilot decides nothing.
- It trusts two things it cannot see: that a reader who says `sawCondition: false` tells the truth, and that the runner kept each agent apart.
- It never starts an agent. Runs that cost money wait for the owner's yes.

## Read the result

- **`verified, 0 errors`, then `shipped checker matches`**: the proof holds and the installed checker came from it.
- **`proof failed`**: Dafny prints the file and line of the lemma. Ask whether the rule was meant to change. If not, the edit is the bug. Keep the lemma.
- **`changed since commit`**: covered code moved, by any edit, right or wrong. Read its diff against `Policy.dfy` and pass the tests of the area, then refresh the record as below. `refresh` runs no test.
- **`shipped checker differs`**: read the diff of the files it names and pass the tests of the area first, because `generate` takes the files as they are, also a wrong one. Then run `node scripts/prove-seo.mjs generate`. Never edit `scripts/assurance/kernel` or a file in `scripts/assurance/manifest` by hand.
- **`Invariant ... is violated`**: TLC prints the steps that break the rule. Read them with `/statechart`, then replay them against the real code as a test. If the code cannot do it, the model is wrong.
- **`reached N states`**: the bounds moved. Say why before you record the new number.
- **`the code and the proved rule disagree`**: it prints the case. Run that case by hand.
- **`MISSED`**: a planted fault got through. Strengthen the lemma. The run of a broken model checks only the rule in `caughtBy`, because one fault can break several and TLC names the one it meets first.
- **A correspondence test fails**: the real script and the proved rule disagree. Replay that CSV by hand, then decide which one is wrong.

Report a product bug separately, with the input that shows it. Fix it in its own branch, apart from proof upkeep.

## Keep the records in sync

`node scripts/check-seo-drift.mjs` fails when a proof may no longer describe the code. It needs the whole git history and no Dafny. It compares each area with the commit of its last review: the covered code and every file that code loads directly, the specification, models, broken variants, comparison, readers and tool versions. It also checks that covered functions are still where the registry says, that the shipped checker came from this specification, and what `verification/seo/drift.json` lists:

- `protects`: the broken variant each domain must keep. `waits` names the stage that still owes one.
- `state`: every file that names a protected file and writes something, or calls its writer. A new one fails until somebody has read it against the proof.
- `testedHereOnly`: the tools. Any other output needs an acceptance an installed copy can run.
- `commands`: what CI has to run. A job that is gone or may fail without stopping the run is refused.

After you read the changes and committed them, one command renews a record:

```sh
node scripts/check-seo-drift.mjs refresh <area> --by "<your name>" --outcome "in sync" --reason "<what you read and why the proof still describes it>"
```

It lists what changed, runs the proof and the broken variants in a clean copy of the commit, and writes the commit, digests and review only when both pass. Commit that file on its own.

- `--outcome "in sync"`: only code changed, and the verification still describes it. `"updated"`: the verification changed too.
- A bug or a blocked proof keeps the old record, so the check stays red until it is fixed.
- A model that reaches fewer states also needs `--smaller-model "<why>"`.
- **`is not in the history of this branch`**: a rebase or a squash replaced the commit. Refresh the area after the last rebase, never before it.
- Never type a commit, a digest or a review into the registry.

CI runs each part as its own job in `.github/workflows/seo-assurance.yml`, with the commands above. The browser job runs `node scripts/test-without-skips.mjs scripts/tests/view-page.test.mjs`, where a skipped journey fails. The live job drives each journey of `thulolab-verify-seo` that needs no site packages and no browser. Run the others here before a merge.

## Change a rule on purpose

1. Change `specifications/<area>/Policy.dfy`, the lemma that states the promise, and the script.
2. Raise `specification.version` in the registry. Old certificates turn stale, as they should.
3. When another area rests on this one (`kernel.reuses` in its registry), prove that area again too.
4. Keep one mutant for each rule in `mutations/<area>.json`, with the lemma that must catch it. Name one in `mutation` of each property.
5. Run `generate`, then all the commands above. Refresh the area last.

Use `maintain-formal-verification-skill` after a refactor of covered code and every four weeks.
