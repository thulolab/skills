# Profile

Step 9 of [SKILL.md](SKILL.md). Every reader of a teardown first wants the same page: what the rival is, how it makes money, how its core works, and where it is weak. The profile is that page, written from the finished area files so nobody has to read them all to get it. It holds facts only; deciding what to copy belongs to `/thulolab-gap-plan`.

Every line cites its area file and row. A line with no row behind it is cut.

## `profile.md`

These sections, in this order, each a short list:

1. **Identity**: name, developer, bundle id, platform and build read, listing status (live, removed, region limited) with the date checked, first release date, ratings count and average per storefront read.
2. **Size**: every ESTIMATE of installs and revenue, with source and date, and the founders' own claims marked as claims.
3. **Money**: every product with period, trial and live price; the free tier in one line (what works without paying, and what each gate shows); each paywall placement with its trigger; every offer made on dismiss, lapse, cancel or delete.
4. **Core loop**: what the user does to get the thing the rival is sold for, step by step, and every way out of it (escape, skip, override, emergency), with its limits.
5. **Remote control**: everything a server can change without a release, from `remote-control.md`.
6. **Machine room**: every vendor by job, the first-party hosts, where AI runs if any, what data leaves the device.
7. **Growth**: onboarding length and what it asks, notification and win-back cadence, streaks, referral and share paths, rating prompts.
8. **Weak spots**: the top review complaint themes with counts, bugs and dead paths found in code, and every `store-risk.md` row, each one plain fact.
9. **Open**: the open device checks and the unread count from step 6 that would change a line above.

## `profile.tsv`

One header line and one row, with exactly these columns, so profiles from every teardown join into one table by concatenation:

`rival	bundle_id	platform	build	listing_status	date_read	ratings	rating_avg	installs_estimate	revenue_estimate	products	trial	free_tier	paywall_placements	offers	core_loop	escapes	remote_controlled	vendors	tracking_vendors	ai	store_risks	top_complaint	top_praise	read_coverage	open_checks`

- Lists inside a cell are separated by `; `, products as `period price`.
- Counts are numbers, with the area file they came from named in the README.
- A cell with no finding holds `none found`, and a cell not yet settled holds `unknown`. A blank cell is a miss.

## Done

Every section of `profile.md` has at least one line or says `none found` with the files checked, every line cites a row, and `profile.tsv` has every column filled.
