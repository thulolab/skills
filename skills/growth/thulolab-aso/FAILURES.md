# Failure log and stale state

Each item: what happened, then what to do instead. Read before the first store write of a new app.

## Traps and the fix that stuck

1. RespectASO autopilot applied unreviewed promotional text to all 12 locales. Fix: auto-draft off, drafts reviewed against LISTING-RULES.md, `list_sessions` checked before approving (rule 11).
2. RespectASO tracker drift: 907 keywords updating daily with 727 low volume; the documented 3-country cap stopped holding; 6 other apps' keywords sat under this app. Fix: prune low-volume keywords, follow only what the basket needs, one RespectASO app per keyword history (rule 12). Back up the RespectASO database before any manual cleanup.
3. Non-English researcher runs scored English keywords on local storefronts. Fix: re-score native phrases with `search_keyword` and Apple autocomplete before trusting a recommended title.
4. Simulator readiness scored every variant the same because ratings were 0. Fix: use per-phrase opportunity.
5. The iTunes Search API answers 403 to a machine sometimes and allows about 20 a minute. Fix: one refresh at a time; treat a failed read as unknown.
6. "Indexing problem" claimed, then disproved by a word-by-word formability check on the live fields. Fix: run the formability check first (Phase 3 step 5).
7. Brand-first then search-first within two days confounded two tests. Fix: decide the brand rule before the first listing; write the hypothesis before the change.
8. A keyword was cut on US data and restored a day later when Mexico and Brazil ranks showed it mattered. Fix: check every store that reads the listing.
9. New keyword fields missed the version already in review. Fix: after any keyword decision, diff the version in review against `store/metadata`.
10. A file in the applied directory is applied by any plan. Fix: `store/held/` for locales the app does not ship.
11. App Review: device frames in preview videos rejected (2.3.4); a screenshot set needs more than half app-in-use frames; Watch and Messages PNGs cannot have alpha; review notes cap at 4,000 characters and do not carry to a new version; a new version needs its own App Clip default experience; six parallel Asset Library uploads hit a 15 minute rate limit; events cannot attach to nominations until approved.
12. Analytics: GA4 has no data before it was wired. The gcloud built-in OAuth client is blocked for the analytics scope, so an own Desktop OAuth client was needed, and that login replaced the global application default credentials. Enable the Search Console API in the Cloud project (a 403 can mean the API is off). Clarity AI Visibility answers 403 until the domain is verified. Umami Cloud had no API on that plan, so only exports work.
13. Pinterest: pins one by one on Trial access; the date picker resets silently; a challenge stops saves after about 38 pins; log every scheduled pin in the ledger.
14. Threads: the 25-post cap forced dropping later seasonal days to fit earlier posts. Plan the queue before filling it.
15. Directory submissions fail intermittently. Retry later; never loop.
16. Credits run out mid-task (openseo 282 to 102 in two days; Firecrawl and Exa on 2026-11-28). Fix: budget credits per task and read the project's research log first.
17. A deep-research report from another system had about 15 percent wrong routes. Fix: verify every route on the live site.
18. A solo-developer line was published before the team voice rule. Fix: set `Team voice` in config.md at setup (rule 18).
19. Documentation drifted: a paywall doc contradicted the code and site, and STATE.md kept a stale "3 countries" line for days after the tracker grew to 20. Fix: when STATE.md and the live tool disagree, the live tool wins and the disagreement is recorded.
20. Profile names for asc are case sensitive. The config named the analytics profile one way and the playbook another; which was current was unresolved. Fix: copy the exact name from `asc auth status` into config.md.

## Stale statements to avoid repeating

| Earlier statement | Current practice |
|---|---|
| The monthly playbook once listed a manual deploy then IndexNow after a merge | Where the site pipeline deploys and notifies on every merge, a merge is a deploy: validate before merging |
| Search Console through a GSC MCP | Search Console reads ran through openseo or the monthly script; the gsc MCP has no run record, so confirm it before using it |
| Suggest an earlier rating prompt, then an Apple Ads exact-match test | The rating prompt stays where the owner put it (rule 10); no paid acquisition (rule 4) |
| An indexing claim made from a morning read | Superseded by the same-day formability check (Phase 3 step 5) |
| A tracker of three countries | Whatever STATE.md says after the latest `get_saved_keywords` read |
| A hand-recorded US Games cut of 46 | Corrected the same day to 55: 46 was the lowest genre. Read the cut for the app's own genre |
| Data said an extra language had no demand; the owner shipped it anyway | Record owner overrides of the data as their own decisions entry |
| An early "no ads" keyword indexed on 1.1.0 | Dropped from the keyword field, kept in the description, screenshot and promotional text |
| A third-party keyword-difficulty MCP | Not connected here; RespectASO replaced it |
