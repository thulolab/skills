# Keyword coverage

Answers two questions. Does a built, indexable page say what people search? And what do we do about each phrase?

Before proposing more pages, [screen existing opportunities](GUERRILLA.md#find-an-opening). That list covers the last 28 days and improves pages we have. This page finds what is missing.

The record is one folder, `$KEYWORDS`. The commands need Python 3.9 and Node.

| File | Holds | Made by |
|---|---|---|
| `sources.json` | where each phrase came from, paid quotes, results pages | you, from what you opened |
| `phrases.csv` | every row of every source | `coverage.py collect` |
| `coverage.json` | where each phrase stands on the built pages | `coverage.py match` |
| `decisions.json` | groups, judgements and one decision each | you, from `coverage.py draft` |

## Steps

1. **Collect phrases.** List the sources after [checking seasonal opportunities](FORECAST.md): Search Console queries, tracked keywords, suggestions, [rivals](#what-rivals-get-that-we-do-not), [threads](FORUMS.md), and the phrases assistants searched while answering (`aeo/searches.md`). Give each its market, the day you read it, and its own row count.
2. **Put them in one file.** `python3 "$SKILL/scripts/coverage.py" collect "$KEYWORDS/sources.json" > "$KEYWORDS/phrases.csv"`. Add sources without a CSV by hand, one row for each phrase. Leave `value` empty when nobody measured it. A zero is refused: unknown is not zero.
3. **Match** against the built pages, never the sources. `python3 "$SKILL/scripts/coverage.py" match "$KEYWORDS/phrases.csv" dist --site example.com > "$KEYWORDS/coverage.json"`. It ignores case, accents and punctuation, and reads only indexable pages in the phrase's language. Each phrase is in the head (title, h1 or description), in the body only, or nowhere.
4. **Group by question.** `python3 "$SKILL/scripts/coverage.py" draft "$KEYWORDS" > "$KEYWORDS/decisions.json"` lists every phrase with its demand. Put phrases that ask one question in one group. That is a judgement: name who made it and when. No source, results page or `coverage.json` may be newer than that day, so after reading one again, look at the groups again and write the new day.
5. **Open the results page** for each group worth a page, and record at least three results from different sites. Search the question of the group or one of its phrases: a results page of any other search supports nothing.
6. **Decide** each group with the table below, then [certify the record](#certify-the-record).
7. **Edit** what was decided. A sentence must read naturally to the visitor. A list of variants is keyword stuffing. An exact-match miss alone never requires a rewrite.
8. **Measure.** On the review date run step 3 again and record before and after.

## The decision

First match wins. `fit`, `served`, `missing` and `needs` are your judgements. The decision is not.

| Facts | Decision |
|---|---|
| `fit` no: brand of another, off-intent, or nothing we can truthfully answer | `reject` |
| `fit` unknown, or `served` unknown | `unknown` |
| two or more pages serve the question | `merge-existing`, or give each its own subject |
| one page serves it and something is `missing` | `improve-existing` |
| one page serves it and nothing is missing | `defer` |
| no page, and no suggestion, volume or impression | `defer` |
| no page, demand, and `needs` is article, product or tool | `create-article`, `create-product-page` or `create-tool` |
| no page, demand, and `needs` is unknown | `unknown` |

`needs` is what the results page rewards. A calculator is not beaten by an article.

Example: 300 people a month look for a recipe cost calculator, no page of ours has one, and two of three results are tools. That is `create-tool`. A thread asks where somebody's meals went, and nobody measured the search. That is `defer`, with the day to look again.

## Write the record

A group in `decisions.json`, and one of its phrases:

```json
{ "id": "cost", "country": "us", "language": "en", "need": "What does this recipe cost?",
  "fit": "yes", "served": { "none": "site" }, "missing": "", "needs": "tool", "results": "sums",
  "considered": [{ "page": "https://example.com/budget/", "why": "covers the week, not one recipe" }],
  "page": "https://example.com/cost/", "decision": "create-tool", "reason": "calculators win this search",
  "action": "write the brief", "measure": "impressions", "review": "2027-01-29" }
{ "phrase": "recipe cost calculator", "country": "us", "language": "en", "group": "cost",
  "demand": { "estimate": 300 }, "recurring": false }
```

- `served` is `{ "pages": [...] }`, `{ "none": "site" }` after step 3 read every page, `{ "none": "<source id>" }` from an export, or `"unknown"`.
- `demand` is `observed` only from Search Console. Every other number is an `estimate`, never expected visits.
- `considered` lists each page whose title, h1 or description already says a phrase of the group.

A source and a results page in `sources.json`, beside `quotes`:

```json
{ "id": "may", "kind": "search-console", "ref": "may.csv", "country": "us", "language": "en", "on": "2026-06-04", "rows": 412,
  "quote": null, "charged": 0,
  "window": { "start": "2026-05-01", "end": "2026-05-31", "search": "web", "filters": ["country: us"], "method": "Search Console export",
    "limit": 1000, "hidden": "unknown", "pages": false, "limits": "rare queries are left out" } }
{ "id": "sums", "query": "recipe cost calculator", "country": "us", "language": "en", "on": "2026-12-30",
  "provider": "DataForSEO", "lookup": "results page", "quote": "q2", "charged": 2000,
  "top": [{ "url": "https://rival.example/cost", "format": "tool" }] }
```

`kind` is search-console, tracked, assistant, suggestion, rival, volume or forum. A rival adds `site`, and a forum thread `posted`. Every source and every results page states its bill, as [below](#quote-a-paid-lookup). `format` is guide, list, video, forum, product, store, tool or other.

## Look back twelve months

Use it for phrases that return every year and questions the last 28 days miss. For advice in an [owner report](REPORTS.md) a group is as old as the end of its newest period, so for a yearly phrase export the last 12 months again, up to now. Export each whole month by itself, as its own source. A window is 28 days or 1 to 12 whole months.

- `recurring` takes readings in three separate whole months with the same search type and filters.
- Search Console leaves out rare queries and shows at most 1,000 rows ([data limits](https://support.google.com/webmasters/answer/96568), read 2027-01-01). A phrase missing from an export is unknown, not absent. The record refuses "no page" from an export that is cut, filtered, hides queries or does not link them to pages.

## When the searcher is ready to buy

A price, a named feature or "app for ..." is a search close to a purchase. It goes through the same table, and the answer is usually a page we have.

Example: "meal planner with shared grocery list". The feature page exists and never shows the shared list. That is `improve-existing`: show two phones on one list, name the platforms, count store visits from that page, review after 28 days. A second page for "shared shopping list planner" would say the same thing twice.

- A new page needs something the product does today that no page of ours says. Its [brief](CONTENT.md#record-the-page) is refused without a released capability, a next step and a measure.
- Measure one action you may already count. New tracking waits for the owner's yes. Nobody counted it means unknown: never fill in installs, sales or a rate.
- Useful and selling are two findings. The judge of the brief answers the first, the review the second. That pages for such searches sell more is unknown until then.

## What rivals get that we do not

Adds one more source to step 1. Use the rows the owner already has first.

1. **Pick the rivals.** Up to three sites that keep appearing on the results pages for our own queries. An app rival with no search traffic has nothing to show here.
2. **Price the lookup, then ask.** Ask for phrases where the rival stands at 1 to 20, each with **the page that ranks**, position and volume, brand names left out. With OpenSEO connected, call the Skill tool with `openseo:competitor-analysis` (`get_ranked_keywords`, `get_serp_results`, `get_backlinks_overview`). In `seo-utils`, find the lookup with `search_actions`. With neither, quote DataForSEO's ranked keywords: $0.012 a request and $0.00012 a row, about $0.13 for 1,000 rows of one rival (read 2027-01-01, check again). Run nothing before [the quote is certified](#quote-a-paid-lookup).
3. **Say why the rival wins** from its ranking page: what it answers that ours does not, and which sites link to it. Mark each reason seen or guess.
4. **Decide** with the same table. That a rival ranks is no reason for a page.

### Quote a paid lookup

Write `quote.json` in a folder of its own. Money is in whole millionths of a dollar, so 12000 is 1.2 US cents. `total` is the most the lookup can cost: `calls`, times the price of a call plus that of every row. `rows` is the limit for one call.

```json
{ "provider": "DataForSEO", "lookup": "ranked keywords", "targets": ["rival.example"], "country": "us", "language": "en",
  "calls": 1, "rows": 1000, "price": { "currency": "USD", "perCall": 12000, "perRow": 120, "readOn": "2027-01-01" },
  "total": 132000, "approval": null }
```

Show the owner the scope and the total. After their yes, `approval` holds `by`, `on`, `currency`, `total` and `scope`, which repeats the seven fields from `provider` to `rows` as they approved them. Never write it for them.

```sh
node "$SKILL/scripts/certify.mjs" issue --kind quote --bundle "$QUOTE" --site example.com --run 2027-01
```

Issue it on the day of the lookup. A yes is good for 30 days, and after that the price is read and the owner asked again. It is judged on the day you issue, with every use the other records name, so an older `--as-of` helps nobody. After an update of the skill `migrate` renews the certificate of an unchanged quote as it stood, also when its yes ran out since or its own lookup spent it. When other uses leave too little of the yes, it is not renewed and waits for the owner. A nonzero exit means do not run the lookup. Afterwards copy the quote into `quotes` with an `id`, and give the source or the results page that id in `quote`, the real bill in `charged`, and `provider` and `lookup` spelled as in the quote. The yes covers no other provider or lookup. For a rival its site, and for a results page its `query` as written, has to be one of the `targets`. Write `null` in `charged` when nobody knows the bill: it then counts in full. What cost nothing has `"quote": null, "charged": 0` and no provider or lookup. That it was free is your word: no script can see it, so say it only after you looked. One yes pays once: quotes with the same `approval` share it, whatever their `id` and however the name is spelled in capitals. That holds for every `sources.json` and every certified `quote.json` under the site's `seo` folder, so `SEO-QTE-007` refuses a quote whose yes was spent there, and a certified quote holds its yes until a record names the lookup. Keep all of them there, because a record outside that folder is not seen, and a link in it stops the check. A bill above the yes is refused. Write the real amount, stop, and tell the owner.

## Certify the record

```sh
node "$SKILL/scripts/certify.mjs" issue --kind keywords --bundle "$KEYWORDS" --site example.com --run 2027-01
```

Done when it exits 0. It refuses a dropped phrase, a decision the table does not give, a new page without demand and a results page, two groups with one question, a rejection without a reason, a gap read from a cut export and a cost nobody approved. It cannot tell whether two phrases ask one question or whether a page fits: those stay judgements.

A new product page or tool goes on to [its brief](CONTENT.md#record-the-page), a new article to [thulolab-article](../thulolab-article/SKILL.md).

## Languages

Research each language on its own. Observed: a page on the exact question can reach page one quickly in a less contested language.
