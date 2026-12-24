# Collecting the data

Use a browser that is signed in to the Pinterest account, through the chrome-devtools MCP. Read only: open pages, save responses, call the page's own endpoints. The owner signs in; the agent never types a password. These are private endpoints seen working in December 2026, so when one fails, read the network list on its page and correct this file.

[`scripts/collect.js`](scripts/collect.js) holds the page functions. Paste one into `evaluate_script` as `async () => (<function>)(<argument as JSON>)`, with the tab on the site it reads.

## Your account

**Per pin.** Open `https://analytics.pinterest.com/overview/` with `aggregation=last60d`, `primary_metric=IMPRESSION` and `pin_metric` set in turn to `OUTBOUND_CLICK`, `PIN_CLICK`, `SAVE` and `IMPRESSION`. List the graphql requests and save each body with `get_network_request` and `responseFilePath`: an inline body is cut at 10,000 characters. The path must be inside the workspace and end in `.network-response`. Each metric gives its own top 50 pins, so take all four.

**Every pin.** Open the profile's `_created/` page and run `profilePins` until two scrolls add nothing. The text of each tile reads impressions, saves, pin clicks, title.

**Audience.** The same page with `selected_split` set to `AGE`, `GENDER`, `DEVICE` or `SOURCE`.

**Copies.** A pin marked `copies: yes` counts other people's re-saves of the image as well. Its number can pass the profile's own, and the rows add up to more than the account total. Quote the account total for the account and the row for the pin.

**After the click.** Site analytics by source and medium, by campaign, and the store click event. Tagged pins show as `pinterest / pin`.

## Searches

Open `https://www.pinterest.com/search/pins/?q=<search>&rs=typed`, wait about 3 seconds and run `searchPins`. It returns about 18 results from the page's own data. Save all searches in one file:

```json
{"<search>": {"pins": [{"id": "", "title": "", "link": "", "domain": "", "saves": 0, "created": "Wed, 18 Nov 2026 10:00:00 +0000"}]}}
```

A domain of "Uploaded by user" means the pin has no link.

## Rising terms

On `https://trends.pinterest.com` run `risingTerms` with a list of `[keyword, "YYYY-MM-DD", preset, country]`. Presets: 1 monthly, 2 yearly, 3 growing, 4 seasonal. Growing is the one for a forecast. Past end dates work. Merge the results into one file.

It waits 2.2 seconds between calls and stops at the first 429, which came after about 185 quick calls. Wait 45 seconds and go on from the call that failed. Keep a failed call in the file with its status, so the script can warn that the list has holes.

## Curves

`pinterestCurves` gives a year of weekly values. A term Pinterest hides is missing from the answer, with no error. `googleTrends` runs on `https://trends.google.com`: one term returns its curve and its rising searches, up to five terms return curves on a shared scale. Leave 4 to 5 seconds between calls. For `compare`, save:

```json
{"<term>": {"pinterest": [["2026-02-22", 100]], "google": [["2026-02-15", 100]]}}
```

## Moments

Open `https://trends.pinterest.com/moments/?country=<CC>` and save the response whose URL holds `get_available_moments_handler`. It has a take-off and a peak time in milliseconds for each season.

## Long runs

A sweep of 40 searches or 100 trend calls takes 4 to 10 minutes. Await the whole loop inside one script and write partial results as it goes: timers stop when a script ends. Finish by counting what was asked for against what came back.
