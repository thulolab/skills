# Is the site losing its place in Google?

Run this before you tell anyone to wait, and once a month. A page that was in the index and left it is a different problem from a page Google has not reached yet. Clicks can fall before the index does, so both are read.

The [scorecard](SCORECARD.md#read-the-numbers) makes this comparison by itself on each run, for the pages it inspects, clicks and impressions. It cannot read the indexed count. Use this page for the count, for more pages, for causes and for a recovery test.

## Save two readings

One folder holds the comparison, such as `seo/index/2027-01/`. `baseline.json` is last month's `current.json`. Write `null` for what nobody read, never 0.

```json
{
  "site": "example.com",
  "date": "2027-01-01",
  "index": { "method": "Page indexing, all submitted pages", "complete": true, "indexed": 96, "eligible": 120 },
  "pages": { "method": "URL Inspection", "readings": [{ "url": "https://example.com/plan", "state": "discovered", "published": "2026-12-20" }] },
  "traffic": { "scope": { "source": "Search Console", "type": "web", "country": "all", "device": "all" }, "complete": true, "start": "2026-12-02", "end": "2026-12-29", "clicks": 840, "impressions": 21000 }
}
```

- **index**: both counts from one day. `eligible` is every page you want in search, normally the sitemap.
- **pages**: inspect the pages of the baseline again, then add the new ones. States: `indexed`, `discovered`, `crawled`, `unknown-to-google`, `duplicate`, `blocked` (robots.txt or noindex), `broken` (error, 404 or redirect), `other`, `not-read`. `published` is the day the page went live, or `null` when you do not know it.
- **traffic**: whole weeks, the same number in both files, one period after the other.
- **changes.json** holds what the site did: `{"removed": [{"url", "date", "reason"}], "events": [{"date", "topic", "what"}], "recovery": null}`. List a page as removed only when somebody took it out of search on purpose. Topics: `deploy`, `sitemap`, `canonical`, `robots`, `noindex`, `errors`, `manual-action`, `security`, `move`, `google-update`, `season`, `other`.

With two stored scorecard runs, this writes the three files. Type the index counts, dates, removals and events yourself:

```sh
node "$SKILL/scripts/index-snapshot.mjs" --site . --from <older-run-id> --out seo/index/2027-01
```

## Decide

```sh
python3 "$SKILL/scripts/index-loss.py" seo/index/2027-01 --site example.com > seo/index/2027-01/index-loss.json
node "$SKILL/scripts/certify.mjs" issue --kind index-loss --bundle seo/index/2027-01 --site example.com --run 2027-01
```

| Verdict | Do |
|---|---|
| `investigate-site` | [Look for the cause](#look-for-the-cause) today. Publish no new group of pages |
| `investigate-pages` | The same checks, for the pages marked `lost`. With none marked, the indexed count fell, so the pages that left are ones you did not inspect: inspect more of them today |
| `UNKNOWN` | Say so, with the reason of each signal. Fetch what is missing. Never report it as steady |
| `steady` | Nothing fell past a limit, and the indexed count did not fall at all. Compare again on the `recheck` date |

| Limit (house default, December 2026) | Warning | Severe |
|---|---|---|
| indexed count, or inspected pages that were indexed | 10% down | 25% down |
| clicks or impressions | 25% down | 50% down |

Under 100 clicks, 1,000 impressions or 20 indexed pages in the sample, that signal is `UNKNOWN`. Google names none of these numbers.

| Reason | Means |
|---|---|
| `no-reading`, `partial`, `too-small` | not read, not read in full, or too little to compare |
| `unlike` | another method, country, device, search type or length of period, or periods that overlap |
| `old-period` | the traffic ends more than 10 days before the reading |
| `hidden` | new or removed pages could hide a loss or look like one. Inspect them, before and after |
| `disagree` | more pages were read as indexed than the count holds. Read both on one day |

| Step for a page | Do |
|---|---|
| `investigate` | It was indexed and is not now. Never wait |
| `site-first` | Settle the site before you touch this page |
| `wait` | New page, steady count. Link it from a crawled hub, then wait two weeks |
| `fix-page` | The page itself, by its state in [LIVE.md](LIVE.md#indexing-sample) |
| `find-history` | No earlier reading and no date. Look for old impressions or its publication date first |
| `read-again` | The inspection failed |

## Look for the cause

Check in this order and write each finding in `events` with its date: robots.txt, noindex, login walls, server errors, canonicals, the sitemap, deploys, the manual actions and security reports, a domain move, then [Google's updates](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history). Google's help names robots, noindex and login for a drop without errors ([page indexing report](https://support.google.com/webmasters/answer/7440203), read 2027-01-01).

- The cause stays UNKNOWN until one is shown. A date that matches is a guess, so write it as one.
- An empty manual actions page clears nothing. That report covers what a [human reviewer](https://support.google.com/webmasters/answer/9044175) decided, and automatic systems can lower or drop pages too ([spam policies](https://developers.google.com/search/docs/essentials/spam-policies), dated 2026-11-23).
- A season or a planned move can explain a fall. Record it. The alarm stays.
- When pages made from one template fell, stop that group and read a sample of it: does each page answer something the others do not?

## Recover in small steps

Fix a technical fault at once, everywhere. For anything else, test before you spread it.

1. Change at most 10 lost pages. Leave at least as many lost pages alone, to compare with.
2. Put the test in `changes.json` and run Decide again. A plan that breaks a rule is refused:

   ```json
   "recovery": { "change": ["https://example.com/a"], "hold": ["https://example.com/b"], "hypothesis": "UNKNOWN. Testing whether a real example helps", "start": "2027-01-05", "review": "2027-02-02" }
   ```

3. Inspect both sets on the review date, at least 28 days later. Widen the change only when the changed pages came back and the others did not. With so few pages that is a hint and no proof.

Never rewrite the whole site, by hand or with AI. Google warns against quick fixes and calls deleting content a last resort ([core updates](https://developers.google.com/search/docs/ranking/core-updates), dated 2026-12-01), and many generated pages without added value may break its policy ([generative AI](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content), dated 2026-12-01). Moving the same pages to a new domain is no repair: the spam policies list a new site that goes on breaking a policy as a way around it.

Promise no recovery and no date. After a spam update Google speaks of [months](https://developers.google.com/search/docs/ranking/spam-updates) (dated 2026-12-01), and nobody can say that a page will return.
