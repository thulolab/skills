# Google Search decisions

Open the linked guidance again when controls or rankings change. The dates say when each page was last read.

## Missing or wrong in Search and AI answers

1. Check crawling, indexing, the chosen canonical and the rendered mobile text in URL Inspection.
2. Check snippet rules: a passage they exclude cannot be cited. Change a setting only with the owner's yes ([controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls), read 2027-01-01).
3. Keep the evidence and its limits in visible text, side by side. Google Search needs no special file, markup or paragraph written for AI, and ignores `llms.txt` ([AI optimization](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), read 2027-01-01). Other engines do not say, so promise nothing for them.
4. Compare the answer with the cited page, dated. Log wrong facts apart from missing citations ([attribution](https://developers.google.com/search/docs/fundamentals/gen-ai-attribution-factuality), read 2027-01-01).

Propose crawl budget work only with evidence: over a million pages, over 10,000 that change daily, or a large share "Discovered, currently not indexed". Google calls these rough sizes ([crawl budget](https://developers.google.com/crawling/docs/crawl-budget), read 2027-01-01). Otherwise keep the sitemap current and go to [INDEX-LOSS.md](INDEX-LOSS.md).

## Who may crawl

Search and AI training are two decisions, and both are the owner's. On Cloudflare they sit under Security, Settings, Bot traffic, "AI Crawler and Agent access policies" ([settings](https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/), read 2027-01-01).

| The owner wants | Do |
|---|---|
| search kept, AI training declined | Search: Allow. Training: Disallow. Bot Preference Sync: on. Googlebot, Bingbot and Applebot keep crawling, and crawlers that only train are stopped |
| crawlers that do both stopped | Say first that Block now stops Googlebot, Bingbot and Applebot, so their search goes too. "Block on pages with ads" does the same on those pages. Change nothing without a yes that repeats this |
| to know what holds now | Read the three policies and the sync switch, open the live `robots.txt`, read verified bots in Security Events, and run the live test in Google's and Bing's URL inspection |
| the same, and nobody can open the dashboard | Report UNKNOWN and hand over the steps of the row above |

Training: Block left search alone until 15 September 2026, so older advice to use it is now harmful ([Cloudflare](https://blog.cloudflare.com/accountable-mixed-use-ai-crawlers/), dated 2026-09-15, read 2027-01-01).

- **Bing** does not learn of the refusal from that setting. Add `<meta name="Bingbot" content="ai-training:disallow">` to each page, which Bing honours from 1 February 2027, as it crawls ([Bing](https://www.bing.com/webmasters/help/new-ai-preferences-2t1cc16d), read 2027-01-01).
- **AI Overviews and AI Mode** are part of Google Search. Declining training leaves them on. Search Console has a separate control for them ([controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls), read 2027-01-01).

Afterwards `verify-live.mjs --training declined` has to pass ([LIVE.md](LIVE.md#right-after-a-deploy)). It cannot show what the edge does with the real crawlers: that stays UNKNOWN until somebody reads the dashboard or the bot log.

## A ranking change

1. Note the dates: [updates](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history), our releases, tracking changes. Overlap is not a cause.
2. Split by query, page, country, device and search type, against demand in [FORECAST.md](FORECAST.md). A new query mix moves an average while every page holds.
3. After a [core update](https://developers.google.com/search/docs/ranking/core-updates), wait a full week, then compare that week with the one before the update began. Do not rewrite a site for a small shift. After a [spam update](https://developers.google.com/search/docs/ranking/spam-updates), look for a real violation (both read 2027-01-01).
4. When many pages fall together, or clicks fall by a quarter, run [INDEX-LOSS.md](INDEX-LOSS.md) before any advice to wait or rewrite. Then count the index by page type: pages, clicks and views each. A type that fills the index and earns nothing is the first to question ([Taking pages out of search](PUBLISHING.md#taking-pages-out-of-search)).
5. A site move is ruled out by building the site before and after it and comparing every page, not by the dates.
6. A tool's own score is not a ranking prediction. Feedback to Google is drafted for the owner, never sent.
