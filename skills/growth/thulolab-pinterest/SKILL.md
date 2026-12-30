---
name: thulolab-pinterest
description: "Pinterest for an app's website. Use when analyzing Pinterest outbound clicks, judging rival pins, forecasting Pinterest topics with Google Trends, or planning and designing pins."
---

# Pinterest, judged by outbound clicks

An **outbound click** is a person leaving Pinterest for the app's site. Every ranking below sorts by it. Impressions and saves explain a result; they never replace it.

Keep pin outbound clicks separate from [search traffic](../thulolab-seo/SCORECARD.md). If the destination fails to deliver what the pin promised, send the pin, target URL and missing answer to [Article](../thulolab-article/SKILL.md) for a guide or [SEO](../thulolab-seo/CONTENT.md) for another page. Send a broken interaction to [Website](../thulolab-website/SKILL.md).

Two ideas carry the method:

- **Open loop**: the picture stops the scroll, and the pin leaves something unfinished that the page completes: a question without its answer, a set shown as one of forty, a plan named and not printed. A pin that gives everything away earns saves.
- **Linkless demand**: heavily saved pins with no link behind them. Those people want something and have nowhere to go. Make the page, then the pin.

Read `marketing/config.md` and `marketing/channels/pinterest/` first when they exist. Steps 1 to 6 are read-only. Set `SKILL_DIR` to the folder of this file and keep raw files in a git-ignored folder.

## 1. Read your own pins

Collect the account's analytics and every live pin ([COLLECT.md](COLLECT.md), "Your account"). Then:

```bash
python3 -I "$SKILL_DIR/scripts/pinterest_read.py" extract raw/*.network-response -o pins.csv
```

Open the images and fill the `layout` column with what the eye sees: `painting + verse`, `game sheet`, `whole set`, `single sheet`, `phone screen`. Add rows for live pins the top-50 lists leave out, with their numbers from the profile.

```bash
python3 -I "$SKILL_DIR/scripts/pinterest_read.py" layouts pins.csv
```

Then read what happened after the click: sessions, engaged sessions and store clicks by source and by campaign, in the site's analytics.

Done when every live pin has a layout, the table is sorted by outbound clicks, and you can name the pin that carries each layout's number. Under about 100 outbound clicks in total, call a result a lead and say so.

## 2. Read the rivals

Choose 30 to 50 searches: the site's topics, each season in the next six months, each language the site has, and the game, printable and wallpaper forms of each. Collect the first results of each ([COLLECT.md](COLLECT.md), "Searches").

```bash
python3 -I "$SKILL_DIR/scripts/pinterest_read.py" searches search.json
```

It ranks by saves per month of age, so an old pin does not win by being old, and lists linkless demand on its own. Nobody can see another account's outbound clicks: write "saves" and never "clicks" about a rival.

Look at the top 60 images on one contact sheet. Write down what they share: shape, subject, word count, where the words sit, what is promised.

Done when each search has a median, and you hold a list of linkless demand with a page on the site, or the words "no page yet", beside each entry.

## 3. Forecast six months

Follow [FORECAST.md](FORECAST.md). It turns last year's rising lists into this year's calendar, moves every movable feast to its new date, and checks each one against Google.

Done when each topic has a source for its rise, a peak date this year, and a post-by date.

## 4. Check the site can take the traffic

- Read Search Console queries and pages for three months. A topic that shows on both Google and Pinterest goes first.
- Run the link check over every target page and every page Search Console lists. It exits 1 on anything that is not a 200:

```bash
python3 -I "$SKILL_DIR/scripts/pinterest_read.py" links urls.txt
```

- Open each target page and confirm it gives what the hook promises, high on the page.

Done when `links` exits 0, or each dead page is reported to the owner with what it was earning.

## 5. Write the plan

One dated file in `marketing/snapshots/`: what earned clicks, what did not, linkless demand, the calendar, a stop list and a start list, and what could not be measured. Give each number its count and date.

Done when a reader can take the next pin to make from the file without asking.

## 6. Build samples and stop

Make six to eight pins across the strongest topics by the rules in [PINS.md](PINS.md), each with its real page and link. Show them on one sheet and let the owner choose.

Done when the owner has picked. A batch before the pick is rework.

## 7. Publish and measure again

Posting is outward: it needs the owner's yes. The scheduler's limits, the ledger and the link rule are in `thulolab-aso` (PHASE-8-CHANNELS.md). Run every image through `thulolab-ai-marks` first. Give each new design its own `layout` name in the ledger, and run step 1 again 30 days after the batch.
