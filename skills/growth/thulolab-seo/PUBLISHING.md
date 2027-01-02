# Publishing, deploys and index submission

## Scheduling

- A finished page that waits its turn carries `published: queue`. The scheduler gives each a date: file name order, language versions together, at most 2 articles a week (translations counted as one) and 8 pages a day, counting pages already dated. The build refuses a page that still says queue.
- Preview with `node scripts/schedule.ts --dry-run`, then run it without the flag. It certifies the plan in `seo/schedules/<day>-<n>/` ([ASSURANCE.md](ASSURANCE.md)) before it writes a date, and refuses a limit below 1, a day that does not exist, translations whose `alternates` disagree and any overfull day or week. Commit the folder with the dates. After a stopped run, `node scripts/schedule.ts --recover` puts every date back. The daily build (`thulolab-website`, DEPLOY.md) publishes each page on its day.
- After dating pages, run `node scripts/verify-release.mjs --record` and commit `seo/published-urls.txt` and `seo/released-pages.txt`. It builds the last release day, records the addresses that are new then, and checks that day. Without it `bun run verify:release` fails on `site.urls-stable`.
- `node scripts/last-release.ts --certify` writes `seo/release/`, which git ignores: the articles that are out today, the ones held back, the last release day, whether a review was asked, and each day or week over its limit, with its certificate ([ASSURANCE.md](ASSURANCE.md)). Run it after `verify-release.mjs` and before you report which articles are out. It says nothing about the built or the live site.
- With `release.reviews` empty nobody has to read an article before its date. `verify-release.mjs` and `last-release.ts` then say that the site asks for no review: pass that sentence on to the owner with the verdict.
- With `release.reviews` set (`thulolab-website`, CONFIG.md), a dated page also waits for its review, and the rest of the site still deploys. A page that passes after its date gets a new one, so its date stays true. A review belongs to the text that was read. After any change of the title, the description or the body, a typo too, read the change and record the new digest from `node "$SKILL/scripts/check-article.mjs" --hash <article.md>`. Without it a live page drops out of the next build, and `check-site.ts` prints the digest it waits for.
- A live article never waits again. `site.urls-stable`, `site.public-pages`, `--write-urls`, `schedule.ts`, `shift-release.ts` and the certificate of the build refuse one that is recorded as live and now has a later date, `queue` or a text without its review, and name it. The two planners look only for `queue`. Give it its date back or review the text. To take it away, use `seo/retired-urls.json`. An article that was only planned may move: run `node scripts/check-seo.ts --write-urls` after a change by hand.
- Links to a page that is still waiting render as text and become links on its day.
- Dates are true. A batch written today is spread over coming days, never back-dated. `md.pace`, `md.pace-week`, `--write-urls` and the scheduler count an article on the day in `seo/released-pages.txt`. One that is out without a line counts on today, whatever it says under `published`, and so does a batch that passed its review in one afternoon. When it is too many, set `published: queue` and schedule them. Where they are live already, ask the owner and raise `editorial.from` past today (`thulolab-website`, CONFIG.md). Never run `schedule.ts` with `SITE_TODAY` in the past.
- A page tied to an app release is dated after that release. When the release slips, move the schedule with `node scripts/shift-release.ts --from <date> --days <n> --dry-run`, read the list, then run it. It keeps the same limits and certificate, and no moved page may pass one that stays.
- `lastmod` and `dateModified` change only when the page's words changed, and changed words always move `lastmod`. The build keeps a digest of the words of each page. A new `updated` counts only together with new words, and with an old one the day of the build is taken. An article with a later `updated` than its `lastmod` fails `site.sitemap`: set it back. IndexNow reads `lastmod`, so a retyped date sends nothing. Observed: 78 URLs sharing one date told crawlers nothing.

## A new group of pages

One template that makes many pages (a page per verse, city or product) starts small.

1. Ask the owner, then open the group with every folder it uses, translated folders included. Articles have the weekly limit above and do not count here.

   ```sh
   node scripts/page-groups.ts open --group verses --folder /verses/ --folder /es/versos/ --by "<owner>"
   ```

2. Publish up to 10 pages, all languages together, then run `node scripts/check-seo.ts --write-urls` and commit. The gate, `--write-urls`, the site build and the release-day build refuse more.
3. Wait until Search Console shows people seeing them, not only that they are indexed. Export a period that starts once every page of the group was recorded, and save it in the site repo, such as `seo/evidence/verses-2027-01.csv`.
4. Stop here while the last [index comparison](INDEX-LOSS.md) says `investigate-site`. Otherwise show the owner both numbers, pages indexed and pages with impressions, and ask for a new total. Then record the yes:

   ```sh
   node scripts/page-groups.ts approve --group verses --size 25 --by "<owner>" --indexed 8 --with-impressions 6 --from 2026-12-01 --to 2026-12-28 --source seo/evidence/verses-2027-01.csv
   ```

Done when `node scripts/page-groups.ts check` exits 0. With `--certify` the proved checker reads the same files and leaves a certificate in `seo/page-groups/`, which git ignores. `bun run certify:pages` runs it. Any change to the record, the evidence or the build list makes that certificate stale. Days in the record and on a certificate are the earlier of your local day and the UTC day.

The count is every page the group ever released, kept in `seo/released-pages.txt` with the day it was first recorded. `approve` refuses a period that starts before those days, and keeps the digest of the export, so the file stays as it was. Ten pages deleted and ten others made are twenty. A renamed page keeps its place when `seo/retired-urls.json` sends the old address to the new one and the new folder is in the group's scope. An approval covers the folders it names up to one total, and the next one needs newer evidence. Pages in a folder added to the group later do not use it, unless they were renamed out of a named folder. One template is one group, so never split it over several groups to get ten more. A folder inside the folder of a group belongs to that group until the owner opens it apart by name. `frozen` is above 0 only in groups from `migrate`. Never type a group, a line, a `frozen` number or an approval by hand to get past a refusal. `check` refuses a recorded one that differs from the last commit, and `--baseline-vs` on the PR one that differs from the base branch. Both, the gate and `--write-urls` refuse a new group that names nobody or says it came from the migration. None can tell whether a name or an approval is true.

A site from before this rule runs `node scripts/page-groups.ts migrate --dry-run`, reads the folders, then runs it without `--dry-run`. Each group is frozen at the pages already released, and older written reasons allow nothing. Nobody knows when those pages went live, so they count as recorded on the day of the migration, and the first approval needs numbers from after it. Articles keep the day typed in them, which nobody can check, so read the list it prints. An article that is out and in no list counts from today. With an empty or short `seo/published-urls.txt`, add `--live <saved sitemap>`.

Observed on one site: 622 verse pages made two thirds of everything Google had indexed and earned no click in five weeks.

## Certify a build

`node scripts/public-pages.ts` reads the built site once and compares every list that names a page: redirects, canonicals, language links, noindex, sitemaps, feeds, robots, `llms.txt`, structured data and links. `bun run build` ends with it, and the gate runs it as `site.public-pages`. Each fault names the page and what to do. No baseline excuses one.

- **Hidden on purpose**: list the page with its reason in `noindexPages` (`thulolab-website`, CONFIG.md). It then has to be out of the sitemap, feeds, `llms.txt` and language links.
- **No path from the home page**: link the page from one that readers can reach, or hide it. A link from a hidden page does not count.
- **Structured data the page does not show**: correct the value or show it. Price 0 is skipped.

`bun run certify:pages` writes `policy.json`, `release.json` and `certificate.json` to `seo/public-pages/`, which git ignores, for the commit and the digest of every built file. `bun run verify` ends with it. Right before a deploy by hand, run `node scripts/public-pages.ts --check`: it reads the build again and refuses one that changed. What the live host sends is checked after the deploy ([LIVE.md](LIVE.md#right-after-a-deploy)).

## Taking pages out of search

Hide a page before deleting it. Hidden pages stay online for shared links, pins and the app, and come back by removing one line.

1. Take each page's age from the day it went live, not from the first day of the report. A page under four weeks old is too new to judge.
2. Check visits as well as search views. Pages with no search views can still be opened from social posts.
3. Inspect the page and keep the reading, so that the next [index comparison](INDEX-LOSS.md) does not take your own removal for a loss. List it there as removed. Then list the page with its reason in `noindexPages` (`thulolab-website`, CONFIG.md). The same list has to drive the robots tag, the sitemap and the hreflang links: a hidden page names no translation and no page names a hidden one.
4. Redirect only when another page answers the same need. Google may treat many redirects to one unrelated page, such as the home page, as missing pages ([site moves](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes), read 2027-01-01).
5. Write down the date and the weekly search views, and compare four weeks later. Google has to visit each page again before it goes.

Low traffic alone does not prove low quality, and removing pages may not bring a site back. Tell the owner so before they choose.

## Deploys

Workers Builds, preview namespaces, proving a production build and the shared cron that starts the daily build: `thulolab-website` (DEPLOY.md).

## Index submission

**IndexNow** tells Bing and others that a page changed.

1. Send after the page is live, from a job that starts once the production build is done. A `check_run` event from another app does not start a workflow. Observed: 146 runs were skipped and nothing was ever sent, with no red mark anywhere.
2. Send from a short daily GitHub job (about a minute, no checkout). Observed in 2026: IndexNow refused Cloudflare's shared addresses with HTTP 429.
3. Read the live sitemap and send only URLs whose `lastmod` is that day: `node scripts/indexnow.ts --released-today --record <file>`. A page released by date is not a commit, so a git diff misses it.
4. At most 20 URLs a request (house default), a few seconds apart, each URL once. Bing asks to avoid batches ([guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a), read 2027-01-01).
5. Try `https://api.indexnow.org/indexnow`, then `https://www.bing.com/indexnow`. When both refuse, or the sitemap cannot be read, the script exits 1 and the job must fail.
6. Set your own User-Agent. Cloudflare answered 403 to Python's default.
7. The record (`seo/indexnow.json` unless `--record` names another file) holds each URL accepted and each one still waiting. The next run sends the waiting ones again and skips a change already accepted, unless you pass `--again`. Keep the file between runs, in the job's cache or in git. Without it a refused URL is lost.
8. A whole-site send is a one-off backfill at most: run it with `--dry-run`, read the count, get the owner's yes.

A page changed twice on one day keeps one date in the sitemap, so the second text is skipped as already accepted. Send it with `--again`.

Done when the job's log shows the day's URLs and a 200 or 202, and `waiting` in the record is empty.

## Bing

Copilot answers from Bing's index ([guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a), read 2027-01-01). ChatGPT search sometimes asks outside search providers and lists Microsoft's privacy statement among theirs ([OpenAI](https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt), read 2027-01-01). How much it takes from Bing is unknown. So a page Bing never crawled may be missing from both.

- Report crawl state per sitemap URL with the Webmaster API's `GetUrlInfo`, about 3 seconds apart. Fast calls get throttled, and a throttled empty answer looks like "never crawled". Trust an answer only when it names the URL asked about, and "never crawled" only when a second answer agrees.
- Save each answer as it arrives so the run can resume, and stop after a few refusals in a row.
- Submit never-crawled pages through `SubmitUrlBatch` within the daily quota (100 observed), money pages first: home, hubs, comparison pages, then articles.
- Submit the sitemap in Bing Webmaster Tools and in Search Console.

## Search Console

Read through the REST API with `gcloud auth application-default print-access-token`, for the account recorded in `marketing/config.md`. An MCP signed in to another Google account answers for the wrong properties, so confirm the account first. When the credential has expired, ask the owner to sign in again. Write the pull date beside every number.

## Directories and badges

- Submissions need the owner's yes, and the owner signs in first. Use the current screenshots and the settled store name.
- Some directories check for a badge link in the raw HTML. Hiding such a link from visitors can count as link spam to search engines, so show it plainly on a partners page. Never hide one: a directory that insists on a hidden badge is not worth the listing. Observed: 13 hidden badge links went live two days before a site lost most of its Google views. The cause was never proven, and the links could not be ruled out.
