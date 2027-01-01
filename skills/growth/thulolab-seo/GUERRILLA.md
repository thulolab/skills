# Low-cost organic experiments

Change one main thing on an existing URL, keep the before state, and set a review date.

## Find an opening

Export Pages and Dates from Search Console for the last 28 complete days, whole property, no filters, in English. A filtered zero can hide clicks.

```sh
python3 "$SKILL/scripts/opportunities.py" Pages.csv Dates.csv
python3 "$SKILL/scripts/opportunities.py" Pages.csv Dates.csv --check-title "$PAGE_URL"
```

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
| title | only when the command above allows it; keep the body unchanged | clicks and CTR on the same queries |
| new-intent | show why no existing page can serve the task, then link it from its hub | indexing, impressions |

Outreach is a complete, useful reply that states who we are, kept as a draft until the owner says send. Paid links, link swaps, bulk comments and doorway pages are out: [spam policies](https://developers.google.com/search/docs/essentials/spam-policies).

## Save the decision

Put this under `search.experiment`. `pages` and `dates` are for a title test only. For a new page, `basis` is the documented need. `metric` is the measure from the table: one of them where it lists several. The review comes after 28 whole days of the change, so it compares like with like.

```json
{ "action": "refresh", "url": "https://example.org/page/", "basis": "28 days, 127 impressions, 2 clicks, position 16.5",
  "quote": "exact words from the article", "metric": "clicks on the same queries",
  "start": "2027-01-01", "review": "2027-01-29", "pages": "Pages.csv", "dates": "Dates.csv" }
```

At the review, record keep, revise or revert with both numbers. If demand moved or an update overlapped, say the cause is unknown.
