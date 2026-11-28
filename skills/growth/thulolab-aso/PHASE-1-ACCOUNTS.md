# Phase 1: Accounts, identity and plumbing

Once per app, about a day. Done when every item in "Done when" at the end is true.

## Steps

1. Create the state store. Copy the scaffold into the app's main checkout; worktrees share it:

   ```bash
   cp -Rn "$SKILL_DIR/assets/marketing-scaffold/." marketing/
   ```

   Writes: `marketing/` (STATE.md, config.md, decisions.md, queue.md, LISTING-RULES.md, hypotheses/, keywords/, metrics/, monthly/, snapshots/, pinterest/, threads/, giphy/).
   Decisions are append-only; a reversal is a new entry naming what it supersedes. CSVs are never rewritten; a correction is a new row.
2. Fill config.md. Every `TODO` is either filled or recorded as a decision to leave it. Reads: App Store Connect (`asc apps list`), the Xcode project. Writes: `marketing/config.md`.
   - Decide `Brand in name` now, before the first listing, and write the data behind it in decisions.md. Studios flip-flopped on this once and it confounded two tests (see FAILURES.md).
3. Authenticate asc with two profiles. The team key handles releases and metadata. A separate Admin key handles analytics reports. Profile names are case sensitive: check `asc auth status` for the exact spelling and write it into config.md. Writes: `config.md` (`ASC release profile`, `ASC analytics profile`).
4. Apple Ads, read only, for popularity data. An individual developer cannot enrol in Apple Business; ui.ads.apple.com with the developer's own Apple ID worked. Create an API key, register it with `asc ads auth login`, then set the API user to read only. Spend stays zero unless config.md `Paid acquisition` says otherwise.
5. RespectASO (desktop app with an MCP). Verify with respectaso `ping`, `get_pro_status`, `list_tracked_apps`. Set the popularity source to Apple with `set_popularity_source` (needs Apple Ads connected; read it back with `get_popularity_source`). Add the app and keep one RespectASO app per keyword history: never save or follow another app's keywords under this one. If a tool returns a licence error, call `get_pro_status` and have the owner activate Pro in the app under Settings, License. Writes: `config.md` (`RespectASO app id`, `Tracked countries`).
   - Turn the store auto-draft off (`set_store_autopilot`). Use `apply_store_update` or `run_autopilot` only with the owner's yes (RULES.md rule 11).
6. Website as a marketing surface. The site is generated from scripts; edit the generators, never built HTML. Required plumbing, each checked in place:
   - Search Console domain property (`sc-domain:`), Bing Webmaster (import from Search Console, submit the sitemap), IndexNow key file.
   - GA4 and GTM with consent mode denied in every region until the visitor accepts (same rule as `thulolab-apple-ecosystem` TELEMETRY.md, item 4); a cookieless analytics tool; Microsoft Clarity on the web project behind that consent.
   - Cloudflare: Crawler Hints on, every AI crawler set to Allow, Bot Fight Mode off, robots.txt open.
   - MobileApplication JSON-LD, apple-app-site-association served, the Pinterest domain verification meta tag, a Smart App Banner.
   - Every App Store link on the site carries `pt` (provider token) and `ct` (campaign token, 30 character cap; keep generated tokens at 27 or fewer). Append a channel suffix by referrer so downloads split by channel: for example `_pi` for Pinterest, `_go` for Google, `_bi` for Bing, `_ph` for Product Hunt.
   Writes: `marketing/campaigns.csv` (one row per generated link).
7. Accounts and secrets. One public identity on every account and form: the studio email and contact name from config.md `Studio contact`. Outbound mail goes through the Resend CLI with DKIM set up; leave the root MX records alone and leave Resend receiving off. Secrets live in the macOS Keychain and are read inside the process, never printed (`security find-generic-password -s <service> -w`). Social accounts (Pinterest, Threads, X, TikTok, YouTube, Instagram, GIPHY) use the studio handle.
8. Media hygiene. Every generated image, video and PDF passes through the Skill tool with `thulolab-ai-marks` before it is used anywhere in this pipeline.
9. Connect the tools this pipeline calls. Names below are MCP tool prefixes; confirm each server is connected with a tool search before the first call, because openseo, Pinterest and Buffer are plugin or own-worker servers that may be absent:
   - respectaso, chrome-devtools, firecrawl, clarity, gsc, zernio (lookups only), producthunt
   - openseo (plugin), a Pinterest MCP (own worker), Buffer (MCP and CLI), GIPHY (API key in the Keychain), YouTube (through Buffer)
   - CLIs: `asc`, `resend`, `gh`, `exiftool`, `ffmpeg`, `security`, `python3 -I`

## Done when

- `marketing/config.md` has no `TODO` left except lines recorded in decisions.md as deliberately open.
- respectaso `ping` answers, `list_tracked_apps` shows the app, `get_popularity_source` reads Apple.
- `asc` reads the app with both profiles.
- A test App Store link from the site opens with its `pt` and `ct` visible.
