# Choose next month's searches

Run before commissioning a search article or planning a month. Today's risers and news spikes are not next month's demand.

1. **Task.** Start from what the site can credibly answer. Pull its Search Console queries for the last 28 complete days, by country and language. No access or no history means unknown.
2. **Trends.** In [Explore](https://trends.google.com/trends/explore), compare candidates in one chart: Web Search, the reader's country and language, five years. Export Interest over time as CSV with an English Week or Month header, and keep it with the Explore URL. Then:
   ```sh
   mkdir -p "$SEASON" && cp multiTimeline.csv "$SEASON"/
   python3 "$SKILL/scripts/next-month.py" "$SEASON/multiTimeline.csv" > "$SEASON/outlook.json"
   node "$SKILL/scripts/certify.mjs" issue --kind outlook --bundle "$SEASON" --site example.com --run 2027-01
   ```
   It compares the target month with the month before it in each of the last three years. `candidate` rose at least twice by 5 points and 20 percent, `hold` did not repeat, `insufficient` lacks readings in one of the years it lists under `missing_years`. Each month is the median of its readings, and a weekly one needs four. A week belongs to the month it starts in. `--as-of YYYY-MM-DD` replays a past date: pass the same one to both commands. A nonzero exit from either means there is no seasonal claim to make.

   A 0 or `<1` is no reading: Google writes it when there are too few searches to count, and nothing can rise by a percentage of zero. A term that is silent out of season therefore stays `insufficient`. Plan it from your own dated evidence, such as last year's Search Console, and make no Trends claim.
3. **Read it with care.** The index is relative interest: no search counts, no rank, no forecast. A holiday that moves can fall in another month, so check its next local date.
4. **Decide.** Look at the results for the exact query in the reader's country: three independent pages, what each answers best, and the gap you can fill. Improve a matching page before opening a new URL. Publish before the rise, allowing for the site's crawl lag. Zero recommendations is a valid result.

## Save the evidence

Set `search.trends` in the record. Paths resolve from where you run the check.

- Seasonal: `{ "mode": "seasonal", "bundle": "the certified folder", "target": "YYYY-MM", "series": "exact column label", "explore": "Explore URL", "evidence": "why this query fits the region and task" }`. `check-article.mjs` checks the [certificate](ASSURANCE.md#certify-an-output) again and needs a candidate for this month or next.
- Evergreen: `{ "mode": "evergreen", "check": "YYYY-MM-DD: Explore result, or why there was no access", "evidence": "independent source of steady demand, dated" }`. The check is at most 30 days old. It carries no seasonal claim.
