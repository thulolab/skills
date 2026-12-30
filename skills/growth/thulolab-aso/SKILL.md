---
name: thulolab-aso
description: "App Store optimization and monthly growth reviews for iOS apps. Use when researching App Store keywords, choosing listing copy or localizations, starting marketing for an app, running the monthly growth pass, or working social, video and sticker channels."
---

# Thulolab growth pipeline

Eight phases, each in its own file, run against the app's `marketing/` folder. The process has no hypothesis verdict yet: treat every claim that a step raises rank as unproven until the app's own `hypotheses/` say otherwise (RULES.md, "Status of each claim").

Set two variables once per session:
- `SKILL_DIR`: the folder holding this file.
- `COPILOT_DIR`: the folder of the `ios-aso-copilot` skill (for example `.agents/skills/ios-aso-copilot`). Call the Skill tool with `ios-aso-copilot` (if installed) for collect, export, due, ledger and judge; this skill adds only what that one lacks. When it is not installed, tell the owner and skip the steps that need its scripts.

Tools are MCP servers named `mcp__<server>__<tool>` (respectaso, chrome-devtools, firecrawl, clarity, gsc, zernio, producthunt, plus openseo and a Pinterest worker when installed). Confirm a server is connected with a tool search before its first call.

## Choose the surface

Start here for App Store search or a monthly growth review. For website keywords or traffic, use [SEO](../thulolab-seo/SKILL.md#route). For a recommendation in an assistant, start with [AEO](../thulolab-seo/AEO.md). Bring listing work back here with the prompt, storefront, cited listing and disputed wording. For pin performance use [Pinterest](../thulolab-pinterest/SKILL.md). A site-only request can skip marketing setup.

## Resume

1. Read `marketing/STATE.md`, `marketing/config.md`, the last five entries of `marketing/decisions.md` and `marketing/queue.md`. When `marketing/` does not exist, copy the scaffold (Phase 1 step 1) and start at Phase 1. Done when you can quote the App ID and Version lines of `config.md`.
2. A `TODO` in `App ID` or `Version` stops everything until the owner fills it; the owner supplies both. Done when both lines hold a value.
3. State the phase the app is in and the single next action, then follow the matching row below. Done when the next action is one sentence and names its file.

## Phases

| Phase | File | Use it for |
|---|---|---|
| 1. Accounts | [PHASE-1-ACCOUNTS.md](PHASE-1-ACCOUNTS.md) | New app: state store, auth, RespectASO, site plumbing, secrets |
| 2. Market | [PHASE-2-MARKET.md](PHASE-2-MARKET.md) | Rivals, demand, difficulty, which stores and languages |
| 3. Keywords | [PHASE-3-KEYWORDS.md](PHASE-3-KEYWORDS.md) | Baskets, baseline reads, word evidence, hypotheses |
| 4. Listing | [PHASE-4-LISTING.md](PHASE-4-LISTING.md) | Metadata files, asc plan and apply, screenshots, events, product pages |
| 5. Measure | [PHASE-5-MEASURE.md](PHASE-5-MEASURE.md) | Weekly record, judging hypotheses, ratings |
| 6. Visibility | [PHASE-6-VISIBILITY.md](PHASE-6-VISIBILITY.md) | Monthly site, search engine and AI assistant numbers; the method is `thulolab-seo` |
| 7. Outreach | [PHASE-7-OUTREACH.md](PHASE-7-OUTREACH.md) | Directories, editors, mail |
| 8. Channels | [PHASE-8-CHANNELS.md](PHASE-8-CHANNELS.md) | Pinterest, Threads, X, TikTok, Shorts, Reddit, GIPHY |

Routing by request:
- Keyword research: Phases 2 and 3.
- Listing or localization: Phases 3 and 4.
- Monthly growth pass: [CADENCE.md](CADENCE.md), which calls Phases 5 to 8.
- New app: Phase 1, then 2 to 4.
- Social, video or sticker work: Phase 8.

## Always in force

Read [RULES.md](RULES.md) before any outward action. The ones that bite first:
- Outward actions (send, post, submit, store write, merge) wait for the owner's yes in chat, as RULES.md rule 20 describes.
- Act on a data-backed recommendation and report it; ask only for outward actions.
- Brand in the store name is a per-app decision recorded in `config.md`.
- Every generated image and PDF goes through `thulolab-ai-marks` first.
- Every written text uses plain words, no em or en dashes.
- Every word in a name, subtitle or keyword field has a dated record behind it: where people search it, its popularity and difficulty, the app's current rank, and the top apps with their rating counts (Phase 4 step 1).
- Store copy is written for the person reading the page. Draft with the `copywriting` skill, edit with `copy-editing`, finish with `clean-user-facing-text` (each if installed). A search phrase appears in copy where the sentence still reads naturally.

Read [FAILURES.md](FAILURES.md) before the first store write of a new app.

## Scripts

Run with `python3 -I` (isolated) from the app repo root; usage is in the phase file that calls each one.

| Script | Phase |
|---|---|
| `scripts/gsc_monthly_pass.py` | 6 |
| `scripts/bing_monthly.py` | 6 |
| `scripts/ai_referrals.py` | 6 |
| `scripts/aivis_report.py`, `scripts/chatgpt_stream_extract.py` | 6 |
| `scripts/astro-most-searched.mjs`, `scripts/astro-localizations.mjs` | 2 |
| `scripts/clipboard_copy.swift` | 8 |

The state store template is in `assets/marketing-scaffold/`.
