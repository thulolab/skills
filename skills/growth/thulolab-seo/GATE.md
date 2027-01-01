# The SEO gate

A checklist nobody can skip: every item is tied to a rule, a tool, a dated manual task or a written reason. Two studio sites (Astro, static build, Cloudflare) run it. The code ships as a kit in `thulolab-website`: install it with that skill and change it there, never in a site.

## Parts

| File in the site repo | Job |
|---|---|
| `seo/checklist/NN-*.md` | The checklist, copied from [assets/checklist](assets/checklist/01-metadata.md): 26 sections. An item's id is `section.position` |
| `seo/checklist-ids.txt` | Snapshot of ids and texts. New items go at the end of a section, so ids never shift |
| `scripts/lib/seo/coverage*.ts` | Maps every id to how it is held |
| `scripts/lib/seo/rules-*.ts`, `scripts/lib/content-*.ts` | The rules ([RULES.md](RULES.md)) |
| `seo/baseline.json`, `seo/content-baseline.json` | Known gaps: rule, page, count |
| `seo/attestations.json` | When each manual task was last done, from [assets/attestations.json](assets/attestations.json) |
| `seo/published-urls.txt`, `seo/retired-urls.json` | Every URL ever published, and where retired ones redirect |
| `seo/page-groups.json`, `seo/released-pages.txt` | Each group of pages with its folders and approvals, and every page it ever released ([PUBLISHING.md](PUBLISHING.md#a-new-group-of-pages)) |
| `seo/overlap-reviewed.json` | Page pairs a person judged distinct enough |

## Coverage

Each item maps to one or more of:

- `rule:<id>` or `content:<id>`: a rule that fails the build or commit
- `ext:<script>`: a separate checker the gate also runs (schema, site, content, quoted source text)
- `manual:<group>`: work no script can see
- `na:<reason>`: does not apply here. The reason is a decision; revisit it when the site changes

`--coverage` fails on an item with no mapping, a rule mapped to nothing, a mapping to a rule that does not exist, and an `na` with no reason.

## Baseline

The baseline lets an old site adopt the gate without fixing everything first. It only shrinks.

- `--write-baseline` runs once, at adoption.
- More failures than the baseline allows is an error. Fewer is also an error until `--prune-baseline` lowers the count (on the checker that printed the message), so a fix cannot quietly come undone.
- `--baseline-vs <ref>` fails when any count grew, or when the record of released pages lost a line or an approval. It runs in the commit hook and on every PR.
- Manual tasks and `site.page-groups` never enter the baseline.

## Manual tasks

Each entry holds `checked` (date), `by` and `note` (where the result is). A missing, future or stale date fails the full run; `_graceUntil` gives a new site one dated grace period. PR runs pass `--skip-manual`, so a stale date blocks the main branch and the weekly run, not someone's page.

| Every | Group | The work |
|---|---|---|
| 35 days | keyword-research | keywords, intent, results pages, rivals, questions ([COVERAGE.md](COVERAGE.md)) |
| | backlinks | new and lost links, referring domains, anchors, spam |
| | search-console | Google and Bing: sitemap accepted, coverage, crawled or discovered but not indexed, chosen canonicals, crawl errors, manual actions, security, rich results, inspection of new pages |
| | field-performance | Core Web Vitals field data, PageSpeed and Lighthouse on one page per template |
| | live-crawl | the live crawl in [LIVE.md](LIVE.md) |
| | analytics-reporting | traffic, conversions, impressions, clicks, position, landing pages, devices, countries |
| | ai-visibility | the re-ask in [AEO.md](AEO.md) |
| 90 days | social-preview | share one page per template in the X, Facebook and LinkedIn debuggers and read the card |
| | schema-validators | Schema.org Validator and Rich Results Test, one page per template |
| | accessibility-audit | contrast, keyboard path, VoiceOver pass, one page per template |
| | content-review | facts, numbers, screenshots, freshness, merging and pruning |
| | architecture-review | hubs, clusters, link distribution, retired URLs |
| | security-ops | dependency updates, two-factor sign-in, restore test, uptime, certificate, injected content |
| 180 days | editorial-review | author pages, credentials, citation practice, editorial policy |

## The verify command

One command, in this order, each part failing the whole:

1. Quoted source text matches its pinned hashes.
2. Build, then the site, schema and content checkers on the built pages.
3. `check-seo --coverage`.
4. `check-seo --with-ext` on everything.
5. Unit tests, including a planted mistake for every rule: the test plants the fault and expects the rule to catch it.
6. **Release-day build.** Build and check the site with the clock pinned to the last scheduled publish date, against a copy of the sitemap state, then rebuild for today. Held pages are never built today, so without this no page check sees them until they are live. When a batch spans many days, also pin to the first release date.

Trust it on two conditions:

- **It ran on something.** The output names pages and rules, both above zero.
- **It holds on a warm cache.** After changing the build or cache code, run verify twice: the first run misses the cache, the second hits it. Observed: a cached build skipped writing the sitemap dates, so only the second run was wrong.

## Speed

- Key caches by a hash of input and checker code. One environment variable bypasses them all. CI runs the rules without cached results; it may cache packages and rendered images.
- A new editorial rule scans the whole site in under 50 ms of CPU time (house default). Budget tests read CPU time, since wall-clock time fails on a busy machine.
- Run independent checkers in parallel and print each log whole. `--timing` finds the slow one.

## Hooks and CI

- `core.hooksPath` points at `.githooks`, and a unit test fails when it does not.
- **Pre-commit**: source rules on staged pages, then `--baseline-vs HEAD`. Changing the checker code checks every page.
- **Pre-push**: quoted source text and `--coverage`.
- **PR**: build, coverage, baseline growth against the base, the gate, unit tests.
- **Main and weekly**: everything including manual dates, so a task that goes stale fails without a commit.

## Useful flags

`--staged`, `--base <ref>`, `--rule <id>` (one rule while fixing), `--no-baseline` (the true state), `--write-urls` (record newly published URLs), `--write-ids` (after adding checklist items), `--json`, `--timing`.

## Adding a rule

1. Collect the real pages that should have failed.
2. Write the test with the planted fault and see it fail.
3. Write the rule. Its message names the page, the number found, the limit and what to do.
4. Run it with `--no-baseline` across the whole site and read every hit. Tighten until each hit is a real fault.
5. Map it in the coverage file and run verify.

Done when the pages from item 1 fail on the old text and pass on the fixed text.

## Moving a site to a new build

Build old and new side by side and compare every page: text, title, description, canonical, h1, links, images, JSON-LD, then a pixel diff at both widths. Any difference is listed and explained. Done when the list is empty or each entry has the owner's yes.
