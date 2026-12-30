# Site scorecard | Implementation plan

**Ship one release on `feat/site-scorecard`.** Update `skills/growth/thulolab-seo` for collection, scoring, history and reporting. Update `skills/growth/thulolab-website` for the kit, gate and site commands. Reuse article review, ASO and live verification. No new skill or router entry. Edit the repository copies only.

Update thulolab-article for quote review. Deliver all seven measures, review queues, recurring runs, replay, migration and tests in one PR. Local-only runs must work.

## Plan score | 93/100, previously 91

| Criterion | Before | Revised | Basis and remaining risk |
|---|---:|---:|---|
| Measurement validity | 24/25 | 24/25 | Human relevance labels still vary. |
| Comparability | 19/20 | 20/20 | Match populations, dates, scopes and observable outcomes. |
| Actionability | 19/20 | 19/20 | Some causes remain unknown. |
| Operational feasibility | 16/20 | 16/20 | Pilot effort and data access remain uncertain. |
| Verification | 13/15 | 14/15 | Added source failure and arithmetic tests. Live checks pending. |

This rates the specification. No implementation or live validation is assumed. All thresholds below are configurable house defaults. Never produce a combined site score, ranking prediction, traffic promise or automatic edit.

## 1. Start with the acceptance report

Start with synthetic golden text and JSON. Trace each fraction to record IDs. Abbreviated example

```text
example.com   Dec 29 build   Gate FAIL   Report partial
Technical        96%   +2 pp matched   38 checks
Content          89%   -1 pp matched   14 checks
Search           84,000 impressions   1,620 clicks   1.93% CTR
  of which Google AI   4,000 impressions   80 clicks
Brand clicks     150   Other 1,350   Unknown 120   Google   92.59% covered
Linking domains  8 good / 10 reviewed / 46 sampled   36 pending
Prompt audit     ChatGPT   retrieved 14/22 (18 unknown)   cited 9/40   named 11/40   recommended 6/40

Fix first
P0  /pricing   Unexpected noindex   214 prior clicks   Remove, rebuild and verify live.
P1  /old-guide   Broken from 3 pages   Update 1 navigation target and recheck all 3.
P2  Descriptions   10/40 fail, 2 known   +1.79 content points if all clear.

```

Show three fixes, count remaining tasks, name the detail command and give a reason and recovery action per gap. Always show gate status, source dates, classifier, scope and sample sizes. A clean result says which checks completed. An incomplete run cannot say the site is clean. Keep findings, hypotheses and missing inputs separate.

## 2. Establish the command and data contract

From the site root expose the following targets. Install an idempotent Make include through the website installer. Preserve local targets, detect collisions and resolve the installed SEO skill from the site's skill path with an explicit override. No hardcoded home directory.

```sh
make scorecard
make scorecard-refresh
make scorecard-replay RUN=<run-id>
make scorecard-detail RUN=<run-id>
```

Implement `scripts/scorecard.mjs run|refresh|replay|detail` in SEO. Support `--site`, `--config`, `--run`, `--json`, `--strict` and `--offline`. Pass arguments without shell interpolation. Keep JSON alone on stdout in JSON mode. Put progress on stderr. Expose the same options through the targets. Add help and small valid input examples.

- **Run** builds once, runs the full gate, collects read-only search data and imports dated link samples, ratings and approved AI audits. Offline mode uses local imports. Never start paid calls on run.
- **Refresh** also prepares the link review queue, collects authorized AI samples, generates paste packs and imports completed responses. Resume by audit ID without repeating paid work. Unreviewed answers remain pending.
- **Replay** recomputes from a saved snapshot, frozen clock, policy and inputs. No network, builds, writes or advancing history. **Detail** lists every check, finding, task, sample and evidence reference for that run. Support filtering by task or unit ID. Redact sensitive values in every mode.
- Validate a versioned config for site ID, origins, owned hosts and paths, property, intended routes, exceptions with reason and expiry, page types, priority pages, brand aliases, exclusions, language, filters, source paths, engines, budgets, retention and freshness. Separate credentials from config. Use Keychain or CI secrets.
- Version the schemas and validate on write and read. Every source carries site, provider, scope, observation window, collection time, method and policy versions, input digest, status, gap reasons and normalized rows. Every metric carries unit, counts, denominator where applicable, coverage, evidence IDs and comparison reason. Unknown is null with a reason. A measured zero remains zero.
- Distinguish complete, partial, unavailable, invalid and stale. Exit 0 for valid reports including gate defects, 1 for required collection failure, invalid supplied data or strict failure, 2 for usage. Strict requires fresh complete data from all configured sources. Show unaffected sections on failure. Never use this exit code as a release gate.

## 3. Make the website gate count what it actually tested

In `thulolab-website/assets/kit/scripts/lib/seo/gate-run.ts`, preserve `failing`, `debt`, `warns`, baseline matching and existing release behavior. Today the page loop increments before applicability, catches crashes as messages and writes JSON before external checks finish. Fix all three for measurement.

1. Start a unique run in a private temporary directory. Bind the build to site, commit, dirty input digest, output manifest digest and run ID. Invoke the full gate with `--with-ext --json <unique-path>`. Capture status without short-circuiting on exit 1. Await child exit, timeout or spawn error, then write atomically. Distinguish completed violations from execution failure. Reject stale or missing output, wrong origin, build or schema, filtered runs including diff scopes expanded to all, skipped groups and baseline maintenance modes. Never update baselines from the scorecard.
2. Key pages by site and normalized build route, independently of observed canonical and robots directives. Derive intended publication from source routes and explicit policy. Reconcile with built files and dated deployment inventories. Treat `published-urls.txt` as historical evidence. Keep declared canonical, redirect, discovered indexability and live/index observations separate. A broken canonical cannot merge two pages. A new noindex cannot erase its own failure. Missing intended routes trigger availability checks. Unknown intent requires investigation.
3. Register every rule with stable unit ID, parent rule, condition, category or exclusion, severity, applicability predicate, priority, owner and verification instruction. Technical covers delivery, crawlability, canonicals, internal navigation and machine-readable structure. Content covers visible copy, headings, titles, descriptions and equivalent text. Keep accessibility-only, site, PDF, source, manual, external and baseline findings in native units outside both means. Include confirmed blockers from any group in triage.
4. Execute and count with the same predicate. Split mixed applicability explicitly. Keep multiple diagnostics for the same condition in one unit. Preserve legacy rule IDs and message kinds for baseline compatibility. Version changes to meaning, splits or weight. Fail registry tests for new unmapped rules, duplicate scoring or silent exclusions.
5. Emit a route dictionary, eligible IDs, evaluated IDs, skipped IDs with reasons, errors, warnings, tolerated flags and crashes per unit. Preserve source locations, element or target IDs and evidence separately. Assert unique IDs and set containment. A failed predicate, crash or missing evaluation makes the affected category incomplete. Suppress its score, change and gain. Never drop a broken check and average the remainder.
6. Reuse the kit's internal link graph. Show broken source-to-target edges, unique referring pages, reachability from configured entry routes and minimum hop count. Ignore self-links for discovery. Distinguish an isolated cycle from a reachable page. Check redirect chains and fragments. Avoid a second penalty for graph details already counted by a rule.

## 4. Implement one pure scoring function

For each complete page-level error unit i, E is the eligible route set and F the distinct failed members, including tolerated errors. Warnings, even tolerated ones, are separate. Count a page once per unit. Display known-only, new-only and mixed failures without double counting.

```text
unit[i]       = 100 × (1 - size(F[i]) / size(E[i]))
category      = sum(unit[i]) / K
gain(batch)   = 100 / K × sum(fullyCleared[i,batch] / size(E[i]))
```

K counts applicable units in that category. Empty E means inapplicable. Empty K means N/A. Round only at rendering to two decimals. Show pass, fail and eligible counts per unit, plus the union of affected routes. Recompute by page type from records. Never average type scores. Content measures compliance. Route title/body mismatch, source reliability and originality to article review with the comparison URLs and specific added evidence.

For a proposed batch remove the union of proved finding IDs from a copy. A route counts as cleared only when no error remains for that unit. Hold E and K fixed. Suppress estimates if scope, applicability or the remedy is uncertain. Show separate category gains and recompute the entire batch. Never add overlapping task estimates.

Compare complete builds with identical policy and unit definitions. Intersect E per unit, omit empty intersections on both sides and recompute both matched scores. Within type require stable membership. Report raw change, matched change and the residual difference due to composition. Break matched change into positive repairs and negative regressions with the same denominators. List entrants, departures, reclassifications and eligibility changes. No overlap means no matched delta. Disappearing pages earn no repair.

**Numerical tests** With 10/40 failing A and 5/10 failing B on a subset of those ten, expect 75%, 50%, category 62.50%, 10 distinct affected routes and gains of 12.50 and 25 points. The pooled 70% and clean-page 75% must never replace the mean. Two faults on one A page give zero gain separately and 1.25 points together. Removing both failed pages from 8/10 gives 8/8, +20 raw, 0 matched and two exits. One repair offset by one regression must still report both.

## 5. Search, Google AI and branded demand

Implement [Search Analytics](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) and equivalent dated CSV imports. Reuse `opportunities.py` validation where compatible. Ship templates with required metadata and rejection examples.

- Use adjacent 28-day finalized Pacific windows with identical property, search type, country, device and filters. Verify days, page through results and record omissions, caps and aggregation. Fetch totals independently from page and query rows. Never add overlapping weekly windows. Show clicks, impressions, CTR = total clicks / total impressions, count changes, relative growth and rate changes in points. Zero denominator gives N/A. Show both counts and “new” for growth from zero.
- Join page rows to deployed URLs as of each window. Mark current inventory as proxy when needed. Show unmatched, new, redirected and build-only pages, pages with clicks and pages without observed impressions. Missing rows prove neither zero nor deindexing. List gains and losses with both counts. Check priority URLs then largest losses within [inspection](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect) quota. Date index observations separately from live probes and builds.
- Fetch web totals with `scope=overall`. For the Google AI subset request `scope=generativeAi` separately from 2026-05-18. Show combined AI Overviews and AI Mode clicks and impressions. Never add them to totals or infer prompts, citations or brand splits. Apply the [collection and acceptance rules](SCORECARD-ACCEPTANCE.md) in both modes.
- From 2026-02-21 on top-level properties with sufficient volume, prefer `brandedClassification` where supported in both windows, without a query filter. Otherwise accept paired compatible filtered exports or classify visible queries with versioned whole-token aliases, language rules and exclusions. Ambiguous names remain unknown. Preserve order, emoji and punctuation. Trim and normalize NFC for distinct visible strings across days. Keep clicks, query strings and impressions distinct. No classifier means unknown.
- For clicks and impressions separately, total T, branded B and other O give residual T - B - O, classified share B/(B+O) and coverage (B+O)/T. Never assign [omitted queries](https://support.google.com/webmasters/answer/17010575) to other. Negative residual invalidates the split. Suppress deltas on method changes.
- Test 120 branded and 480 other becoming 150 and 1,350. Share falls from 20% to 10% as branded clicks rise 25%. At 1,620 total, 120 remain unknown. Test zeroes, missing dates, reversed terms, alias collisions, repeated queries, truncation, filter mismatch and API/import parity.

## 6. Linking domains

Import dated [Top linking sites](https://support.google.com/webmasters/answer/9049606) exports or configured feeds. Keep histories by provider. Normalize IDNs, case and trailing dots. Pin public suffix data. Count each external registrable domain once. Keep original hosts, source URLs, targets and ownership evidence. Separate owned and unresolved sources. Never transfer a tenant's rating to an entire hosting platform.

Store site, scope, rating, reason, evidence URL, reviewer, date and evidence fingerprint. Good requires relevant editorial evidence, ok a legitimate neutral listing, bad documented manipulation. Unknown or conflicting evidence stays unrated. Record editorial, comment, paid, boilerplate, mixed or unknown placement separately. A domain export alone cannot establish placement. Show distinct verified owners separately where known. Keep outbound violations separate. No inferred trust propagation, penalties, outreach or disavowal.

Carry forward unchanged reviews. Queue new and changed evidence immediately. Expire reviews at 180 days. Order by distinct known target count then domain. Show first seen, returned, absent, rating transitions and sample changes separately. Absence in a sample cannot prove loss. Test 8 good, 1 ok, 1 bad, 2 expired and 34 never rated. Expect 8/10 good, 10/46 coverage, 36 pending. Test no reviews, multi-tenant hosts, duplicates, disappearance and return.

## 7. AI answer visibility

Extend `AEO.md` and `check-answers.mjs` compatibly. Freeze 35 to 90 unbranded prompts and about five branded prompts separately. Preselect ten buyer prompts for two repeats each. Validate IDs, text, tags, language, entity qualifiers and exact wrapper. Keep follow-ups and sessions with prior context, open-page input or attachments outside fresh discovery.

- Use existing authorized ChatGPT and Claude methods. Produce import packs for Perplexity, Gemini, Google AI Mode and Copilot. Record engine, surface, model if disclosed, locale, sign-in, context, method and timestamp. No substitutions. Require a unique capture per audit/engine/prompt/sample or an explicit missing reason. Reject stubs, leaked sessions, invalid URLs and reused captures. Independently captured identical answers are valid.
- Report retrieved from observed search traces, cited by direct answer link, named in text and explicitly recommended independently. Use yes / observable primaries per measure and show unknowns and planned coverage. Incomplete traces cannot establish absence. Never infer retrieval from a link. Report extra samples agreeing with primary / observable pairs. Never replace a missing primary. Split by intent, type, language, topic and competitor. Count a prompt once in overall totals.
- Have an independent reviewer start in a fresh context window and read every answer. Check five labels across outcomes and engines or all if fewer. Resolve conflicts before publishing. Preserve AEO loss labels and map every lost buyer prompt to a fix or reason. Record OWN, CLAIM, CORRECT or EARN, evidence, owner, ship and recheck dates. Route listing fixes to ASO. Re-ask identically after 2 to 4 weeks and at launch.
- Tie each checked assertion to answer span, cited URL, passage and date. Mark supported, contradicted, insufficient or unchecked. Separately verify current correctness against dated primary evidence. A stale passage can support a wrong answer. Record correction and owner. Test multiple citations, name collisions and a missed buyer prompt.
- Compare identical collection settings and frozen panels on jointly observable primary IDs only. Show gained, lost and unchanged. Test 3/4 cited becoming 3/3 when the miss disappears. Matched change is zero, coverage 3/4.

## 8. Prioritize and close work

Separate occurrence ID, route/unit outcome and task ID. Group only proven shared fixes by source location and remedy. Otherwise batch by rule and kind with effort unknown. Show distinct edits, affected URLs, owner, evidence date, examples and rerun instruction. One template edit can affect 40 pages. Close only verified members after rerun. Keep remaining members open. Mark changed targets superseded.

Sort confirmed unintended blocks first, broken journeys or verified material errors second, minor presentation issues third. Within tier sort by critical route, exposure, reach then stable ID. Exposure is max of the two period sums on distinct affected URLs. Test 100 and 0 becoming 0 and 90 gives 100. If coverage differs, omit exposure for the entire tier. Keep unverified drops and AI misses separate, ordered by lost clicks or buyer prompts respectively.

## 9. Automate, verify and ship

Complete [the release checklist and acceptance tests](SCORECARD-ACCEPTANCE.md) in this same PR. It covers Google AI imports, editorial checks, evidence limits, migration, schedules, testing and rollout.
