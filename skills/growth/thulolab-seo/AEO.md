# AI answer audit

Use this part of [thulolab-seo](SKILL.md) for what an assistant actually said. For clicks and impressions from Google AI Overviews and AI Mode, use the [scorecard](SCORECARD.md#read-the-numbers). A traffic change alone tells you nothing about a particular answer.

For a supplied answer, inspect the wording, citations and dated sources directly. Report what the sources support and what is wrong or unresolved, then stop. For a trend, read the last comparable [recorded audit](#recorded-audits-for-the-scorecard). For a new panel, call the Skill tool with `openaeo:openaeo` for the audit method. If unavailable, report that gap. Keep existing evidence usable.

Work in `aeo/` in the site repo: `prompts.md`, `answers-<date>/<engine>/<id>.md`, `results.json`, `accuracy.md`, `competitors.md`, `searches.md`, `fixes/NN-<slug>.md`, `report.md`. Copy every number in a report from the certified audit and name its gaps: nothing reads these pages for you. What the owner gets is a [certified report](REPORTS.md) with the audit as its source.

For Google Search eligibility, grounding controls and citation disputes, use [SEARCH.md](SEARCH.md).

## 1. Prompts

- 35 to 90 discovery prompts that never name the brand, plus about 5 branded ones, kept apart in every count.
- Tag each: category words or buyer words; type (best, persona, price, alternatives, versus, how to); language.
- Write them the way people type: fragments, messy first-person lines, a long prompt with a follow-up.
- Reuse last run's prompts word for word. Fix a misread prompt once, note it, then freeze the set.
- A rival or brand whose name is an ordinary word gets a qualifier ("<rival> screen time app"), or the engine answers about something else.

Done when every prompt has an id and all three tags, and the frozen set is committed.

## 2. Answers

**ChatGPT**, logged out, one fresh browser context per prompt: open `https://chatgpt.com/?hints=search&q=<encoded prompt>`, wait for the answer, and save the `conversation/updates` network response. The capture steps and the scripts that read it are in `thulolab-aso` (PHASE-6-VISIBILITY.md). The raw responses hold session tokens, so their folder is git-ignored; commit only the extracted answers.

**Claude**, from an empty temporary folder, so it cannot read the project, its instructions or memory:

```bash
cd "$(mktemp -d)" && claude -p "<prompt> Answer as you would for a user asking this. Search the web if you would normally. End with the URLs you used." --model sonnet --setting-sources local --allowedTools WebSearch WebFetch
```

**Perplexity, Gemini, Google AI Mode, Copilot** sit behind sign-ins or bot checks. Write a paste pack for the owner and mark them "not run" until answers come back.

- Record engine, date, country and signed-in state with each answer. Country changes the result (observed: a non-US connection returned more Android apps, and one answer in the wrong language).
- One sample per prompt shows a direction. Take 3 for the 10 prompts closest to buying.
- After saving, open every answer file: it holds the prompt, a whole answer and its sources, or the line `Sources: none`. Observed: some saved files were corrupt and had been scored.
- Write how each engine was asked in `answers-<date>/settings.json`: `{ "claude": { "date": "2027-01-05", "country": "US", "signedIn": false } }`. A recorded audit keeps this in `audit.json`.

Done when this exits 0:

```bash
node .agents/skills/thulolab-seo/scripts/check-answers.mjs aeo --answers answers-<date> --since <last run's prompts.md> --before-scoring
```

It fails on a missing answer without a reason, a stub, one answer saved under two ids, a file it did not read, raw response data, a session token, a missing setting, and a panel outside 35 to 90 prompts (`--panel <n>` when the owner chose another size). Against the last run it fails on a reworded, dropped or added prompt. Give the reason for a gap in `<engine>/not-run.md`, and for a dropped or added prompt in `prompts.md`, one `- p07: <reason>` line each. With `--config seo/scorecard.config.json` it also fails on a discovery prompt that names the brand.

### Recorded audits for the scorecard

`make scorecard-refresh AUDIT=<date>` ([SCORECARD.md](SCORECARD.md)) freezes the prompts and the exact wrapper, and keeps `answers-<date>/audit.json` with one capture id, time, setting and search trace per answer. Run it again with the same date to resume. An ask that ended in a crash is not sent again until the owner settles it ([paid asks](SCORECARD.md#paid-asks)).

1. Fill each paste pack it names. `trace.complete` is true only when you saw every page the search returned. Leave an answer you could not get empty, with the reason in `missing`. Keep follow-ups and chats with earlier context or attachments out of the pack.
2. Start a reviewer with a fresh context window. It reads every answer file and writes `review.json`: `{ "version": 1, "reviewer", "freshContext": true, "date", "labels": { "<capture id>": { "named", "recommended", "loss", "competitors"?, "collision"? } }, "checks": [], "resolutions": [] }`. The values are yes, no or unknown. `date` is your own day. `capturedAt` is in UTC, so an answer may be dated one day after the review, and no more.
3. You check five labels across outcomes and engines, or all when there are fewer: `{ "capture", "by", "named", "recommended" }`. Settle each disagreement in `resolutions` with `{ "capture", "measure", "value", "reason" }`. Until then the measure is unknown, and a dispute over `recommended` on a buyer prompt refuses the audit. The first entry for an answer and measure counts, so correct that one. The checker is another person: the same name in other letters or spaces is not.
4. `facts.json` is required, with an empty `assertions` list when you checked nothing. It ties each checked claim to its `span` in the answer, its `citations` (`url`, `passage`, `date`, `support`) and the `truth` read from a dated primary source. A page can support a claim that is wrong today. A claim without a dated source that somebody read is refused: check it, or leave it out.
5. `fixes.json` maps every lost buyer prompt to a fix (`id`, `type`, `prompts`, `action`, `evidence`, `confirmed`, `owner`, `ship`, `recheck`, and later `asked`) or to an entry in `reasons`: `{ "prompt": "p09", "reason": "another kind of app" }`, one for each prompt. Add `"engine": "claude"` when it holds for one assistant only. A fix covers every assistant. The report lists the rest as a gap, and `STRICT=1` fails on it.

`freshContext` is the reviewer's own word: no script can check it. Two audits are compared only with the same prompts, wrapper and settings, and only on prompts both could observe. They are not compared when the models their answers show differ, in any sample, or when only one of them recorded the model. When neither did, the report says so.

Certify the audit before anyone acts on it or asks again:

```bash
node .agents/skills/thulolab-seo/scripts/check-answers.mjs aeo --answers answers-<date> --config seo/scorecard.config.json --certify example.com --earlier answers-<last date>
```

It writes `answer-audit.json` and its certificate into `answers-<date>/`, with a copy of the prompts and, for paid answers, of the ledger as `asks.json`. The report holds the rows, the totals of each engine, each prompt without a first answer as UNKNOWN, every buyer prompt lost in its first answer with its plan, each open one (lost only in a repeat, or a first answer nobody could judge), what was charged, and the change since the earlier audit. Leave `--earlier` out the first time. The earlier audit needs a certificate of its own. An audit in which no assistant answered any buyer prompt is refused: nobody can say how many it lost. An engine whose model, settings or questions changed is named and not compared. `--ledger <file>` names a ledger kept elsewhere. Commit the files, and read `certify.mjs explain` for what stays EVIDENCED or JUDGED ([ASSURANCE.md](ASSURANCE.md)). A run scored by hand in `results.json` is TESTED and cannot be certified.

## 3. Score

Record four things per answer, never merged into one number:

| Measure | Meaning |
|---|---|
| Retrieved | the engine's search returned one of our pages |
| Cited | the answer links to us |
| Named | the answer mentions the app |
| Recommended | the answer tells the reader to use it |

Report each measure over the primary answers where it could be observed. Show unknowns separately. A trace showing our page proves retrieval. Only a complete trace can establish absence. With 14 hits, 8 confirmed misses and 18 incomplete traces without a hit, report 14/22 retrieved and 18 unknown. A visible citation alone cannot prove retrieval.

Observed on one app: recommended in 12 of 14 answers where the search returned the app's page, and in 1 of 36 where it did not. When traces show a retrieval problem, investigate page availability and indexing before rewriting.

Label each lost answer once: not in the running, open ground (no app recommended), cited not picked, named not picked, wrong facts. Have a fresh-context agent label from the answer files alone, then check 5 of its labels against the text yourself. An app the assistant invented is not a recommendation.

Split every count by engine, language, prompt type, and category against buyer words.

Engines differ, so read each one's sources. Observed by 22 December 2026: ChatGPT returned aggregators, app sites, YouTube, Reddit and Google Play. Claude returned almost only App Store listings, so its fix was often the listing, which belongs to `thulolab-aso`.

`check-answers.mjs` reads the scores row by row. For a recorded audit they are in `review.json`. Otherwise run openaeo's `score_answers.py aeo --answers aeo/answers-<date>`, read each answer, fill its `recommended` list, and run it again. Add `"retrieved": "yes"` or `"no"` to a row when you saw the search trace, after the last run of `score_answers.py`, which drops it. Without it the count is unknown. An answer to a branded prompt always counts as named, because its file holds the prompt.

Done when `check-answers.mjs` exits 0 without `--before-scoring`, and the report's totals equal the counts it prints for each engine.

## 4. Wrong facts

Compare every claim about the app with the live listing and site. For each error, record the prompt, the quoted claim, the truth, the source page the engine used, and the owner of that page.

- An old address that redirects can keep feeding old facts. State the current fact in plain text on the live homepage, so something corrects it.
- List the facts that go stale at the next release (prices, free limits, languages, availability) and update every place on release day.

## 5. One name

A house rule. No source we opened says that one name raises visibility.

Renames split the entity: engines keep old store slugs and cannot join the names (observed after five store names in six weeks).

- Settle one store name and stop renaming.
- `alternateName` in the MobileApplication and WebSite JSON-LD lists every past and localized store name.
- One visible line on the homepage and in `llms.txt`: "On the App Store as <store name>". Ship it once that listing is live.
- Link the App Store by id only: `https://apps.apple.com/app/id<id>`, with a country code only when the link should open one country's store.

## 6. Fixes

Rank by buyer prompts each fix can move, those closest to buying first. Type each: OWN (our site or listing), CLAIM (a profile we can take), CORRECT (a wrong fact), EARN (someone else's page). Mark its evidence confirmed or hypothesis.

Each fix gets `fixes/NN-<slug>.md`: the prompts it targets, the evidence, what to build, acceptance criteria, the ship date, the re-ask date, and later the result.

Usual order (house default):
1. The homepage states in text what the app does, who it is for, free limits, price terms and availability. `llms.txt` repeats it so that the two agree. It is not a fix for a lost answer: [Google Search does not use it](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), read 2027-01-01. Other engines do not say.
2. Indexing of pages that already answer a lost prompt. When a page exists and no engine returns it, check Bing's crawl date first ([PUBLISHING.md](PUBLISHING.md#bing)).
3. Group buyer prompts by the question they ask. Check [existing coverage](COVERAGE.md) first. Improve the page that already answers it. For a genuine gap, use [Article](../thulolab-article/SKILL.md) for a guide or [site pages](CONTENT.md) for a product page. Send layout and interaction faults to [Website](../thulolab-website/SKILL.md).
4. Third-party pages the engines returned: directories, roundups, a video, a disclosed forum answer. Each one needs the owner's yes. A paid place is an advert: see [GUERRILLA.md](GUERRILLA.md).

Informational articles that target no lost prompt wait until the next measurement.

Write each fix and each reason for leaving a prompt in `answers-<date>/fixes.json`. Done when `check-answers.mjs aeo --answers answers-<date> --config seo/scorecard.config.json` exits 0: it fails on a lost buyer prompt without one.

## Re-ask

Count from the day the page or listing is live. Ask again 14 to 28 days later, and right after each App Store launch: the same prompts, the same way, into a new dated folder, certified with `--earlier`. Then record it for each page it asked about with `lifecycle.mjs answered --audit <folder>` ([LIFECYCLE.md](LIFECYCLE.md)). In `fixes.json` `ship` is the day it went live and `recheck` that window. Both stay null until it ships. Once `recheck` has passed, an audit is refused until the prompts were asked again: run `make scorecard-refresh AUDIT=<date>` and set `"asked": "answers-<date>"` in the fix. An audit whose own answers fall in the window needs no `asked`. The certificate names each day still ahead. This is the one rule for every re-ask, of a fix or of a new page. Keep the earlier results untouched. Write before and after into the fix file and `report.md`, retrieved first. Claim a gain only when the re-ask shows it, and name the sample size.

Between runs, watch:
- A GA4 channel group "AI assistants", placed above Referral, with source matching `chatgpt\.com|chat\.openai\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|claude\.ai|openai`.
- AI crawler requests against citations in Clarity.
- App Store downloads by web referrer.

## Report limits

End with what was not run, sample sizes, country, date, and which conclusions are hypotheses.
