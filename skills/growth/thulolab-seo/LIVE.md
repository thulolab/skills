# Checking the live site

The build passing says nothing about what visitors and crawlers receive.

## Right after a deploy

1. **Which build is live.** A production build exists for the released commit (`thulolab-website`, DEPLOY.md).
2. **The live pages.** Name each changed URL with a sentence that is new in it:

   ```bash
   node .agents/skills/thulolab-seo/scripts/verify-live.mjs https://<site> --expect "/<path>=<new sentence>" --every 15 --moved website/seo/retired-urls.json
   ```

   It checks the changed URLs and every 15th sitemap URL: 200 with no redirect, title, one h1, a canonical naming itself, translations that are published, no noindex in the page or header, text present without JavaScript, JSON-LD that parses, and the sentence. For the site it checks robots.txt against 11 crawlers, sitemap duplicates and hosts, and that an invented path answers 404. It also follows the addresses beside the site: `http`, `www` or its opposite, and each `--also <origin>` answer one permanent redirect to the same page. It reads the security headers the site really sends. A crawler the owner blocks on purpose is passed with `--blocked <name>`.

3. **Each removed or renamed URL**: `--moved` follows every line of `seo/retired-urls.json` and wants one 301 straight to a page that answers 200. Leave it out on a site without that file.
4. **Sitemap and feeds** list the new pages with today's date and none that wait.
5. **The index job's log** names the URLs it sent.

Done when `verify-live.mjs` exits 0 and its last line, with the page counts, is in the PR or report.

## Monthly crawl

Run `verify-live.mjs` with `--every 1` for the rows it covers (observed: a 2,400 URL site takes minutes, so run it in the background), and the site's own crawler, at 5 requests a second or fewer, for the rest:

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

For a ranking loss or an AI visibility discrepancy, follow [SEARCH.md](SEARCH.md) before changing text or crawler settings.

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
