# Checking the live site

The build passing says nothing about what visitors and crawlers receive.

## Right after a deploy

1. **Which build is live.** A production build exists for the merged commit ([PUBLISHING.md](PUBLISHING.md#deploys)).
2. **Each changed URL**: 200 with no redirect, the new title and a new sentence in the raw HTML, a canonical naming itself, no noindex in the page or in the `X-Robots-Tag` header.

   ```bash
   curl -sS -D - "https://<site>/<path>" | grep -iE '^HTTP|x-robots-tag|<title>|rel="canonical"|name="robots"'
   ```

3. **Each removed or renamed URL**: one 301 straight to its replacement.
4. **Sitemap and feeds** list the new pages with today's date and none that wait.
5. **Sample**: `check-live-indexing` over every 15th sitemap URL, 8 at a time.
6. **The index job's log** names the URLs it sent.

Done when every changed URL has a line in the PR or report with its status, and the sample shows 0 problems.

## Monthly crawl

Run the site's crawler at 5 requests a second or fewer. It covers:

| Check | Passes when |
|---|---|
| robots.txt | allows Googlebot, Bingbot, GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot and CCBot, or the owner's written policy says otherwise; names the sitemap |
| Sitemap | equals the set of indexable pages found, no duplicates |
| Noindex | only on the allow-list |
| Canonical | each page names itself |
| http and www | one hop to the canonical host |
| Redirects | no chains, and no internal link that points at a redirect |
| Broken links | none |
| 404 | an invented path answers 404, not 200 |
| Orphans | every page has an internal link |
| Raw HTML | main text present without JavaScript |
| Images | the first image is not lazy-loaded; width and height set |
| JSON-LD | matches visible text |
| Mobile | same text as desktop |
| Preview hosts | workers.dev and preview addresses closed or noindex |
| Status and speed | no server errors; one page per template in PageSpeed |

A crawler identity in the user agent proves the robots rules and the CDN's rules for that name. It does not prove the real bot's address gets through: read crawler hits in the CDN logs or Clarity for that.

## Indexing sample

URL Inspection on the home pages, hubs, the top 20 pages by impressions and 20 random ones. The quota is about 2,000 a day per property; a few hundred is enough. Record coverage state, Google's canonical against ours, and last crawl date.

| State | Next step |
|---|---|
| Unknown to Google | internal links and sitemap, then request indexing for money pages |
| Discovered, not crawled | link it from a crawled hub, then wait two weeks |
| Crawled, not indexed | the page itself: thin, close to another page, or no demand. Improve or merge |
| Different canonical chosen | two pages answer one search: merge or separate them |
| Indexed, no impressions | wording and demand ([COVERAGE.md](COVERAGE.md)) |
| Indexed, impressions, no clicks | the title rule in COVERAGE.md |

Keep a dated baseline file of the whole sweep. Compare against it before deciding on new pages.

## Record

Write results to `marketing/metrics/`, one line per check, and set the matching dates in `seo/attestations.json`. Fix failures in the generators or sources, never in built HTML.
