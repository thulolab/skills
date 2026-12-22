# Phase 4: Write and ship the listing

Mechanics are generic; the words come from Phase 3. Every store write needs the owner's yes in chat first (RULES.md rule 20).

## Files

- `store/metadata/app-info/<locale>.json`: name, subtitle, privacy URL.
- `store/metadata/version/<version>/<locale>.json`: description, keywords, promotional text, URLs, whatsNew.
- `marketing/drafts/<version>/`: drafts first. Promote to `store/metadata` after the owner approves.
- `store/held/`: written locales that are not applied. A file in the applied directory is applied by any plan, so a locale for a language the app does not ship waits here.

## Steps

1. Data gate, before any field is written. For each locale, list every word in name, subtitle and keyword field with the search it completes, its demand source and date (autocomplete or Apple's top searches), popularity and difficulty, the app's rank at depth 200, and the top apps with rating counts. Rank candidates by popularity among phrases true to the app; difficulty informs the choice and does not veto it (house default). Write the table to `marketing/snapshots/<date>-words.csv` with the columns `locale,word,source,date` first (source `brand` or `filler` for a word that is not there for search) and the reason per word in the draft. Name what a change gives up, such as a top 50 rank on a phrase with no published popularity.
2. No repeats, per locale. A word appears once across name, subtitle and keyword field, with accents and case folded and singular and plural counted as one word. Fill the name and subtitle toward 30 characters and the keyword field to at least 95 of its 100 bytes with tested words, or say in the draft which tested words were left out and why. Run the check, and wire the same command into the app repo's verify target and pre-commit hook:

   ```bash
   python3 .agents/skills/thulolab-aso/scripts/check-listing.py store/metadata --evidence marketing/snapshots/<date>-words.csv
   ```

   It fails on a field over its limit, a repeat, a wasted space, a keyword field under 95 bytes, a locale missing a file, and a word with no source or one older than 60 days. A deliberate exception goes in a JSON file passed with `--exceptions`: `{"fr-FR": {"underfilled": "<reason>"}}`.

   Then run each draft through respectaso `simulate_metadata` (read only) and clear every warning or record why it stays.
3. Validate character counts (30, 30, 100): `asc --profile <release> metadata validate --dir store/metadata`.
4. Plan, read only: `asc --profile <release> metadata plan --app <ID> --version <v> --platform IOS --dir store/metadata`. The plan shows only the intended updates (for example "five keywords updates, 0 adds, 0 deletes"). Stop on anything else.
5. Ask the owner (queue.md entry), then run in order:
   `asc --profile <release> metadata approve --review-dir .asc/metadata/review --all`
   `asc --profile <release> metadata apply --app <ID> --version <v> --platform IOS --dir store/metadata --review-dir .asc/metadata/review --confirm`
   Run `asc ... --help` first when a flag is rejected; the CLI changes between releases.
6. Read back from App Store Connect and compare with `store/metadata`. A version in review can take keyword changes before approval; after any keyword decision, diff the version in review against `store/metadata`.
7. Promotional text is not indexed and needs no review, so it can change any day: seasonal swaps, and the day after a season ends (gift text has no use after Christmas).
8. Locale rules:
   - A language ships to the store only when the app ships it, and the listing points at an app that does.
   - Each English storefront (US, CA, AU, GB) gets its own keyword field.
   - A name taken by another developer in a locale needs a variant (seen in fr-CA and nl-NL).
   - Native read per locale: record the reviewer policy in decisions.md. One studio decided a model read counts as the native read for its shipped languages, with flagged lines kept out and the owner doing the read at merge.
   - RespectASO "Get found" auto-drafts are never applied wholesale (rule 11).
9. Descriptions: the first line carries the differentiator the data supports. Apple does not search the description, but Google and AI assistants read it, and people decide from it. Name each real feature, who it is for and how it works. Name analytics vendors in the privacy policy only (RULES.md rule 9).
10. Screenshots (drafts/screenshots-brief-<yyyy-mm>.md, `store/screenshots`):
   - App Review approves a device set only when more than half the screenshots show the app in use (exactly half fails). Ten alternating text and app frames fail; nine with four text and five app frames pass.
   - Only the first three show in search results, so they must sell alone.
   - Device frames inside preview videos were rejected under guideline 2.3.4.
   - Watch and Messages screenshots must have no alpha channel.
   - Localise per language. Never resize a screenshot; check `sips -g pixelWidth -g pixelHeight` before and after any tool touches it. Run them through `thulolab-ai-marks` first.
   - Call the Skill tool with `thulolab-ship` for the full screenshot spec table.
11. Creative assets and product-page variants:
   - Product-page header and search-result videos: 15 seconds, silent, H.264, iOS 27 and later only. Upload to the Asset Library, place them, and they go to review with the version. Six parallel Asset Library uploads hit a 15 minute rate limit, so upload one or two at a time.
   - Custom product pages with organic URLs ending `?ppid=<id>`. Hide a seasonal page after its season.
   - Product Page Optimization: read after one week. At about 4 product page views a day no significant result is expected; stop at the planned date.
12. In-App Events: 31 days maximum, promote up to 14 days before, 10 published and 15 approved at once, own name, short and long description per locale, card and details art, an explicit territory list (175 territories needs the raw API for multi-country dates), deep links through the app's custom scheme so they work before the link-file cache refreshes. An event joins a submission as item type `appEvents`. Plan the calendar from the seasons each storefront observes (events/*.json, events/created-ids.json).
13. Featuring nominations (`asc nominations ...`) go in up to three months ahead. Attached events must be approved first; Apple refused unapproved ones.
14. Per version: listing drafts, read-back, whatsNew in every locale, an App Clip default experience for the new version, review notes within the limit in `thulolab-ship` (REVIEW.md, Review notes; attachments do not carry to a new version).

## Done when

- The read-back from App Store Connect equals `store/metadata` for every changed field.
- decisions.md has an entry for the release, and a hypothesis file exists for each store change (Phase 3).
- The next-day baseline read is scheduled in CADENCE.md terms.
