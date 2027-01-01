# Site scorecard

One report on eight things: what the site gate tested, how much of it passed (Technical and Content), Search Console clicks and impressions, which pages left the Google index, the part of those that came from Google AI, branded demand, linking domains, and recorded AI answers. It keeps private history, says what changed, and lists what to fix first.

It never gives one score for the whole site, never forecasts rankings or traffic, and never edits a page or a baseline. Its exit code is not a release gate. That stays `bun run verify`.

## Set up

1. Install or upgrade the website kit ([thulolab-website](../thulolab-website/SKILL.md#site-scorecard)). It adds the `make` targets, two `.gitignore` lines and `seo/scorecard.config.json`.
2. Fill the config. `site` is a short id that names the private history folder, so never change it later and never share it: a second site with the same id is refused. After a move, keep the old address in `origins` after the new one. A wrong or unknown setting is named and the run stops.
3. Turn a source off by setting it to `null`: `search`, `brand`, `links` or `answers`. List in `required` the ones without which a run has failed. A required source that is missing, invalid or stale fails the run. A partial one fails it only under `STRICT=1`.
4. Run `make scorecard` from the site root.

| Setting | Meaning |
|---|---|
| `owned` | our hosts, with `path` or `segment` where we own only part of one, such as an App Store id |
| `routes.entries` | pages where visitors start. Reachability counts from here |
| `routes.intended`, `routes.priority` | pages that must exist, and pages that rank first in the task list and in URL inspection |
| `routes.deployments` | optional file `{ "version": 1, "deployments": [{ "date", "routes" }] }`. Without it, pages are joined to the current build and the report says so |
| `exceptions` | `{ unit, route, reason, expires }`. An expired one comes back as a task |
| `types` | page type to path prefixes, for scores by type |
| `brand.aliases`, `brand.exclude` | whole words in order. `"ambiguous": true` leaves a match unknown |
| `search.credentials` | `null`, `{ "keychain": "<service>" }` or `{ "env": "<NAME>" }`. The item holds a service account key, a `gcloud` application default credentials file or an access token, with read access to Search Console. The config itself may hold no secret |
| `search.inspect` | pages read with URL Inspection in each run. Pages of the last reading come first, and a quarter is kept for new ones. Use 30 or more: the sample signal needs 20 followed pages that were indexed |
| `links.sharedHosts` | hosts where each account belongs to someone else, so one rating never covers the whole host |
| `answers.buyers` | the ten prompt ids closest to buying, each asked `repeats` more times |
| `budgets` | prompts and dollars in any 28 days over all audits, dollars per call, retries. All paid calls stay off while `prompts` or `usd` is 0, or until the owner sets `acceptOverrun` to true: claude checks its limit while it works, so its last request can pass it |
| `retention.runs` | `null` keeps every run |

## Run

```sh
make scorecard
make scorecard-refresh AUDIT=2027-01-05
make scorecard-replay RUN=<run-id>
make scorecard-detail RUN=<run-id> UNIT=meta.description
```

Each target takes `CONFIG=`, `JSON=1`, `STRICT=1` and `OFFLINE=1`. Detail also takes `TASK=`. `RUN=latest` works. Without the kit, call `node <this skill>/scripts/scorecard.mjs run --site website`; `--help` lists everything.

- **run** builds once, runs the whole gate with its external checks, reads Search Console, and imports links, ratings and audits. It never pays for anything. `OFFLINE=1` reads local exports in place of Search Console, though the site's own external checks still run.
- **refresh** does the same, collects Claude answers inside the budget, writes paste packs for the other engines, takes in the filled ones, and writes `seo/scorecard/link-review.json`.
- **replay** works out a stored run again with no network, build or writes. It refuses when this version would give another report.
- **detail** lists every check, task, page and sample. Splits of AI answers by prompt type and words are in `JSON=1`.

Exit 0 is a valid report, even with gate defects. Exit 1 is a failed or stale required source, invalid supplied data, or `STRICT=1` with any configured source not fresh and complete. Exit 2 is a wrong command.

An invalid Google AI or brand export leaves valid web totals visible. Check both windows if a subset exceeds its total. The affected source is invalid and the command exits 1. Missing evidence alone leaves a gap. The brand line names Google, filtered exports or local aliases. Older saved runs replay with their original reconciliation rules.

## Supply data by hand

Ready examples are in [assets/scorecard-imports](assets/scorecard-imports): copy `search/` and `links/` to the folders named in the config and `link-ratings.json` to its own path. `rejected.json` lists faulty values and the message each one gets.

**Search.** In Search Console open Performance, choose exactly 28 settled days and export. Do it twice, for the window and for the 28 days before it. For Google AI, export the AI performance report the same way with `"scope": "generativeAi"`. For a brand split, export with the branded filter and the non-branded filter and set `brand` to `branded` and `other`. Beside each set of CSV files put one `<name>.import.json`. Dates are Pacific.

A 0, `~` or `-` in a Google AI export can mean zero or unavailable, so it stays unknown. Add the total shown above the chart as `totals`, or use the API, where a zero is a zero.

**Links.** Export Links, Top linking sites, each month. A feed with `Source URL`, `Target URL` and `Placement` columns goes in `files.links`. Then rate the domains in `link-review.json`:

- **good**: you read the page, and an editor chose to link for a relevant reason
- **ok**: a legitimate neutral listing
- **bad**: documented manipulation
- **unrated**: unknown, or the evidence conflicts

Copy a finished `rating` into `link-ratings.json` with its `fingerprint`, reason, evidence URL, your name and the date. Until then a refresh keeps what you typed. A typed rating whose domain left the sample moves to `kept`, and one whose evidence changed says so. A rating lasts 180 days, and changed evidence brings the domain back sooner. A site export cannot show where a link sits. A domain missing from a sample is not proof of a lost link. This page asks for no outreach and no disavowal.

**AI answers.** [AEO.md](AEO.md#recorded-audits-for-the-scorecard).

## Read the numbers

```text
check    = 100 x (1 - failed pages / pages it applies to)
category = mean of its checks, each with the same weight
gain     = 100 / checks x sum(pages fully cleared / pages it applies to)
```

A page counts once per check and known debt counts as failed. Warnings are apart. Accessibility-only, site, PDF and external findings are outside both scores. With 10 of 40 failing one check and 5 of 10 failing another, the scores are 75% and 50%, the category is 62.50%, and clearing either check adds 12.50 or 25 points. Two faults on one page add nothing until both are gone. Never add up the gains of two tasks.

- **matched** compares only pages both builds tested, so a deleted page is no repair. The rest of the change is composition. When the checks themselves changed, there is no comparison.
- **not scored** means a check crashed or skipped a page. The report names it. It never averages what is left.
- **Search** totals come from the property and are never summed from pages. Google AI is a part of them.
- **Google index** compares this run's page inspections, clicks and impressions with the newest whole reading of an earlier day, by the rules of [INDEX-LOSS.md](INDEX-LOSS.md#decide). A page that left is named even when clicks hold, and so is any page that an older run once read as indexed, whatever was read in between. `not inspected` counts the released pages nobody asked Google about in this run and the age of the oldest reading. They are UNKNOWN, never fine: a page that left the index there is not seen. Raise `search.inspect` to lower that count. Google's API does not give the indexed count, so the line never says `steady`: without an alarm it says `UNKNOWN` and why. Two runs on one day are not compared.
- **Brand** unknown covers omitted queries and anything the chosen classifier could not resolve. Share is branded / (branded + other).
- **Linking domains** are good / reviewed out of a sample.
- **Retrieved** is yes when a trace shows our page. Only a complete trace can establish no. Otherwise retrieval is unknown.

Equal weights, 28 days, freshness limits, panel sizes and rating expiry are house defaults.

**Fix first** puts unintended blocks and intended pages missing from the build at P0, broken links, lost addresses, wrong facts and the Google index at P1, page faults at P2. Within one level: priority pages, clicks at stake, pages reached. Clicks are left out of the order when some pages have no data. An item closes only when a new run tests it and it passes. An excepted fault stays open under Exceptions, and one whose page is gone is superseded. A page that left the index stays open until Google reads it as indexed again or `seo/retired-urls.json` lists it. Followed pages that were not read are a task too. Lost clicks and missed AI prompts are listed apart, because their cause is not known.

## Route a finding

For an existing report, run `make scorecard-detail RUN=<run-id>` in the site directory. Add `TASK=<task-id>` for a specific fix. Carry the run ID, affected URLs, evidence and expected result to the person or skill doing the work. For a report-only request, stop after identifying the next action.

| Finding | Next step |
|---|---|
| A check crashed, a target is missing or many pages share faulty markup | [Website](../thulolab-website/SKILL.md#site-scorecard) checks the kit or shared template. Confirm the common source before grouping edits. |
| One guide has an unclear title, missing evidence or weak internal links | [Article](../thulolab-article/SKILL.md#which-skill-leads) reviews the passage in context. A passing Content score alone cannot settle accuracy or usefulness. |
| A product page fails or a URL is missing from search | [Page guidance](CONTENT.md) for copy, [Search](SEARCH.md) for indexing and [live checks](LIVE.md) for deployed behavior |
| `Google index` names lost pages or an alarm | [Look for the cause](INDEX-LOSS.md#look-for-the-cause) today. `UNKNOWN` is never good news: fetch what the reason names |
| Clicks dropped or the brand split changed | Compare dates, classifier, coverage and affected URLs first. Investigate [search opportunities](GUERRILLA.md) before proposing a rewrite. |
| Linking domains need ratings | Review placement and evidence in the [link sample](#supply-data-by-hand). A missing sample row cannot prove a link was lost. |
| An assistant omitted the app or gave a wrong answer | [AEO](AEO.md#6-fixes) checks the saved answer and its sources. Route a listing error to [ASO](../thulolab-aso/SKILL.md) with the storefront and wording. |

After an authorized site edit, follow the [verification ladder](SKILL.md#verification-ladder) and rerun `make scorecard`. Compare the original affected URLs. Verify the deployed page separately. For an answer change, record the [re-ask date](AEO.md#re-ask).

## Schedule

```sh
make scorecard-schedule
```

It shows what is due and prints a launchd file and a cron line, and changes nothing. Each day's tick runs the weekly run or the monthly refresh when due and reminds you of the link export. After the owner's yes, `node scripts/scorecard.mjs schedule --install` writes the launchd file and prints the command that starts it. Two runs for one site never overlap: the second one says so, stops and exits 1, and a scheduled job it skipped stays due. The system frees the lock the moment a run ends or crashes, so there is no lock file to delete by hand. Keep the state folder on a local disk: network folders are not supported, and neither are two machines sharing one. A schedule spends money only when `budgets` allows it.

## Paid asks

`node scripts/scorecard.mjs budget` shows what was charged, what is held and what is open, and exits 1 while an ask waits for the owner. Every ask holds its full limit before it is sent. The hold stays until the bill is known, however long that takes.

- **The bill is unknown**, because the run died or the answer was cut off. The same ask is not sent again after a crash.
- **The bill passed the limit.** All paid asks for the site stop.
- **A ledger was lost.** Every statement keeps a copy of the ledgers in `spending/ledgers.json`. When an ask in that copy is gone from `audits/`, lost its hold or has another bill without a note, `budget` and every new ask stop and name the file to put back. Take it from that copy or a backup, never start with an empty one.

Ask the owner to read the amount on the provider's billing page, then record it with `budget --settle <open ask> --usd <amount> --note <where it was read>`. The amount is plain digits with at most six decimals, such as `0.42`. Anything else is refused and changes nothing. Never guess it. While a run or refresh works, `--settle` is refused, because the ask may still be answered and billed.

## Certificates

A report is printed or stored only after the proved checker accepts it. Otherwise the run prints nothing, keeps the last run as the latest and exits 1. `replay`, `detail` and `budget` check again each time. It needs Python 3.9 or newer.

| Folder in the site's [state folder](#when-something-is-missing) | Kind | Covers |
|---|---|---|
| `reports/<run id>/` | `scorecard` | scores, changes, gains, tasks, drops, search, Google AI, brand split, link ratings, gaps, the index verdict with its reasons and lost pages. Every other value is the one the run was sealed with |
| the state folder itself | `history` | which runs are stored, what was removed, what is missing, which is latest, when the weekly and monthly jobs last ended well |
| `spending/` | `spending` | what paid asks cost, hold and leave open |

Check one with `node scripts/certify.mjs check --bundle <folder>`, and read `explain` for what it leaves out. Navigation, the gate verdict, answer figures and which page had which count cannot be edited after the run, but that they were worked out right is tested, not certified. So is the printed wording.

The history keeps the SHA-256 digest of each stored run. When one changed or cannot be read, the next run is still stored and names it, but the history gets no certificate, nothing is pruned and every run exits 1, also when the old certificate was lost. Put the file back from a backup, or run `rebuild`, which moves it to `damaged/` and names it as missing from then on.

`schedule` checks the history. When a stored run is gone or changed, the plan exits 1, and a tick does one plain run, which lists the stored runs again, and exits 1.

No run starts from a `history.json` that is gone or was edited while runs are stored, because the open work would be forgotten. `node scripts/scorecard.mjs rebuild --site <folder>` makes it again from the sealed runs and keeps the old file beside it. The places given and the runs named as missing are kept from the old file. When that one is gone or cannot be read, the command says so: a run that vanished before cannot be named, and its place can be given again. Nor can a run be known that was rewritten so that it still opens. The weekly and monthly jobs are due again after it, unless the history itself was sound.

## When something is missing

Every gap prints its reason and a next step.

| Report says | Do |
|---|---|
| no build tested | Fix the build. Work found earlier stays open |
| `quota` | Wait 15 minutes and run again. What was read is kept |
| `auth` | Give the service account read access to the property |
| before the start date | Nothing. Google AI data starts on 2026-05-18 and the branded split on 2026-02-21 ([Google's API reference](https://developers.google.com/webmaster-tools/v1/searchanalytics/query), read 2027-01-01) |
| lost buyer prompt without a fix or a reason | Add one to `fixes.json` ([AEO](AEO.md#recorded-audits-for-the-scorecard)) |
| stale | Export or collect again. Importing an old file again does not make it fresh |
| waiting for the paste pack | Fill `responses.json`, then refresh with the same `AUDIT` |
| `history.json` is missing or was edited, or a stored run changed and has no backup | `node scripts/scorecard.mjs rebuild --site <folder>` |
| the report was refused | Read the rule it names. The files stay in `reports/<run id>/` until the next good run. Report it, and do not use its numbers |
| another scorecard is running | Wait. The lock of a process that died on this machine is taken over |
| does not give the same report | The skill changed since. Use the version that made the run, or start a new one |

Each run's file starts with its place in the order it was stored, and `--run latest` is the one with the highest place, whatever the clock said. A run that vanished from `runs/` leaves a trace: `latest` refuses while the newest one is gone, the next run names the lost file as missing in the history and in `explain`, and nothing takes its place again, unless `history.json` itself was lost and had to be rebuilt without it. Runs from before places existed keep their ids. If two of those share their last second and nothing stored after them, `latest` says the order is unknown and names both. Pruning keeps the newest `retention.runs` and every run a comparison may still need.

Runs, history and budgets live outside the checkout in `~/.local/state/thulolab-scorecard/<site>/`, readable only by you. `SCORECARD_HOME` moves them. Every worktree of a site shares them. Imports, ratings and packs under `seo/scorecard/` are ignored by Git. Tokens, addresses and session data are removed from reports and stored runs. Read a report before sharing it: it still shows page addresses and search counts.

## Upgrade

Upgrade both skills together, then the kit. The first run on a kit with new checks shows no matched change, and the one after compares again. To go back, reinstall the kit from the older pack, delete the files it names and take `include scorecard.mk` out of the Makefile; the release gate reads the same either way, and so does a `seo/baseline.json` the older kit wrote. One that names who adopted it needs the newer kit: put the older file back from git. A stored run replays with the version that made it.

The public suffix list in `assets/public-suffix/` is pinned under MPL-2.0. To renew it, run `scripts/scorecard/pin-suffixes.mjs <list.dat> assets/public-suffix`, then the pack's tests.
