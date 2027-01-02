# Checking the live site

The build passing says nothing about what visitors and crawlers receive.

## Right after a deploy

1. **Which build is live.** A production build exists for the released commit (`thulolab-website`, DEPLOY.md).
2. **The live pages.** Name each changed URL with a sentence that is new in it:

   ```bash
   node .agents/skills/thulolab-seo/scripts/verify-live.mjs https://<site> --expect "/<path>=<new sentence>" --every 15 --moved website/seo/retired-urls.json
   ```

   Add `--same "/<path>=dist/<path>/index.html"` to fail when the host serves another build than yours, and `--record <file>` to keep the result. [LIFECYCLE.md](LIFECYCLE.md) passes both.

   It checks the changed URLs and every 15th sitemap URL: 200 with no redirect, title, one h1, a canonical naming itself, translations that are published, no noindex in the page or header, text present without JavaScript, JSON-LD that parses, and the sentence. For the site it checks each sitemap file, sitemap duplicates and hosts, and that an invented path answers 404. It also follows the addresses beside the site: `http`, `www` or its opposite, and each `--also <origin>` answer one permanent redirect to the same page. It reads the security headers the site really sends.

   A run that names no changed URL is refused. Anything it could not read is a failure with its name: a page that is not HTML, a sitemap part, a retired note, a sample size. Name a file that is not a page with `--file /llms.txt`. `--path` without `--expect` proves that the page answers, not that the new text is on it.

   **Crawlers**: 11 names must be allowed by robots.txt on every checked page. Pass the owner's policy when it differs, and the run then fails if robots.txt does not carry it out:

   | The owner wants | Pass |
   |---|---|
   | one crawler refused | `--blocked <name>` |
   | search kept, AI training declined ([Cloudflare](SEARCH.md#who-may-crawl) writes it for Training: Disallow) | `--training declined` |

   The run also asks for robots.txt under each allowed crawler's name, on this site only, and for the changed pages as Googlebot, Bingbot and Applebot. The other crawlers are asked for one page. A refusal fails: the edge stops that crawler, or stops strangers who use its name. Read its verified requests in the CDN's security log, or run the live test in URL Inspection, and pass `--edge-read <name>` only after you saw it get in.

3. **Each removed or renamed URL**: `--moved` follows every line of `seo/retired-urls.json` and wants one 301 or 308 straight to a page that answers 200, or a 404 or 410 when the note gives a reason and no address. Write a move as `moved to /new-address` and nothing after it. Leave the flag out on a site without that file.
4. **Sitemap and feeds** list the new pages with today's date and none that wait.
5. **The index job's log** names the URLs it sent. A green job that sent none had nothing due. When you did change a page, find out why: its `lastmod` is not today, or that day's text was accepted before.

Done when `verify-live.mjs` exits 0 and its last lines, with the page counts and what stays unknown, are in the PR or report.

## Monthly crawl

Run `verify-live.mjs` with `--crawl-only --every 1` for the rows it covers (observed: a 2,400 URL site takes minutes, so run it in the background), and the site's own crawler, at 5 requests a second or fewer, for the rest:

```sh
node scripts/seo-crawl.ts --workers-dev <account> --out marketing/metrics/crawl.json
```

It reads the owner's crawler policy from `crawlers` in `site.config.json`, the same one the gate reads. `verify-live.mjs` does not read that file, so pass it the same policy as above. Without `--workers-dev`, the name before `.workers.dev` in the Cloudflare dashboard, it says that the preview host was not checked. It fails on a sitemap part it could not read and on a crawl that `--limit` cut short, because neither is a whole crawl. Every linked address has to end in 200. One that refused the crawler (403 or 429) or was down (502, 503, 504 or no answer) is named `not-read`, and the run is no pass: run it again later or at a lower `--rate`. A page is closed when a robots tag or an `X-Robots-Tag` header says `noindex` or `none`. `node scripts/check-live-indexing.ts --every 1` is the quick check that no sitemap page is closed to search. With `--host <origin>` it reads that host only, and a sitemap address on another host fails.

It names every address that breaks a rule on robots, sitemap, noindex, canonicals, redirects, broken links, the 404 page, orphans, text without JavaScript, images, JSON-LD, the mobile copy or an open preview host. By hand, put one page of each template through PageSpeed.

A request that carries Googlebot's name from your machine is not proof of what the real Googlebot gets, because a CDN checks the real one by its address. That is why `verify-live.mjs` ends with `edge UNKNOWN`. Read crawler hits in the CDN logs or Clarity before you say that a crawler gets in.

For a ranking loss or an AI visibility discrepancy, follow [SEARCH.md](SEARCH.md) before changing text or crawler settings.

## Indexing sample

First ask whether the site is losing pages: compare this sample with the last one in [INDEX-LOSS.md](INDEX-LOSS.md). A page that was indexed before and is not now is never told to wait. The rows below for pages outside the index are for a page that the comparison marks `wait` or `fix-page`.

URL Inspection on the home pages, hubs, the top 20 pages by impressions and 20 random ones. The limit is 2,000 a day for each site ([usage limits](https://developers.google.com/webmaster-tools/limits), read 2027-01-01); a few hundred is enough. Record coverage state, Google's canonical against ours, and last crawl date.

| State | Next step |
|---|---|
| Unknown to Google | internal links and sitemap, then request indexing for money pages |
| Discovered, not crawled | new page on a steady site: link it from a crawled hub, then wait two weeks. Older page: its links, and why Google skips it |
| Crawled, not indexed | the page itself: thin, close to another page, or no demand. Improve or merge |
| Different canonical chosen | two pages answer one search: merge or separate them |
| Indexed, no impressions | wording and demand ([COVERAGE.md](COVERAGE.md)) |
| Indexed, impressions, no clicks | the [title rule](GUERRILLA.md#find-an-opening) |

Save the whole sweep as the next `current.json`. Compare before deciding on new pages.

## Record

Note each check in `marketing/metrics/`, one line with the command and its exit code, and set the matching dates in `seo/attestations.json`. Those notes are for you and carry no certificate. What goes to the owner is a [certified report](REPORTS.md). Fix failures in the generators or sources, never in built HTML.
