---
name: thulolab
description: "Ask which thulolab or upstream skill fits the situation. A router over the studio pack."
disable-model-invocation: true
---

# thulolab

Find the situation, then run what its row names. This page only points: read a skill's `SKILL.md` before describing it to the user.

A name with a slash is typed by the user. Without one, call it with the Skill tool. When another skill needs the method of a typed one, read `.agents/skills/<name>/SKILL.md`.

When two rows fit, take the one that produces the thing asked for, and let it call the others. When none fits, say so and do the work without a skill.

## Start or join

| Situation | Run |
|---|---|
| New app, empty folder | `/thulolab-setup`, then `/grill-with-docs` on the first feature |
| Existing repo joining the studio rules | `/thulolab-setup`, and pick ratchet when it asks |
| Old repo full of comments, big files or hidden state | the ratchet sweep in `thulolab-guardrails`, then `thulolab-state-machines` (AUDIT.md) |

## Decide what to build

| Situation | Run |
|---|---|
| An idea that is still loose | `/grill-with-docs` |
| Learn everything a rival app decides, from its decrypted IPA | `/thulolab-teardown` |
| Turn a finished teardown into a plan | `/thulolab-gap-plan` |
| Work for several sessions | `/to-spec`, then `/to-tickets` |
| Compare layouts or a state model before committing | Matt's `prototype` |

## Build

`/implement` takes one ticket and `/implement-spec` takes the lot. Inside either:

| While you | Reach for |
|---|---|
| write any Swift or TypeScript | `thulolab-guardrails` (a failed check names its section) |
| add an async flow, a multi-step flow, or a second Bool | `thulolab-state-machines` |
| build a screen, component or layout, or pick a framework | `thulolab-swiftui` |
| design onboarding, a permission ask, a rating ask, What's New or daily notifications | `thulolab-swiftui` (FLOWS.md) |
| add motion, sheets or ticking numbers | `thulolab-swiftui` (MOTION.md) |
| fix a stutter or slow scroll | `thulolab-swiftui` (PERFORMANCE.md) |
| add haptics | `thulolab-swiftui` (HAPTICS.md) |
| add a widget, Live Activity, Siri action or notification type | `thulolab-apple-ecosystem` (INTENTS-WIDGETS.md) |
| add purchases, offers or a paywall | `thulolab-apple-ecosystem` (COMMERCE.md) |
| add a target, Watch app, sync, Keychain, telemetry or AI | `thulolab-apple-ecosystem` |
| add sound effects or music, in the app or on its site | `thulolab-sound` |
| put the app's game on its website | `thulolab-verify` (WEB-PARITY.md) |
| transcribe audio with word timestamps | `thulolab-transcribe` |
| add generated images, video, audio or PDFs | `thulolab-ai-marks` |

## Prove it

Finished means a command exited 0 and you read its output. Pick the row for the work:

| Work | Proof |
|---|---|
| App code | `thulolab-verify`, sized by its first table |
| A PR to hand over | `thulolab-verify`: `scripts/check-handback.sh <N>` |
| Store name, subtitle, keywords | `thulolab-aso`: `scripts/check-listing.py` |
| A site change, before merge | the site's own `verify` command (`thulolab-seo`, GATE.md) |
| A site's copy of the kit | `thulolab-website`: `scripts/install.mjs --check website` |
| A site change, after deploy | `thulolab-seo`: `scripts/verify-live.mjs` |
| Article copy, voice, headings, context, internal links and independent review | `thulolab-article` |
| Changing an SEO command, the website kit or the article checker of this pack | `thulolab-verify-seo` in this repository only, with `thulolab-article-sources` for evidence and link rules |
| Changing a rule behind a certified SEO output | `thulolab-verify-seo-formal` in this repository only |
| A built page | `thulolab-seo`: `scripts/view-page.mjs` |
| An AI answer audit | `thulolab-seo`: `scripts/check-answers.mjs` |
| This pack | `node scripts/check-skills.mjs` and the suites in AGENTS.md |

The Claude plugin's hooks already refuse blanket staging, `--no-verify`, merges, a second booted simulator, a bare `xctrace record` and a build piped into `tail`, and ask the owner before a simulator is created. When one stops you, do what its message says. Codex and other harnesses do not run these hooks, so follow the same rules there by hand.

## Ship and grow

| Situation | Run |
|---|---|
| Release, screenshots, icon, review notes, a rejection | `thulolab-ship` |
| App Store keywords, listing, localization or the monthly growth pass | `thulolab-aso` |
| Website health, what changed, what to fix first, branded searches or linking domains | `thulolab-seo` (SCORECARD.md). Run `make scorecard` in the site |
| Clicks or impressions from AI Overviews and AI Mode | `thulolab-seo` (SCORECARD.md). Google AI is part of Search |
| Choose topics or find gaps in site coverage | `thulolab-seo` (FORECAST.md and COVERAGE.md) |
| Research, write, edit or review a single guide | `thulolab-article` |
| Search evidence, other site pages, SEO checks and indexing | `thulolab-seo` |
| Which pins earn clicks, what rivals pin, what will trend in six months, pin designs | `thulolab-pinterest` |
| Rendered layout and interactions, site kit, hooks and deploy wiring | `thulolab-website` |
| AEO, prompt audits, citations, mentions or recommendations in AI answers | `thulolab-seo` (AEO.md) |
| A wrong Google citation, indexing issue or search preview | `thulolab-seo` (SEARCH.md) |
| Words that serve both the store and the site | `thulolab-aso` owns the listing, `thulolab-article` the guide, `thulolab-seo` the other pages |

## Fix and improve

| Situation | Run |
|---|---|
| Something is broken or slow and the cause is unknown | Matt's `diagnosing-bugs` |
| The disk is full, or a session built, profiled or added worktrees | `thulolab-verify` (STORAGE.md): `scripts/storage-report.sh` |
| Review a branch or PR | Matt's `code-review`; for a stack, review the whole diff off the default branch |
| Write the PR | Matt's `pr` |
| A session went sideways, or the same correction came twice | `/retro` before clearing, then turn the miss into a check |
| Spare time for codebase health | `/improve-codebase-architecture` |

Merging is the owner's step. Hand back `git pr merge <N>`, or `git stack merge <top-branch> -y` for a stack, then the `gwrm` and `git branch -d` lines (`thulolab-verify`, HANDBACK.md).
