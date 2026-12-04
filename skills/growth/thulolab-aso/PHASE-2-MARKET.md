# Phase 2: Market and competitor baseline

Day 0 to 1 of an app's marketing, and again before any localization spend. The aim: who ranks, what people search, how hard it is, in which stores.

## Evidence rules (apply to every step)

- Popularity below Apple's top-500 cut is an estimate from RespectASO (`is_fallback` true). Say so in every table.
- Apple's popularity 5 is the floor of its scale. A cluster of 5s is limited resolution, not zero demand.
- A failed read is "unknown", never zero and never "unranked".
- Own-name strings are indexing checks, not wins.
- Numbers move: one phrase read 124 searches a day on one date and 23.5 eight days later in RespectASO. Re-read before committing localization money.

## Steps

1. Rival list. Pull the top 10 to 30 apps for the niche. Use respectaso `analyze_competitor`, `add_rival`, `get_rival_report`; Apple autocomplete through the copilot (`python3 "$COPILOT_DIR/scripts/copilot.py" keywords hints ...`); the iTunes Search API at depth 200; and subtitles from apps.apple.com pages (firecrawl `firecrawl_scrape`). Validate any scraper against a hand-recorded table before trusting it, and pause about 3.2 seconds between Apple calls. Writes: `marketing/snapshots/competitors-<cc>-<date>.json` and `.md`, `snapshots/top30-<cc>-<date>.json` (ids to re-check ratings weekly).
2. Demand, strongest source first:
   - Apple Ads popularity through `asc ads insights` into `metrics/popularity.csv`, and the per-genre cut into `metrics/popularity_cut.csv` (the cut is Apple's top-500 floor per genre and store; read the cut for the app's own genre, not the lowest genre).
   - respectaso `get_top_search_terms` for Apple's weekly top 500.
   - Apple autocomplete: demand proof for a phrase in that store.
   - Free tables from tryastro.app through the scripts: `node "$SKILL_DIR/scripts/astro-most-searched.mjs" config.json > marketing/snapshots/astro-most-searched-<date>.json` and `node "$SKILL_DIR/scripts/astro-localizations.mjs" config.json > marketing/snapshots/astro-localizations-<date>.json`. Config shapes are below. Run a one-row check against the live site first; the endpoints are third party and may change.
   - Google demand for web phrases: openseo `get_keyword_metrics` (costs credits; read the project's research log first), Google Suggest, Bing keyword stats.
3. Difficulty and competitors per phrase: respectaso `search_keyword` with `save=false` returns popularity, difficulty, estimated searches a day and the actual competitors with their rating counts in that store. Cross-check with `research_keyword` and `discover_combinations` when a phrase is new.
4. Market choice. For each candidate keyword run respectaso `opportunity_search` across storefronts (background scan: poll `get_opportunity_results` until `status` is `completed`; use `list_countries` to see which storefronts report popularity and offer a listing language). Add a per-store rival table and any audience filter the niche needs (population share, rights to text per language). Output: a ranked list of languages with a skip list.
5. Snapshot every pass: `marketing/snapshots/<topic>-<date>.md` from `snapshots/TEMPLATE.md`, raw data beside it. Header states sources, date and how to read the numbers.

## Config shapes for the tryastro scripts

```json
{"stores": ["us", "mx"], "genres": ["Games", "Lifestyle"], "core": ["<core term>"], "adjacent": ["<adjacent term>"], "exclude": ["<lookalike to drop>"]}
```

Use this for `astro-most-searched.mjs`: `core` words are the niche intent, `adjacent` words are the product type, `exclude` drops look-alike phrases. A hit with both lists is tier `exact`.

```json
{"shipped": ["en-US", "es-MX"], "priority": ["us", "mx"]}
```

Use this for `astro-localizations.mjs`: `shipped` are the store locales the app ships, `priority` the storefront codes that matter most. Output lists which shipped locale adds a keyword field in which storefront, and which missing locales would add the most.

## Done when

- Rival list, demand table and difficulty table exist as dated snapshots.
- Every figure that rests on an estimate says so.
- decisions.md records the market choice and the skip list with their evidence.
