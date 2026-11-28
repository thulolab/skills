# Phase 7: Directories and outreach mail

Free routes only. Nothing goes out without the owner's yes listing the items (RULES.md rule 20). Research, drafts and measurement need no yes.

## Directories and editorial listings

1. Pick targets from the sources the AI assistant's search actually returned in Phase 6 (`ai-visibility.md` log), then from similar list articles and newsletters. Prefer newsletters and blogs. Skip anything paid, sponsored, noindex or run by a competitor.
2. Keep a list per app of free directories and what each needs, for example a minimum time the app must be public. Record each submission as the next Q number in `queue.md` and check the live page the next month.
3. Fill the form, check every field with JavaScript, confirm any honeypot field is empty, submit, and quote the success text in the log. Retry a failing form later instead of looping: servers errored twice on one directory, one needed 24 hours, one returned 503 and still saved.
4. Free upsells and paid placements are declined (RULES.md rule 4).

## Prospect research (sub-agent)

Start a research sub-agent with a fresh context window, never a fork of this conversation, and brief it with the domains from the monthly diagnosis and the season. Ask for up to 15 places. For each: the outlet and the exact page that shows it publishes this kind of item with its date; the submission route exactly as printed on the outlet's own site and the URL where it was seen; any fee (drop paid); fit (high, medium, low) with one sentence. Exclude everything already in `queue.md`. No guessed emails, no sponsored-post offers, no link sellers.

Treat the report as leads. The main agent checks every route on the live site before use: in one run 9 of about 60 claimed routes were wrong.

## Mail

1. Draft in `marketing/drafts/outreach-<yyyy-mm>.md`: one section per pitch with the verified route, where it was seen, the subject and the body. Pitches are short and personal and open with what the outlet already published. Pitch the free asset to editors, and include the App Store link in every pitch (`https://apps.apple.com/app/id<ID>`). Subjects name a real date instead of urgency words.
2. Addresses come only from the outlet's own live site, checked that day. Read Cloudflare-hidden addresses from `data-cfemail`. When no address can be verified, skip the outlet. At least four addresses printed on outlets' own pages bounced in one run, so log bounces.
3. Ask the owner once, as a numbered batch, each item marked send, submit or merge.
4. Send with the Resend CLI from the studio identity (one yes covers only the listed items):

   ```bash
   resend emails send --json -q --from "<Studio Name> <hi@studio.example>" --to <address> --subject "<subject>" --text-file <file> --reply-to hi@studio.example --idempotency-key <app>-<yyyymm>-<n> --dry-run
   ```

   Run with `--dry-run` first, then without. No BCC (copies landed in the sender's inbox). Confirm each shows Delivered with `resend emails list --json -q` and `resend emails get <id>`.
5. Log each send as the next Q number in `queue.md` with date, route and outcome.
6. Follow-ups: one per recipient, 10 or more days after the first email, never after a reply, a bounce or a no. Never write to the same person twice in a cycle. Check `queue.md` before every send.
7. The agent cannot read the owner's inbox. Ask the owner to paste replies, then log them.
8. Cold pitches deliver but few publish. Directories and pages the assistant already cites are cheaper; weigh effort that way.

## Done when

- Every send has a Q entry with a Delivered check.
- Follow-up dates are in the CADENCE.md calendar.
- Bounces and replies are logged.
