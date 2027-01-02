# The SEO gate

A checklist nobody can skip: every item is tied to a rule, a tool, a dated manual task or a written reason. Two studio sites (Astro, static build, Cloudflare) run it. The code ships as a kit in `thulolab-website`: install it with that skill and change it there, never in a site.

## Parts

| File in the site repo | Job |
|---|---|
| `seo/checklist/NN-*.md` | The checklist, copied from [assets/checklist](assets/checklist/01-metadata.md): 26 sections. An item's id is `section.position` |
| `seo/checklist-ids.txt` | Snapshot of ids and texts. New items go at the end of a section, so ids never shift. An item that no longer applies stays and maps to `na` |
| `scripts/lib/seo/coverage*.ts` | Maps every id to how it is held |
| `scripts/lib/seo/rules-*.ts`, `scripts/lib/content-*.ts` | The rules ([RULES.md](RULES.md)) |
| `seo/baseline.json`, `seo/content-baseline.json` | Known gaps: rule, fault, pages, and who adopted them |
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

The baseline lets an old site adopt the gate without fixing everything first. It only shrinks. Each entry is one fault on one page: the rule, its version, the page and the message with its numbers taken out.

- `node scripts/check-seo.ts --write-baseline --by "<name>"` runs once, at adoption, and so does `check-content.ts --write-baseline --by "<name>"`. A second run is refused. A rule the kit added or changed later can be adopted once more the same way, and only that rule opens.
- A new fault fails even when another was fixed and the total stayed equal. So does the same fault on another page, and one more of it on the same page. A changed number in a known message is not new.
- A fixed fault is an error until `--prune-baseline` takes it out (on the checker that printed the message), so a fix cannot quietly come undone. Pages waiting for their date keep their entries.
- Both commands also write `seo/baselines/<file>/` with the file before, the run and `certificate.json`, and change nothing when no certificate can be had, so they need the installed `thulolab-seo` skill. Commit the folder with the baseline. `certify.mjs check --kind baseline --bundle seo/baselines/baseline` (or `content-baseline`) then refuses a fault typed in later. An adopted file without a certificate gets one from `--prune-baseline`, which trusts the file before it.
- `--baseline-vs <ref>` fails when the file gained anything, lost an adoption, changed its name or date, or is gone, when git does not have `<ref>`, or when the record of released pages lost a line or an approval was changed. With `--staged` it reads both baselines and the record of released pages as they are staged. The commit hook runs it so, and every PR runs it on the commit. A CI checkout has to fetch the base branch.
- A rule that crashed is never recorded or excused. A partial or crashed run cannot write or prune.
- Manual tasks, `site.page-groups` and `site.public-pages` never enter the baseline.

A file from an older kit names no faults (`"*"` or a list of pages under a message with holes in it), so `seo/baseline.json` in that form allows nothing. Commit it, build, and run the write command: it keeps only what the older file allowed. An older `seo/content-baseline.json` holds counts, which would hide one fault swapped for another. It excuses nothing, `--baseline-vs` refuses it, and so does the commit hook. Run `check-content.ts --write-baseline --by "<name>"` (or `certify.mjs migrate`), then commit it together with the kit. A page with more faults than its count is named and refused: fix the new ones first.
Two swaps still pass. The dash rule words every dash on a page the same, so one dash can take the place of another. `check-schema.ts` words its faults in its own way, so it lets through as many structured data faults on a page as the baseline names for it.

## Manual tasks

Each entry holds `checked` (date), `by` and `note`: what was done and where the result is. An entry without one of them, a date that does not exist, a stale date or one after tomorrow fails the full run. A file that the note names has to be in the site folder or the repository. Tomorrow passes, because the run counts days in UTC and your day may have started earlier. `_graceUntil` lets a new site wait with tasks it never did, until at most 35 days after the baseline was first adopted (`_adopted` in `seo/baseline.json`). Before that adoption no task waits. PR runs pass `--skip-manual`, so a stale date blocks the main branch and the weekly run, not someone's page.

| Every | Group | The work |
|---|---|---|
| 35 days | keyword-research | keywords, intent, results pages, rivals, questions ([COVERAGE.md](COVERAGE.md)) |
| | backlinks | new and lost links, referring domains, anchors, spam |
| | search-console | Google and Bing: sitemap accepted, coverage, crawled or discovered but not indexed, chosen canonicals, crawl errors, manual actions, security, rich results, inspection of new pages |
| | field-performance | Core Web Vitals field data, PageSpeed and Lighthouse on one page per template. Good on all three is enough: no source says that a higher score ranks better ([page experience](https://developers.google.com/search/docs/appearance/page-experience), read 2027-01-01) |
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

1. The kit is the released one (`check:kit`).
2. Build, then the site, schema and content checkers on the built pages.
3. `check-seo --coverage`.
4. `check-seo --with-ext` on everything.
5. Unit tests, including a planted mistake for every rule: the test plants the fault and expects the rule to catch it.
6. **Release-day build.** Build and check the site with the clock pinned to the last scheduled publish date, against a copy of the sitemap state, then rebuild for today. Held pages are never built today, so without this no page check sees them until they are live. When a batch spans many days, also pin to the first release date.
7. `certify:pages`, which gives the last build and its groups of pages a certificate ([PUBLISHING.md](PUBLISHING.md#certify-a-build)).

Trust it on two conditions:

- **It ran on something.** The output names pages and rules, both above zero. A rule that found nothing of its kind prints `IDLE` with the reason, never `PASS`. Read those rows: a build without a PDF is fine, but a site with a FAQ whose FAQ rule is idle has a fault in the rule or the page. The scorecard says idle for the same rules.
- **It holds on a warm cache.** After changing the build or cache code, run verify twice: the first run misses the cache, the second hits it. Observed: a cached build skipped writing the sitemap dates, so only the second run was wrong.

## Speed

- Key caches by a hash of input and checker code. One environment variable bypasses them all. CI runs the rules without cached results; it may cache packages and rendered images.
- A new editorial rule scans the whole site in under 50 ms of CPU time (house default). Budget tests read CPU time, since wall-clock time fails on a busy machine.
- Run independent checkers in parallel and print each log whole. `--timing` finds the slow one.

## Hooks and CI

- `core.hooksPath` points at `.githooks`, and a unit test fails when it does not.
- **Pre-commit**: the kit check, then the staged site built and checked whole, then `--baseline-vs HEAD --staged`. With nothing of the site staged, the middle part is skipped.
- **Pre-push**: `--coverage`.
- **PR**, in the CI you add, because the kit brings none: build, coverage, baseline growth against the base, the gate, unit tests.
- **Main and weekly**: everything including manual dates, so a task that goes stale fails without a commit.

## Useful flags

`--staged`, `--base <ref>`, `--rule <id>` (one rule while fixing; the last line then says `partial`, which is not a release verdict), `--no-baseline` (the true state), `--write-urls` (record newly published URLs), `--write-ids` (after adding checklist items at the end of a section; it refuses an id whose item moved, changed or left, and new wording is changed in the snapshot by hand), `--json`, `--timing`.

## Adding a rule

1. Collect the real pages that should have failed.
2. Write the test with the planted fault and see it fail.
3. Write the rule. Its message names the page, the number found, the limit and what to do.
4. Run it with `--no-baseline` across the whole site and read every hit. Tighten until each hit is a real fault.
5. Map it in the coverage file and run verify.

Done when the pages from item 1 fail on the old text and pass on the fixed text.

## Moving a site to a new build

Build old and new side by side and compare every page: text, title, description, canonical, h1, links, images, JSON-LD, then a pixel diff at both widths. Any difference is listed and explained. Done when the list is empty or each entry has the owner's yes.
