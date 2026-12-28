# Cadences

Each row names the phase file that holds the steps. Dates in the calendar live in `marketing/STATE.md` under Calendar.

## Automatic

| When | What |
|---|---|
| Daily | RespectASO re-reads every followed keyword in every tracked country and rival. Verify gaps weekly (Phase 5). The site rebuilds dated pages and notifies IndexNow where that pipeline exists. Buffer, Pinterest and Threads queues publish. |

## Weekly (agent)

| What | Phase |
|---|---|
| Refresh every basket, top-50 board, ratings per storefront, funnel pull, campaign-token downloads | 5 |
| RespectASO rival report and `search_keyword` reads for stores outside the tracker | 5 |
| Re-check top-30 rival ratings | 5 |
| Pinterest scheduling within the 30-day horizon, Threads Drafts check, Buffer queue (10 cap) | 8 |
| Outreach replies: the owner pastes them; the agent logs them | 7 |
| During peak season: top up the Threads queue as slots free up | 8 |

## Triggered

| Trigger | What |
|---|---|
| The day before a release goes live | Read every changed basket as the baseline; record confounds (Phase 5) |
| 14 days after a promotional text change | Read the RespectASO store-change measurement (Phase 5) |
| `went_live` plus `window_days` (21 by default) | Judge the hypothesis. No peeking earlier (Phase 5) |
| One week after a Product Page Optimization test starts | Read it; expect no significance at a few page views a day |
| 10 or more days after an outreach send | One follow-up, with the owner's yes, never after a reply, bounce or no (Phase 7) |
| Per version | Listing drafts, read-back, whatsNew per locale, App Clip default experience, review notes (Phase 4) |

## Monthly (first week)

The owner starts it with one message: "Run the <App> monthly playbook for <Month YYYY>." The agent works steps 1 to 5 without further prompting and stops at the single ask message. Steps 6 to 8 run after the owner answers.

1. Read in (10 minutes). Read `STATE.md`, the last `monthly/*.md`, the open items in `queue.md`, `ai-visibility.md` and the Calendar. Run `git status` in the app and site repos; when something is half done, stop and tell the owner. List what is due: calendar items, follow-ups past 10 days, retries.
2. Measure (agent only, about an hour). Record every number in `monthly/<yyyy-mm>.md` next to last month's:
   - AI visibility captures and report (Phase 6)
   - Search Console pass, Bing pull, technical SEO crawl, Clarity AI Visibility (Phase 6)
   - App Store ranks for tracked baskets and movers of five places or more; ratings per store (Phase 5)
   - Downloads by source and campaign token (Phase 5)
   - Social: top pins by saves and outbound clicks, Threads insights (Phase 8)
   - AI assistant visits (Phase 6)
   - Listings: are the directory entries live and is the screenshot ours?
   - Outreach: bounces from `resend emails list --json -q` (Phase 7)
3. Diagnose (agent only). Check retrieval first: whether the assistant's search returned any page of ours. For each prompt where the app was not named, choose one action. Most months produce 3 to 6 actions.

   | What the capture shows | Action |
   |---|---|
   | Not among the search results, and the results are App Store pages whose titles match the question | A site page answering the question (step 6); store wording only if rank data agrees (RULES.md rule 7) |
   | Not among the results, and they are list articles or directories | Outreach or a listing on those exact pages (step 7) |
   | Among the results but not named | Ratings, an honest comparison page, or the subtitle |
   | Named with another app's picture | Image work: alt text, the sitemap, our screenshots on the directory the assistant used |
   | A new site appears as a source | Add it to the prospect list |
   | No web search at all | Nothing to do; recheck next month |

   Also weigh Search Console queries with impressions and no fitting page, and RespectASO keyword movers.
4. Research prospects (Phase 7, sub-agent). Every route is verified on the live site by the main agent.
5. Draft and ask. Write everything into files first (outreach drafts, a site branch and PR, filled directory forms left unsubmitted). Send the owner one message of numbered items, each marked send, submit or merge, plus anything only the owner can do. Wait for the answer.
6. Site work after a yes. Work in a worktree off the site's default branch; build in the README's order; climb the verification ladder in `thulolab-seo`; open the PR. When two PRs touch `sitemap.xml`, stack them: rebase the second onto the first and regenerate the sitemap instead of hand-merging. The owner merges. After the authorized release, finish the ladder: deployed, submitted, and a dated re-ask.
7. Send and submit after a yes (Phase 7). Log each as the next Q number.
8. Report and hand off. Write `monthly/<yyyy-mm>.md` from `monthly/TEMPLATE.md`, update `STATE.md` when the phase or next action changed, stage explicit paths, and give the owner the commit command with one line each for what moved, what was sent and what waits on them.

## Seasonal

- Plan seasonal content from the calendar of each storefront's observances: events, a custom product page, promotional text, a printable page, social posts. Start planning about a month before the season; nominations for featuring go in three months ahead.
- Swap promotional text the day after a season ends.
- Hide a seasonal custom product page after its season.
- Submit the version carrying next season's keyword changes early enough to clear review before the season starts.
