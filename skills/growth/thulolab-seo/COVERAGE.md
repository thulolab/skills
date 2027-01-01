# Keyword coverage

Answers one question: for each phrase people search, does a built, indexable page say it, and where?

Before proposing more pages, [screen existing opportunities](GUERRILLA.md#find-an-opening).

## Steps

1. **Collect phrases** after [checking seasonal opportunities](FORECAST.md), each with source and date: tracked keywords, Search Console queries of the last 28 days, and the phrases assistants searched while answering (`aeo/searches.md`). Done when each source has a count.
2. **Put them in one file.** List each source in `sources.json` with its market, its file and its row count, then `python3 "$SKILL/scripts/coverage.py" collect sources.json > phrases.csv`. Leave `value` empty when nobody measured it: unknown is not zero.
3. **Match** against the built pages, not the sources. `python3 "$SKILL/scripts/coverage.py" match phrases.csv dist --site example.com > coverage.json` ignores case, accents and punctuation, and reads only indexable pages in the phrase's language. Three results: in the head (title, h1 or description), body only, nowhere. `coverage.py draft` lists every phrase with its demand, ready for a decision.
4. **Sort the misses.**

   | Class | Meaning | Do |
   |---|---|---|
   | A | brand, navigational, off-intent or ambiguous phrase | leave out, with the reason |
   | B | nobody answers this question on the site | a new page, after checking that no page already serves the intent |
   | C | the page exists and the wording is missing | add natural wording only when it improves understanding, otherwise record a semantic match |

5. **Edit** by class. A sentence must read naturally to the visitor; a list of variants is keyword stuffing.
6. **Measure.** Rerun step 3, record before and after, and set a re-check date about 4 weeks out for impressions and position.

Record a decision for every phrase. An exact-match miss alone never requires a rewrite.

## What rivals get that we do not

Adds one more source of phrases to step 1. Use the rows the owner already has first.

1. **Pick the rivals.** Up to three sites that keep appearing on the results pages for our own queries. An app rival with no search traffic has nothing to show here.
2. **Price the lookup, then ask.** Tell the owner the rival domains, country, language, row limit and total cost. Ask for phrases where the rival stands at 1 to 20, each with **the page that ranks**, position and volume, brand names left out. With OpenSEO connected, call the Skill tool with `openseo:competitor-analysis` (`get_ranked_keywords`, `get_serp_results`, `get_backlinks_overview`). In `seo-utils`, find the lookup with `search_actions`. With neither, quote DataForSEO's ranked keywords: $0.012 a request and $0.00012 a row, about $0.13 for 1,000 rows of one rival (read 2027-01-01, check again).
3. **Group by question.** Put the rows beside our Search Console queries. Phrases that the same pages rank for are one question and get one page.
4. **Open the results page** for each group worth having. Note what wins: a guide, a tool, a list, a store page. A calculator is not beaten by an article.
5. **Say why the rival wins** from its ranking page: what it answers that ours does not, and which sites link to it. Mark each reason seen or guess.
6. **Sort** with the table in step 4 above. That a rival ranks is no reason for a page: the phrase has to fit what this site can truthfully answer. Volume and position here are the tool's estimates, never expected visits.

Done when every group has a decision, and the first three have an action, a measure and a review date.

## Rules

- **Titles** change only when Search Console shows 0 clicks, 50 or more impressions and an average position of 20 or better over 28 days. A title that earns clicks stays. This is a house rule for optimization. Correct a misleading or inaccurate title regardless of performance.
- One page per intent. Two pages quoting the same material for one search compete: merge them or give each its own subject.
- Research each language on its own. Observed: a page on the exact question can reach page one quickly in a less contested language.
- Demand first. A phrase with no suggestion, volume or impressions behind it gets no page.
- For volumes and results pages use the OpenSEO plugin or the `seo-utils` MCP when connected. Quote a paid lookup's price before running it.