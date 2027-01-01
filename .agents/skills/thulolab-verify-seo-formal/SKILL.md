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

`all` runs `proofs`, `models` and `correspondence`, which also run alone. `mutate <area>` breaks the rules of one area. `setup` downloads the pinned Dafny (about 55 MB) and TLC (about 5 MB) into `.scratch/tools`. Both are MIT, with checksums in `verification/seo/tools.lock.json`. TLC needs Java 21. Ask the user before the first download. Use this archive, not the deprecated Homebrew formula.

## What is proved

`verification/seo/registry/<area>.json` is the record for each area: every property with its promise, its lemmas or model rules, and the broken variant that must fail for it. The fields of the area hold for each of its properties: the code and functions it covers, its assumptions, and the last review with its commit and digest. Read it first.

| Area | Harm if it breaks | Scope | Left out |
|---|---|---|---|
| `opportunities` | a page that earns clicks gets a new title, or a page silently leaves the list | any number of pages, any whole counts, any decimal position | reading CSV and JSON, whether Google's numbers are right, the order of pages that tie, whether the advice helps |
| `forecast` | an article is planned for a month that never rises, or on a year nobody measured | any number of series and readings, medians in exact numbers | reading CSV and JSON, the day count, whether Trends is right, whether the rise comes back |
| `experiments` | a title that works is changed, or the result is read against the wrong weeks | any list the `opportunities` checker accepts, any dates | whether the new title is true, whether only the title changed, the result of the test |
| `quotes` | a lookup costs more than the owner agreed to, or is run for another rival | any price, limits and approval, in whole millionths of a dollar | whether the owner said yes, whether the lookup keeps its limits, the real bill |
| `keyword-decisions` | a page is built for a search nobody makes, or beside one that answers it | any number of phrases, groups, sources and quotes | whether phrases ask one question, whether a page fits, the exports, the match against the build |
| `product-brief` | a page promises what the app cannot do, nobody decided to make it, or it ranks us first and hides who wrote it | any brief, with any number of rivals | whether the evidence is true and the promise good, whether two names are two people, a comparison the brief does not declare, whether a claim about a rival is fair |
| `scorecard` | a half-tested build shows a better score, a fault is left out of the work list, a drop in clicks is hidden, a part of the report is left out or changed afterwards, or a page leaves Google's index and the report stays silent | any number of pages, checks, tasks, domains and days, in exact fractions. A printed number may differ by 0.000000001 | whether the checks, Google and the reviewers are right; the pages nobody inspected, which are only counted as UNKNOWN; the indexed count, which no API gives; navigation, the gate verdict, answer figures and the count of one page, which a digest holds to the sealed run and no proof works out again; a first date when work moves to another task; the printed wording; the script's own code, which the checker judges by its output |
| `answer-audit` | a total or the list of losses hides a missing answer, a lost buyer prompt has no plan, or two audits that asked different things are compared | any number of engines, prompts, answers, claims, fixes and paid asks | reading the files, whether the engine said it, whether a label or a source is right, whether two names are two people |
| `article-records` | a draft nobody read, an open finding, a dropped question, a fact reader who found no planted error or an answer only the front matter holds goes to the owner as ready | any number of rounds, readers, findings, questions, claims, planted errors and quotations | reading the files, the rules that only `finish.mjs` runs on links, style and evidence, whether readers are fresh and honest, whether a source is true, the links and the built page |
| `run-store` | the owner reads an old scorecard as the current one, or a limit deletes the newest run | the ordering and pruning rule for any number of runs; storing, pruning, crashing and reading in every order for 2 writers, 1 reader and 4 runs, and for 3 runs with one file taken out by hand | power loss on a disk that ignores `fsync`, network folders, a run taken out before any history named it, an older release's history edited before the upgrade, two writers at once (the lock is its own area) |
| `budget` | the owner pays more than the cap, or twice for one answer | the admission rule for any ledger, price and order of events; two sessions, three asks, two retries, one crash and four sends in every order | what the provider really bills; `budget.mjs` itself, which is compared with the rule on sampled ledgers |
| `lock` | two scorecards write for one site and lose each other's history or spend twice | 4 processes and up to 3 crashes at any step; a run that keeps trying gets its turn. `retired` holds the old takeover, which must keep failing | a model only, no proof for more processes; network folders; a run of the older skill starting in the same instant |
| `index-loss` | the owner is told to wait while pages leave the index, or a part sample is reported as steady | any number of pages, any whole counts, any dates | reading JSON, whether Google's counts and states are right, whether a listed removal was meant, whether the limits suit a site, the cause, whether pages come back |
| `schedule` | a batch goes out on one day, a translation goes out alone, or a stopped run leaves half the dates | any number of articles, dates and limits, and the plan search; writing for 3 runs, 3 files and 2 edits by hand, with a stop at any step | reading the articles, reviews, the kit's planner and writer, which are compared and tested |
| `release` | a page goes live early or without its review, a back-dated batch goes out at once, or the release day is never checked | any number of articles and days | reading the articles and the review file, drafts in the build, the clock |
| `public-pages` | a hidden page is in the sitemap, a page nobody can reach ships, or a redirect ends nowhere | any number of pages, links, feeds, redirects and language links of one build | reading the HTML, which the kit does and tests cover, whether the facts in structured data are true, what the live host sends, how Google treats the pages |
| `lifecycle` | a page is reported as live, submitted or indexed on a record of another text, build or address | any record of one page. The ladder in the real world: 3 texts and 6 events outside, in every order, while no older build goes back live | whether a command ran as recorded, what the host and Google showed, the owner's yes, files of the page that nobody listed |
| `reports` | the owner acts on a number nobody measured, a judgement dressed as a fact, or advice without evidence | any number of sources, facts, recommendations and opinions, and the exact text that is printed | whether the advice helps, whether the facts shown are the ones that matter, a claim worded around the word list, the sentences around a value, whether two names are two people |
| `page-groups` | a site floods Google with thin pages after one yes, or in small steps | any number of pages, groups and approvals, and any order of steps | reading the build, the JSON and git, whether an approval or its numbers are true, articles, whether the pages are any good |
| `baseline` | a new page or a new fault ships because an old one was forgiven | any number of pages, rules and faults, and any number of accepted changes in a row | reading the JSON and git, whether two messages are the same fault, whether the person named agreed, `check-schema.ts`, which counts the faults the baseline names |

The areas reach running code differently. Every area with a `kind` ships the checker Dafny generated. `run-store` and `budget` ship one for what they write, while the code that prunes and admits is written by hand and compared. `keywords` is one record and one certificate for seven outputs: phrases, groups, decisions, rejections, rival rows, windows, and the results pages and threads behind them. In `index-loss` the script that makes the output runs that checker's own rules too, so no rule is written twice. `scorecard` includes that area: its checker rebuilds the question from the stored run and wants the same answer, so a change in `index-loss` needs both areas. `page-groups` and `baseline` do not run it in the gate: the kit runs on Node, and the JavaScript Dafny makes is one 56 KB file that needs the `bignumber.js` package. `page-groups.ts` and `baseline.ts` are written by hand, so never call them proved. `seo-page-groups-correspondence.test.mjs` and `seo-baseline-correspondence.test.mjs` run them beside the generated checker on every case of a small world, and plant faults that they have to notice. A rule that changes needs a case there. `release` works the same way, through `seo-release-eligibility.test.mjs`. `schedule` does both: `certify.mjs` runs the generated checker on each plan, and `seo-schedule-properties.test.mjs` compares the kit's own `release-plan.ts` with it. Its generated planner is not shipped. Only `prove-seo.mjs schedule` compares that one. `public-pages` and `page-groups` do both too: the gate runs the kit's own `public-pages.ts` on each build, `seo-public-artifacts.test.mjs` compares it with the shipped checker, and `--certify` hands the record of a release to that checker. The reports that `answer-audit` and `article-records` check are written by hand, such as `answers-report.mjs` and the rounds check in `finish.mjs`: TESTED, and compared with the checker on planted faults.
The areas reach running code differently. Every area with a `kind` ships the checker Dafny generated. `run-store` and `budget` ship one for what they write, while the code that prunes and admits is written by hand and compared. `keywords` is one record and one certificate for seven outputs: phrases, groups, decisions, rejections, rival rows, windows, and the results pages and threads behind them. In `index-loss` the script that makes the output runs that checker's own rules too, so no rule is written twice. `scorecard` includes that area: its checker rebuilds the question from the stored run and wants the same answer, so a change in `index-loss` needs both areas. `page-groups` and `baseline` do not: the kit runs on Node, and the JavaScript Dafny makes is one 56 KB file that needs the `bignumber.js` package. `page-groups.ts` and `baseline.ts` are written by hand, so never call them proved. `seo-page-groups-correspondence.test.mjs` and `seo-baseline-correspondence.test.mjs` run them beside the generated checker in `verification/seo/correspondence/` on every case of a small world, and plant faults that they have to notice. A rule that changes needs a case there. `release` and `schedule` do both. For `release`, `seo-release-eligibility.test.mjs` compares the kit's own `release.ts` and `release-pace.ts`, and `last-release.ts --certify` hands the list of one day to the shipped checker. For `schedule`, `certify.mjs` runs the generated checker on each plan, and `seo-schedule-properties.test.mjs` compares the kit's own `release-plan.ts` with it. Its generated planner is not shipped. Only `prove-seo.mjs schedule` compares that one. `public-pages` does both too: the gate runs the kit's own `public-pages.ts` on each build, `seo-public-artifacts.test.mjs` compares it with the shipped checker, and `public-pages.ts --certify` hands the record of a release to that checker. The reports that `answer-audit` and `article-records` check are written by hand, such as `answers-report.mjs` and the rounds check in `finish.mjs`: TESTED, and compared with the checker on planted faults.

`lifecycle` rests on the certificates of `public-pages`, `article-records`, `schedule`, `index-loss` and `answer-audit`, which `certify.mjs` checks again each time. It holds no copy of their rules. `lifecycle.mjs` records the steps and is TESTED. One kind covers three outputs: the ladder, and for that page the live report and the IndexNow record.

`reports` rests on the certificates of every other kind but `history`, `page-groups` and `baseline`. The proof covers the printed text itself: each piece of each line is a fixed phrase, an id, a typed word or a value of a source. One kind covers two outputs, the owner's report and its recommendations. `report_offers.py` turns a certified output into statements, and `report_days.py` names the oldest day behind it, and for a scorecard the day of each part, never the day of the certificate. `reports.py` reads the values again and hands them to the checker, which never opens a source. Add a sentence there when a source gains a field worth telling.
`reports` rests on the certificates of every other kind but `history` and `release`. The proof covers the printed text itself: each piece of each line is a fixed phrase, an id, a typed word or a value of a source. One kind covers two outputs, the owner's report and its recommendations. `report_offers.py` turns a certified output into statements, and `report_days.py` names the oldest day behind it, never the day of the certificate. `reports.py` reads the values again and hands them to the checker, which never opens a source. Add a sentence there when a source gains a field worth telling.

`answer-audit`, `article-records` and `reports` judge finished files and have no TLA+ model. Crashes and competing asks belong to `budget` and `lock`.

The upgrade of older projects (`upgrade.mjs`, `sweep.mjs` and their `upgrade-*.mjs` files) has no area either. It is TESTED: `seo-upgrade.test.mjs` lets the code of commit 559096a write the old records, upgrades them without a proof tool on the PATH, and stops the upgrade at every write. Every certificate it issues comes from `certify.mjs issue`.
A baseline gets a certificate when it is adopted or pruned, and the page groups get one from `check --certify`. The gate judges both on every run, and the commit hook compares them with git.

A `run-store`, `lock`, `budget`, `schedule` or `lifecycle` property backed by a lemma holds at every size. One backed only by a model rule holds inside the bounds above, so never call it proved beyond them. What we trust without proof is in [ASSUMPTIONS.md](ASSUMPTIONS.md).

## Every output has a class

`verification/seo/outputs/<family>.json` lists each thing the SEO skills write, print or send: its producer, consumers, owner, trusted parts and one class for each promise. `verification/seo/surfaces.json` counts the writes, network and process calls in each producing file. `node scripts/check-seo-coverage.mjs` finds those calls itself and fails on any that are not listed.

- `class` is what holds today. `target` is what the named stage still has to reach. Delete the target once it is reached.
- A path in the website kit names the source. Run the copy inside an installed site, where the kit's own tests also run.
- PROVED and CERTIFIED need a `certify.mjs check` command. An existing check that proves less goes in `check`, and the output stays pending.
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
- **`proof failed`**: Dafny names the lemma. Ask whether the rule was meant to change. If not, the edit is the bug. Keep the lemma.
- **`changed since commit`**: covered code moved. Read its diff against `Policy.dfy`, then refresh the record as below.
- **`shipped checker differs`**: run `node scripts/prove-seo.mjs generate`. Never edit `scripts/assurance/kernel`, the folders in `verification/seo/correspondence` or a file in `scripts/assurance/manifest` by hand.
- **`Invariant ... is violated`**: TLC prints the steps that break the rule. Read them with `/statechart`, then replay them against the real code as a test. If the code cannot do it, the model is wrong.
- **`reached N states`**: the bounds moved. Say why before you record the new number.
- **`the code and the proved rule disagree`**: it prints the case. Run that case by hand.
- **`MISSED`**: a planted fault got through. Strengthen the lemma.
- **A correspondence test fails**: the real script and the proved rule disagree. Replay that CSV by hand, then decide which one is wrong.

Report a product bug separately, with the input that shows it. Fix it in its own branch, apart from proof upkeep.

## Keep the records in sync

`node scripts/check-seo-drift.mjs` fails when a proof may no longer describe the code. It needs the whole git history and no Dafny. It compares each area with the commit of its last review: the covered code and every file that code loads directly, the specification, models, broken variants, comparison, readers and tool versions. It also checks that covered functions are still where the registry says, that the shipped checker came from this specification, and what `verification/seo/drift.json` lists:

- `protects`: the broken variant each domain must keep. `waits` names the stage that still owes one.
- `state`: every file that names a protected file and writes something, or calls its writer. A new one fails until somebody has read it against the proof.
- `testedHereOnly`: outputs that only a test in this repository checks. A new output needs an acceptance an installed copy can run, or a line here.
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

CI runs each part as its own job in `.github/workflows/seo-assurance.yml`, with the commands above. The browser job runs `node scripts/test-without-skips.mjs scripts/tests/view-page.test.mjs`, where a skipped journey fails.

## Change a rule on purpose

1. Change `specifications/<area>/Policy.dfy`, the lemma that states the promise, and the script.
2. Raise `specification.version` in the registry. Old certificates turn stale, as they should.
3. When another area rests on this one (`kernel.reuses` in its registry), prove that area again too.
4. Keep one mutant for each rule in `mutations/<area>.json`, with the lemma that must catch it. Name one in `mutation` of each property.
5. Run `generate`, then all the commands above. Refresh the area last.

Use `maintain-formal-verification-skill` after a refactor of covered code and every four weeks.
