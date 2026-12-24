# Phase 8: Social, video and sticker channels

Reads: config.md (`Team voice`, `Studio contact`), `SOCIAL-LINKS.md` (create it from the link rule below), the channel ledger. Writes: the ledger and `campaigns.csv`. Publishing is outward: it needs the owner's yes, except scheduling that the owner has already approved by batch.

## Link rule

Social posts link to a page on the studio's own site with UTM parameters, never straight to the App Store. The page carries the App Store link with `pt` and `ct`. Record the page map in `SOCIAL-LINKS.md`.

- `utm_source`: the platform.
- `utm_medium`: social, community, video, email, bio, gif or sticker.
- `utm_campaign`: the season or `evergreen`.
- `utm_content`: a unique key, never reused. Lowercase and hyphens only.

## Ledger per channel

One CSV per channel from the scaffold (`pinterest/ledger.csv`, `threads/ledger.csv`, `giphy/ledger.csv`): the key is `utm_content`. Add a row before scheduling and update `status` after. A scheduled item missing from the ledger is lost work (25 scheduled posts were once not logged).

## Channels

**Pinterest.** What to pin and how it should look: call the Skill tool with `thulolab-pinterest`. Posting: web builder for pins; the MCP on Trial access returned only the seed term for suggested and related keywords, trending worked for US and CA only, and `create_pin` returned 403 (check the access tier at use time). Useful MCP tools: `get_trending_keywords`, `get_suggested_keywords`, `get_related_keywords`, `list_boards`, `create_board`, `search_pins`. The web scheduler's horizon is about 30 days and it silently resets an out-of-range date; there is no bulk upload in the UI; a challenge appeared after about 38 pins in 20 minutes, so schedule in short batches and stop at a challenge (the agent never solves one). Pick slots in the audience's morning and evening, not the agent's time zone. Pin images come from the generators in the site repo. Claim the domain with the verification meta tag (Phase 1).

**Threads.** Web composer only. 25 scheduled posts maximum, one topic tag per post, a link card blocks image upload, replies cannot be scheduled. After scheduling, open the Drafts list and verify the post is there: a failed click saves nothing. Top up the queue as slots free up. When the cap forces a choice, record which days were dropped in decisions.md.

**X and TikTok.** The owner posts or schedules. The agent drafts into `drafts/x-week-1/` and `drafts/videos-week-1/`. Bake music into videos at -24 LUFS beside the game's own sound effects. Do not repost a clip on TikTok within a week.

**YouTube Shorts, Instagram, TikTok through Buffer.** Free plan: 10 queued posts. Host videos on object storage (for example R2) at a stable URL. Posting slots come from Buffer's published studies in the audience's local time; adjust for the audience (one app moved Sunday from morning to 1 pm because mornings are church time). Match the slot to the video's mood.

**Reddit.** Draft only. Check the account's karma before drafting. Reddit refuses direct fetch: use firecrawl (the Alexandria library reads Reddit through its providers). A subreddit may demand karma, account age and app age (one needed 300 or more karma, 90 days and an app live 30 days) and some ban games. Replies follow four beats in `SOCIAL-REPLIES.md`: empathy, one line of personal experience, a modest mention with an honest limit, a soft close. One paragraph, no call to action, plain app name where links are barred. Copy through the clipboard helper so the link pastes clickable:

```bash
swiftc "$SKILL_DIR/scripts/clipboard_copy.swift" -o /tmp/clipboard_copy
/tmp/clipboard_copy "<plain text>" "<html text>"
```

**GIPHY and stickers.** Choose packs from Google volume for what people actually send, never from what the brand likes. Order: account, 5 to 10 public items, Brand channel application, hold the rest, because only Brand or Creator channels reach search and the Instagram, TikTok and WhatsApp pickers. Put the source URL with UTM on every item. Run each file through `thulolab-ai-marks` first, then write the link metadata (RULES.md rule 16), then record `cleaned_check` in the ledger. Reduce a white sticker border to about 2 px with a smooth cutout. Ship the same stickers free in the app's iMessage extension and the WhatsApp export. GIPHY ledger statuses: planned, made, cleaned, queued, published.

## Done when

- Every scheduled item has a ledger row with its unique `utm_content`.
- Every link points at the studio site page from the page map.
- The owner's yes covered every item that was scheduled.
