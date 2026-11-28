# Rules

Owner rules from the first app's first 19 days, each with its reason. A rule marked per app is recorded in `marketing/config.md` and a dated entry in `decisions.md`; all others are defaults to confirm per app.

## Data and listings

1. Brand in the store name is a per-app decision. Decide it before the first listing, from data, and record it in config.md (`Brand in name`). One app ran brand-first, then dropped the brand two days later; the flip confounded both of its tests. Another studio app kept the brand in its name. Default to brand out of the subtitle and keyword field unless data shows people search it.
2. Demand comes before rank. Prove people type the phrase, then chase the rank. A number 5 rank for a phrase nobody types is worth nothing.
3. Act on a data-backed recommendation and report it; do not stop to ask. Store writes, merges, spending and deletion still need a direct yes (rule 20). Reason: the owner's data calls are quick and repeated questions slow them down.
4. Organic only by default. No ad spend and no paid placements (sponsored slots, priority review fees, paid directory tiers). The owner can open a budget by writing it in config.md (`Paid acquisition`) with a date. Keep every tracked country; do not trim them to save a slot.
5. Listing positioning is per app and recorded in config.md (`Positioning`); follow the recorded line when drafting.
6. Read the whole store, not one storefront. A keyword cut from US data alone removed a word that ranked number 5 in Mexico and number 6 in Brazil, because both read the en-US listing.
7. Store listing words change on rank data, never on taste (LISTING-RULES.md).
8. Plain words and honest claims in every text. Short sentences, no em or en dashes, nothing that reads as machine-written (words to avoid: delve, tapestry, journey, elevate, seamless, curate, foster, embark, resonate, transformative, dive into). Claim only what the app supports today (health, memory and medical claims need proof), a feature it has and a language it ships. Subjects name a real date instead of urgency words (spam score). Reason: a false claim in a store listing risks rejection.
9. Do not name analytics vendors in the app description; name them in the privacy policy only.
10. Rating prompt placement is per app: ask at the moment recorded in config.md (`Rating prompt`) and treat low ratings as a retention problem to fix in the app.
11. Keep the RespectASO auto-draft off and leave Apply unpressed on any draft. One draft went live as promotional text in 12 locales with wording that broke the app's rules (kids wording, a wrong category) and dropped ranking words. Change keywords per country from rank data after the version clears review. Check `list_sessions` before approving anything; background runs touched two locales during a live test.
12. One RespectASO app per keyword history: save and follow only this app's keywords under it. Strays (six unrelated terms once) pollute rank reads and cannot be deleted through the MCP; only `remove_rival_keywords` unfollows.
13. Website titles keep the ASO words tracked in RespectASO. Shorten elsewhere: drop the parenthetical or the brand suffix first.
14. Quote source text only from the verified sources recorded in config.md (`Quote sources`), with the build enforcing citations. A model read counts as the native read for shipped languages when decisions.md records that policy; flagged lines stay out of the build and the owner does the read at merge. A source passage with demand but no page gets a page made.
15. Marketing assets think like their user. Choose stickers, pins and posts from what people actually send and search, from data (rule 3).
16. Every image, sticker and PDF passes through `thulolab-ai-marks` first; write the link metadata (source URL) after cleaning, so LLMs and bots reading metadata find the link.

## Voice and identity

17. One public identity on every account and form: the studio email and contact name in config.md (`Studio contact`). Mail goes out from it through the Resend CLI, with no BCC, a dry run first and an idempotency key. Reason: unsigned Gmail mail failed DMARC, and BCC copies landed in the sender's inbox.
18. Tell the story in the studio's recorded team voice (config.md `Team voice`), matched to the website. Old posts stay as they were.
19. Every outreach email, form and follow-up carries the App Store link, even when pitching a free asset. Social posts link to a studio-site page with UTM instead (Phase 8). Reason: four emails once went out without the link.

## Process

20. Nothing goes outward without the owner's explicit yes in chat listing the items: emails, forms, posts, directory submissions, PR merges, store changes. Batch the asks into one message. A yes covers only the items listed. Research, drafts, measurements, branches and PRs need no yes. The owner types passwords, solves CAPTCHAs, creates accounts and accepts terms.
    - Use only an email address printed on the outlet's own live site that day.
    - Write to each person once per cycle, with at most one follow-up, 10 or more days later.
    - Change DNS on subdomains only; root MX records stay as set.
    - Site changes go through a branch and a PR in the site repo; the owner merges.
21. A stale `.git/index.lock`: the agent does not delete it. It lists the path and the empty `pgrep git` result and asks the owner.
22. Reddit: check karma before drafting. Reddit refuses direct fetch; use firecrawl.
23. Posting times come from Buffer's studies in the audience's local time, adjusted per app and recorded in config.md (`Posting windows`). Repost a TikTok clip no sooner than a week later.

## Status of each claim

The 19 days ran 2026-11-10 to 2026-11-28. No hypothesis had a verdict at that point.

| Claim | Status |
|---|---|
| Brand-out names rank better | Unproven. Two store tests were due 2026-12-03 and 2026-12-07; one head term got worse by day 10 |
| Native-language terms in small stores rank best | Observed on one rank board; unproven as a lever |
| es-MX and pt-BR listings add keyword space in the US store | The app ranked there on its own es-MX and pt-BR names; whether the keyword field itself is indexed is unproven |
| The assistant names the app only when its search returns the app's pages | 8 of 8 runs, small sample; unproven as cause |
| Ratings are the cap on rank | RespectASO simulations said so with 0 ratings; unproven |
| Cold pitches rarely publish | Observed over about 12 rounds, not totalled |
| PPO reads need traffic | At about 4 page views a day, no significance expected; derived, not measured |
| Free directory listings are cheaper than cold pitches | Observed; effect on installs unmeasured |
