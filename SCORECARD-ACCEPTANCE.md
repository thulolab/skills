# Site scorecard | Required acceptance and release checks

Part of the [implementation plan](SITE-SCORECARD-PLAN.md). Deliver every section together.

## Google AI and branded data

Use the [Search Analytics contract](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) and [Google AI performance report](https://support.google.com/webmasters/answer/16984139). Carry type, scope and aggregation through request identity, imports, cache, history, replay and comparisons. Migrate old snapshots only where the original scope is known. Preserve originals for replay. Keep unknown scopes out of comparisons.

1. Request finalized property totals separately from date and page breakdowns. Match property, dates, filters and aggregation to overall web data. Limit AI breakdowns to page, date, country and device. Keep other surfaces out. Show page changes with both counts and coverage. Never reconstruct property totals by summing page rows.
2. Prefer API values. Preserve explicit measured zeros. A missing row, unsupported scope, insufficient volume or window crossing the start date yields a reason and no inferred zero. Keep valid current counts when only the earlier period is unavailable. Never silently shorten a window or substitute overall traffic on retry.
3. In AI dashboard exports, retain the original cell and parse zero, ~ and - as null with reason "zero or unavailable" until corroborated by matching source evidence. Mark affected results partial. Suppress dependent rates and changes. Show independently valid totals. Do not apply this ambiguity rule to verified API zeros.
4. Flag a comparable AI count above its overall count for reconciliation. Withhold the inconsistent subset and its changes. Keep the overall result. Missing AI data must leave the gate, brand and recorded prompts intact. Apply search freshness to Google AI and prompt freshness to recorded answers.
5. For brand comparisons use one classifier across both windows. Where either window predates availability, recompute both with identical aliases if possible. Otherwise retain any valid single-period split with its method and suppress the comparison. Treat missing classes as unknown unless explicitly measured.

Plant a cache collision between scopes, date boundaries on both start dates, missing previous data, a filtered property, mismatched aggregations, a zero CSV cell beside a valid count, measured zero API clicks, absent rows and unsupported scope. Assert that 80 AI clicks within 1,620 leave 1,620 total. The 40-prompt fixture has 22 observable traces and 14 retrievals, giving 63.64% with 18 unknown. An unlinked answer can name the brand. It cannot establish that the source went unused.

## Editorial and scoring checks

Update `skills/growth/thulolab-article/REVIEW.md`. Capture source URL, date and passage for each direct quote. Compare wording after documented whitespace and typographic normalization. Verify marked omissions against the surrounding passage. Exempt only verified, attributed spans from duplicate-text review. Flag altered quotes, missing attribution and unverified sources separately. Keep the surrounding prose in scope. Test an accurate quote, one changed word, an omitted qualifier and copied text outside a quote. Route disputes to a human. Keep this outside the Content mean.

At fixed eligibility, adding a failure can never increase the score. Assert that each active unit contributes exactly 1/K and that the registry matches the executed inventory. With 90%, 50% and a crashed applicable check, suppress the category. A footer-only referring domain counts once with documented template placement. Two domains with one confirmed owner remain two domains and one known owner. No statistical confidence interval for convenience samples.

## Evidence and scope

Use the supplied research handoff and its ledgers ahead of earlier root notes. The research team reports 37 publications, 1,066 pages, 852 claim entries, 471 sheets, 479 figures plus 20 continuation rows, and 365 formulas or rules. It records 248 open issues. A second reading did not cover 306 claim entries or 225 figure rows. Of 226 examples, 89 matched, 43 partly matched, 19 disagreed and 75 lacked a printed result. Treat uncertain examples as research evidence only.

- Equal check weights, missing-check suppression, windows, sample sizes and rating expiry are house choices. Siteimprove prints 0.495 with weights totaling 0.8. Normalization to 0.61875 is a separate calculation. Avoid copying inconsistent mobile weights and inverted failure shares.
- US8682892B1 prints T1 + (IS - T1) × M / IS. US10055467B1 prints (T1 + (IS - T1) × M) / IS. Preserve the difference. The edit example in US20260390542A1 gives 3/67, about 0.0448 on recount. Neither adjustment nor string similarity establishes quality.
- Exclude inferred dwell time, phrase models, personalized information gain, graph authority, traffic curves and ranking forecasts. Require observed data for all counts. Patent disclosures establish no deployment or calibration.
- Keep separate category scores and omit role filters. Plain text gives no clearance. Before public release, request counsel review of the actual design against [US10860594B2](https://patents.google.com/patent/US10860594B2/en) claims 11, 15 and 19 and [US10963470B2](https://patents.google.com/patent/US10963470B2/en) claims 1, 8, 10 and 14. Include history, gains and the absence of a combined SEO, accessibility and quality score. These related grants were reviewed for claims only. Record outstanding review in the PR.

## Automation and release

Use a clean feature worktree for implementation and validation. Leave the private research directory and planning notes in the original workspace. Do not stage them, change the checker or raise its byte limit. The research directory currently produces 22 size violations. Keep all runtime dependencies and examples self-contained in the pack.


Schedule weekly runs, monthly refresh and link export reminders with a per-site lock. Require explicit prompt and cost caps before paid calls. Reserve cost before dispatch including retries. Mark gaps at cutoff. Keep immutable private snapshots across checkouts. Commit atomically, deduplicate identical observations and advance each source independently only on newer complete comparable data. Replay with pinned versions. Ignore private imports, ratings and snapshots in Git. Exclude raw sessions from logs and snapshots. Mark search stale after 7 days, links and AI after 35 from observation. Reimport cannot reset age. Suppress stale alerts.

Add website installer and gate tests under `thulolab-website/tests` and end-to-end fixtures in `scripts/tests/scorecard.test.mjs`. Plant every fault above plus wildcard debt, a crash, filtered and stale builds, external failure, quota and auth errors, concurrent schedules, interrupted writes, policy changes and secret leakage. Assert strict exits, deterministic offline replay and unchanged release behavior.

Link new `SCORECARD.md` from SEO's `SKILL.md`. Include setup, exports, examples, formulas, recovery and kit upgrade. Archive older changelog sections to fit the byte limit before adding Unreleased.

```sh
node scripts/check-skills.mjs
node --test scripts/tests/*.test.mjs
node --test skills/growth/thulolab-website/tests/*.test.mjs
sh skills/engineering/thulolab-guardrails/tests/run.sh
sh hooks/tests/run.sh
```

Pilot on one authorized site. Reconcile totals, five URLs and five answer labels. Plant and repair a shared fault in isolation. Dry-run schedules, replay offline and roll back the kit. Attach redacted reports, suite results, costs, review time, upgrade steps and live versus fixture gaps to the PR. Leave merge to the owner.

