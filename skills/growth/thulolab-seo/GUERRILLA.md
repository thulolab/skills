# Low-cost organic experiments

Change one main thing on an existing URL, keep the before state, and set a review date.

## Find an opening

Export Pages and Dates from Search Console for the last 28 complete days, whole property, no filters, in English. A filtered zero can hide clicks.

```sh
python3 "$SKILL/scripts/opportunities.py" Pages.csv Dates.csv
python3 "$SKILL/scripts/opportunities.py" Pages.csv Dates.csv --check-title "$PAGE_URL"
```

Search Console can list one page under several addresses, such as `/guide/` and `/guide/#prices`. The list has one row for each page and judges its sums. Jump links, `http`, `/guide`, `/guide/` and `/guide/index.html` are one page.

- **`url`** is the first of these addresses in the export, without its jump link. Ask `--check-title` and open a title test under it. **`addresses`** names every one that was added.
- **`clicks`** and **`impressions`** are sums. A search that showed two addresses of the page counts for each, so the impressions can be higher than the searches that showed it.
- **`position`** is the mean weighted by impressions. `/guide/` at 3.0 with 100 impressions and `/guide/#prices` at 9.0 with 200 make 7.0. Where that number is rounded, `positionExact` holds the fraction that was judged. A page without any impression keeps the position of its first row.

An export with both `www` and the bare host mixes two properties and is refused: export the one readers reach. A query such as `?page=2` is another page, so look yourself for rows that differ only in a tracking part.

Before acting on the list, save it as `opportunities.json` beside both exports and [certify it](ASSURANCE.md#certify-an-output). A nonzero exit means do not use it.

- **review-title**: no clicks, 50 or more impressions, position 20 or better. Look at the real result page first, then test one more accurate title. A false title is corrected at once, whatever the numbers.
- **improve-existing**: 50 or more impressions at position 4 to 20, with clicks. Find what the reader still has to leave the page for, and add it. Keep the title.
- **inspect-intent**: does the search want a tool, a video or a list instead? Two URLs with impressions are a reason to look, not proof that they compete.
- **low-data**: keep the baseline and wait.

## Select one tactic

| Action | Do | Measure |
|---|---|---|
| refresh | replace the outdated or failing passage, same address | clicks on the same queries |
| resource | publish the checklist, template or tool the strong results leave to the reader, at a stable link | uses, links, shares |
| internal-link | link from a page readers already visit, at the unanswered question | onward visits |
| title | only with a [certified title test](#open-a-title-test); keep the body unchanged | clicks and CTR on the same queries |
| new-intent | a [certified keyword decision](COVERAGE.md#the-decision) that no page serves the task, then link it from its hub | indexing, impressions |

Outreach is a complete, useful reply that states who we are, kept as a draft until the owner says send. Links bought or swapped for ranking, bulk comments and doorway pages are out ([spam policies](https://developers.google.com/search/docs/essentials/spam-policies), read 2027-01-01).

**A paid mention**, such as a place in somebody's "best apps" list, is an advert:

- The owner's yes names the site, the amount and the label the reader will see. A link in it carries `rel="sponsored"` or `nofollow`. Open the page after it is out and check both.
- Decline to pay for a higher place, or for a mention that hides the payment.
- Google says that seeking mentions that are not genuine helps less than it seems ([AI optimization](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), read 2027-01-01). Whether it will punish paid places is unknown, so predict nothing.

No script checks another site's page. This stays the owner's judgement.

## Open a title test

Make a folder whose `baseline/` holds the two exports, `opportunities.json` and its certificate. Write `experiment.json` beside `baseline/`, then certify the folder:

```json
{ "action": "title", "url": "https://example.org/page/", "metric": "clicks and CTR on the same queries",
  "baseline": { "start": "2026-11-30", "end": "2026-12-27" }, "start": "2027-01-01", "review": "2027-01-29" }
```

```sh
node "$SKILL/scripts/certify.mjs" issue --kind experiment --bundle "$TEST" --site example.org --run 2027-01
```

It refuses a page the certified list does not call `review-title`, a baseline that ends on or after the start or more than 10 days before it, and a review before 28 whole days. Search Console lags about three days, so 10 leaves a week to write the title (house default).

## Save the decision

Put this under `search.experiment`. `bundle` is the certified folder of a title test, and its dates, address and measure must match. Other actions omit it. For a new page, `basis` is the documented need. `metric` is the measure from the table: one of them where it lists several. The review comes after 28 whole days of the change, so it compares like with like.

```json
{ "action": "refresh", "url": "https://example.org/page/", "basis": "28 days, 127 impressions, 2 clicks, position 16.5",
  "quote": "exact words from the article", "metric": "clicks on the same queries",
  "start": "2027-01-01", "review": "2027-01-29" }
```

At the review, record keep, revise or revert with both numbers. If demand moved or an update overlapped, say the cause is unknown.
