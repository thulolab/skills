# What an output may claim

Give every claim in a report one class. The word "verified" is for the first two only.

| Class | Means | Keep |
|---|---|---|
| PROVED | a machine-checked proof covers every case in a stated scope | property id, scope, proof command |
| CERTIFIED | a proved checker accepted this exact output | `certificate.json` beside it |
| TESTED | a command ran and did what was expected | command, fixture, result |
| EVIDENCED | somebody observed it outside | source, date, passage or number |
| JUDGED | a person or a fresh reader decided | who, question, verdict, date |
| UNKNOWN | none of the above | reason, what it blocks, next action |

Example: an export shows 2,400 impressions (EVIDENCED). The page meets the title rule (CERTIFIED). Its opening confuses readers (JUDGED). The change will bring 20% more installs (UNKNOWN, and no certificate can change that).

## Certify an output

Put the output and the files it came from in one folder, under the names below. Certify before anyone acts on it.

| Kind | Folder holds | Rules |
|---|---|---|
| `opportunities` | `Pages.csv`, `Dates.csv`, `opportunities.json` | [GUERRILLA.md](GUERRILLA.md#find-an-opening) |
| `outlook` | `multiTimeline.csv`, `outlook.json` | [FORECAST.md](FORECAST.md) |
| `experiment` | `experiment.json`, and `baseline/` with a certified `opportunities` folder | [GUERRILLA.md](GUERRILLA.md#open-a-title-test) |
| `index-loss` | `baseline.json`, `current.json`, `changes.json`, `index-loss.json` | [INDEX-LOSS.md](INDEX-LOSS.md) |
| `quote` | `quote.json`, before a paid lookup | [COVERAGE.md](COVERAGE.md#quote-a-paid-lookup) |
| `keywords` | `sources.json`, `phrases.csv`, `coverage.json`, `decisions.json` | [COVERAGE.md](COVERAGE.md#write-the-record) |
| `brief` | `brief.json`, and `keywords/` with a certified `keywords` folder, or for an existing page the list that holds its address | [CONTENT.md](CONTENT.md#record-the-page) |
| `public-pages` | `policy.json`, `release.json`, both written by `public-pages.ts --certify` from a build | [PUBLISHING.md](PUBLISHING.md#certify-a-build) |
| `page-groups` | `seo/page-groups/` with `group-pages.json`, written by `page-groups.ts check --certify`. The checker reads the site's own record and evidence beside it | [PUBLISHING.md](PUBLISHING.md#a-new-group-of-pages) |
| `baseline` | `seo/baselines/<file>/` with `before.json` and `baseline-change.json`, for the baseline two folders up. The write and the prune command write it and issue | [GATE.md](GATE.md#baseline) |
| `release` | `articles.json`, `release-days.json`, both written by `last-release.ts --certify`. It says which articles are out on that day, the last release day and whether a review was asked | [PUBLISHING.md](PUBLISHING.md#scheduling) |
| `schedule` | `articles.json`, `release-plan.json`, both written by `schedule.ts` or `shift-release.ts` | [PUBLISHING.md](PUBLISHING.md#scheduling) |
| `scorecard`, `history`, `spending` | made by the scorecard itself, never by hand | [SCORECARD.md](SCORECARD.md#certificates) |
| `answer-audit` | an `answers-<date>/` folder with `answer-audit.json`. `check-answers.mjs --certify` fills it and issues | [AEO.md](AEO.md#recorded-audits-for-the-scorecard) |
| `lifecycle` | `seo/lifecycle/<page>/` with `page.json`, one file for each rung and `lifecycle.json`. `lifecycle.mjs` writes it and issues | [LIFECYCLE.md](LIFECYCLE.md) |
| `report` | `seo/reports/<date>/` with `owner-report.json` and `owner-report.md`. `owner-report.mjs` writes the page from certified sources and issues | [REPORTS.md](REPORTS.md) |
| `article` | the work folder of one article with `verdict.json`. `finish.mjs` fills it and issues | [REVIEW.md](../thulolab-article/REVIEW.md#finish) |

```sh
node "$SKILL/scripts/certify.mjs" issue --kind opportunities --bundle "$BUNDLE" --site example.com --run 2027-01
node "$SKILL/scripts/certify.mjs" check --bundle "$BUNDLE" --site example.com --run 2027-01
node "$SKILL/scripts/certify.mjs" explain --bundle "$BUNDLE"
node "$SKILL/scripts/certify.mjs" check-all --site "$SITE"
```

`check-all --site` takes the folder with `site.config.json` and reads the site, its answer audits and the scorecard state. `check-all --root <folder>` reads one folder. Both fail on a link to a folder or a file under `seo`, in the audits or in the scorecard state, because nobody can see what lies behind it. A linked folder elsewhere in the site is named as NOT CHECKED. Both also fail when `seo/baseline.json`, `seo/content-baseline.json` or `seo/page-groups.json` holds something and has no certificate, and print the command that issues it. Git ignores `seo/page-groups/`, so a fresh clone runs `node scripts/page-groups.ts check --certify` first. An output from before certificates is called LEGACY when the upgrade listed it, and fails otherwise. [UPGRADE.md](UPGRADE.md) has `doctor` and `migrate`.

For a report made with `--check-title`, add `--target` with the same URL to `issue`. For an outlook made with `--as-of`, pass the same date. An experiment rests on its list: when the list goes stale, so does the experiment. An answer audit that names an earlier one, a lifecycle with its build, verdict, dates, index reading and audit, and a report with every source it names rest on theirs in the same way. `check-article.mjs` refuses a seasonal claim or a title test without its certificate. It needs Node and Python 3.9 or newer, nothing else.

`check` runs the checker again and compares every field, so a certificate that only says CERTIFIED is worth nothing. Any changed input, output or checker makes it stale.

| Exit | Meaning | Do |
|---|---|---|
| 0 | every rule holds | use the output |
| 1 | a rule is broken, named by its id, such as `SEO-OPP-003` | follow the message: correct the record, or make the output again from its source |
| 2 | the command or a file cannot be read | fix what the message names |
| 3 | no certificate, or a stale one | find what changed, then issue again |
| 4 | the checker is not the released one, or a file that the skill did not bring lies in `scripts/assurance` | remove the file that the message names, or remove the skill and install it again |
| 5 | an input is missing | put the original export back |
| 6 | the checker did not finish | fix the cause, never use the output |

A certificate says the output follows our rule on these files. It does not say that Search Console, Trends or a keyword tool counted right, that a judgement or a source is right, that two names are two people, that the owner really said yes, that an article still holds its planned date, that the live host serves the build it describes, who issued it, or that acting on it will help.
