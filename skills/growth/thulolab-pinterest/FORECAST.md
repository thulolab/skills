# What will trend, six months ahead

Searches for seasons repeat. The best forecast for next March is last March, moved to this year's dates.

## 1. Last year's rising lists

Pinterest Trends accepts a past end date. Collect the rising list for a date every two to three weeks across the same six months last year, for 6 to 10 broad words per country ([COLLECT.md](COLLECT.md), "Rising terms"). Then:

```bash
python3 -I "$SKILL_DIR/scripts/pinterest_read.py" rising trends.json --country US --want 'puzzle|printable|verse' --skip 'nail|outfit|cake'
```

Growth is a ratio: 1 means +100 percent, and 100 is the cap for "10,000 percent or more". Read two columns apart. Month growth says when a topic rises. Year growth says whether it is bigger than the year before.

## 2. The dates Pinterest publishes

The moments page gives a take-off and a peak date for each big season ("Moments" in [COLLECT.md](COLLECT.md)). The take-off is the last sensible day to have pins live.

## 3. Move the feasts

Work out this year's date for each movable day: Easter and all that hangs on it, Mother's Day by country, school terms. Shift last year's curve by the difference in days. An early Easter pulls Lent, Palm Sunday and Pentecost with it.

## 4. Cross-check with Google

Pinterest returns nothing for many head terms, religious ones among them. Google Trends has them, and the two sites move together: on 15 seasonal phrases over one year, the median weekly correlation was 0.86 and 12 peaked in the same week (measured December 2026). So use Google's four-year curve for a term Pinterest hides, and test the match again for a new subject:

```bash
python3 -I "$SKILL_DIR/scripts/pinterest_read.py" compare curves.json
```

- **Pinterest dates a week by its last day, Google by its first.** Uncorrected, every event looks one week late on Pinterest. The script shifts it. A one-day event is the test: both must fall in the week that holds it.
- **Same season, other words.** Google rises on questions, meanings and full phrases. Pinterest rises on crafts, wallpaper, printables and "ideas". Use Google for the page's words and Pinterest for the pin's.
- **Planning searches start months earlier on Pinterest.** Themes, crafts and decor rise long before the day itself.
- **Compare size with an anchor.** Put the same steady term in every Google set, and give demand as a multiple of it. Read a high number twice: a phrase can mean two things.

Search suggestions prove that people type a phrase. They say nothing about how many.

## 5. The calendar

One row per topic: peak date, take-off, post-by date, page, languages, pins to make. Post by the take-off. With no published take-off, use the first list in which the term rose last year, moved to this year's date. On Pinterest's own dates the take-off came 10 to 51 days before the peak of a holiday, and 105 before the peak of summer (US, read December 2026). The scheduler reaches about 30 days ahead, so note the day the batch can be entered.

Mark each row **measured** (repeated in several years), **last year only**, or **guess**.
