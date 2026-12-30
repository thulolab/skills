# Phase 6: Website, search engines and AI assistant visibility

Reads: config.md (`Search Console properties`, `Bing sites`, `GA4 properties`, `Keychain items`), `ai-visibility.md`. The site repo changes only through a branch and PR (RULES.md rule 20).

Use `thulolab-article` for article copy. Use `thulolab-seo` for the checklist gate, keyword coverage, the AI answer audit, index submission and live checks. This page holds the monthly numbers and the scripts that make them.

## Website content

1. Pages that answer what people ask: a landing page per language, free assets the app's audience wants, per-topic pages, hubs, blog posts with FAQ blocks. FAQPage markup gives valid markup and quotable text; it is not a rich result.
2. Question harvest: seed phrases across clusters and languages into suggestions (Google Suggest, Bing keyword stats, People Also Ask through firecrawl `firecrawl_scrape`, volumes through openseo `get_keyword_metrics`). Keep a kept and dropped list with a reason for each in `keywords/questions-<yyyy-mm>.md`.
3. Situation check: five realistic reader personas per page type, re-read monthly (`situation-check-<yyyy-mm>.md`).
4. Titles keep the ASO words tracked in RespectASO (RULES.md rule 13). Titles change only under the Search Console rule (0 clicks, 50 or more impressions, average position 20 or better), through the generators.
5. Quoted source text (scripture, statistics, laws) comes from verified sources with enforcement tooling in the build (make target, pre-commit hook, CI).
6. Validate before merging. Check the production branch and any page holds. After the authorized release prove that the deploy and the index job both ran (`thulolab-seo`, LIVE.md): both have failed silently.

## AI assistant visibility (monthly)

Check the latest [site report](../thulolab-seo/SCORECARD.md) and [recorded audit](../thulolab-seo/AEO.md#recorded-audits-for-the-scorecard) before collecting. Reuse a matching audit and record its date, engine, market, prompt set and coverage in the monthly report. Keep Google AI traffic separate from prompt outcomes. Use the procedure below for a separate ChatGPT series only when needed. Never pool runs with different prompts or settings.

Use a fixed prompt list in `ai-visibility.md`. Phrase prompts the way a customer asks, never naming the app except the branded ones at the end.

For each prompt, word for word, with the chrome-devtools MCP (`mcp__chrome-devtools__*`):
1. `new_page` at `https://chatgpt.com/?hints=search&q=<url-encoded prompt>` with a fresh `isolatedContext` named `aivis-<yyyy-mm>-<nn>`.
2. `press_key` Enter, then `wait_for` about 35 seconds.
3. `list_network_requests`: find the `POST .../unauth-mweb/conversation/updates` request.
4. `get_network_request` with `responseFilePath` set to `marketing/reports/aivis/<yyyy-mm>/p<nn>.network-response`. The path must be inside the repo or the MCP refuses. These files hold session tokens: keep `marketing/reports/aivis/` in .gitignore.
5. `close_page`.

Stop and report at a login wall, a rate limit or a bot challenge.

Then:

```bash
python3 -I "$SKILL_DIR/scripts/aivis_report.py" marketing/reports/aivis/<yyyy-mm> marketing/reports/aivis/<last-month> --brand '<app name|app id>' --unbranded-max <N>
python3 -I "$SKILL_DIR/scripts/chatgpt_stream_extract.py" marketing/reports/aivis/<yyyy-mm>/p01.network-response --brand '<app name|app id>'
```

The first prints the table (prompt, found by search, named, top domains, change since the baseline month). The second lists candidate pages, cited pages, image queries and where the pictures came from. "Found by search" is the metric; "named" is the outcome.

What one app saw (small sample, treat as a lead): the assistant named the app only in runs where its search returned the app's own pages (8 of 8), and cards took pictures from an image query like "<app name> app screenshots", so site image alt text, sitemap images and JSON-LD images need to tie the app's pictures to its name. Perplexity and Claude runs are optional and were not recorded.

## Search engines (monthly)

1. Search Console. Confirm which Google account answers before trusting a number (`thulolab-seo`, PUBLISHING.md). Preferred source: openseo `get_search_console_performance` with dimensions `["page","query"]` and the last 28 days per property, saved as `marketing/metrics/gsc-raw-<yyyy-mm>/<property>.json` (the host after `sc-domain:`). Then:

   ```bash
   python3 -I "$SKILL_DIR/scripts/gsc_monthly_pass.py" --raw marketing/metrics/gsc-raw-<yyyy-mm> --property sc-domain:example.com > marketing/metrics/gsc-pass-<yyyy-mm>.md
   ```

   Without `--raw` the script calls the API with `GSC_ACCESS_TOKEN` or gcloud application default credentials (needs the webmasters.readonly scope and the Search Console API enabled in the Cloud project; a 403 can mean the API is off, not the scope).
2. Bing: `python3 -I "$SKILL_DIR/scripts/bing_monthly.py" <yyyy-mm> --site https://example.com/ > marketing/metrics/bing-<yyyy-mm>.md`. The key is read from the Keychain item in config.md. Bing feeds ChatGPT's search.
3. Technical SEO: the monthly crawl and indexing sample in `thulolab-seo` (LIVE.md). Writes `metrics/technical-seo-<yyyy-mm>.md`, one line per checklist item.
4. Clarity AI Visibility (needs the web Clarity project, domain verification and a Cloudflare token with Logs Edit, Zone Read, Analytics Read, Zone Observability Read): clarity `get-bot-activity-overview`, `list-ai-crawlers` (labelColumn BotOperator, itemColumn BotAgent), `list-bot-path-requests`, `get-citation-overview`. If `list-connected-cdn-providers` does not show Cloudflare as connected, the token lapsed: tell the owner. The dashboard answered 403 until the domain was verified. Writes `metrics/clarity-ai-<yyyy-mm>.md`.
5. AI assistant visits: ask the owner for a fresh Umami export (no API on that plan), then:

   ```bash
   python3 -I "$SKILL_DIR/scripts/ai_referrals.py" <first-day> <last-day> --ga4 example.com=<propertyId> --web-host example.com --umami-export <zip> --csv marketing/metrics/ai-referrals.csv > marketing/metrics/ai-referrals-<yyyy-mm>.md
   ```

   GA4 data starts the day GA4 was wired; earlier baselines are empty. A 401 or 403 means the application default credentials lack the analytics.readonly scope: tell the owner, do not run a new login.
6. PageSpeed on the top pages and an Ahrefs Webmaster audit: save as `metrics/pagespeed-<yyyy-mm>.md`.

## Done when

- This month's captures, GSC pass, Bing pull, Clarity read and referral table are in `marketing/metrics/` and the numbers are in `monthly/<yyyy-mm>.md`.
- Each prompt where the app was not named has one action chosen from the diagnosis table in CADENCE.md.
