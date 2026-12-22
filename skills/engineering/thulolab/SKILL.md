---
name: thulolab
description: "Ask which thulolab or upstream skill fits the situation. A router over the studio pack."
disable-model-invocation: true
---

# thulolab

One skill to remember. Find the situation, then run what its row names. Before describing a skill to the user, read its `SKILL.md`: this page only points.

Upstream skills come in two kinds. Model-invoked ones (Matt's `tdd`, `code-review`, `diagnosing-bugs`, `grilling`, `pr`, `domain-modeling`, `codebase-design`, `research`, `prototype`, `writing-for-agents`, Apple's `swiftui-specialist` and the other Xcode skills, `argent-*`) are called with the Skill tool. User-invoked ones (Matt's `grill-with-docs`, `to-spec`, `to-tickets`, `implement`, `implement-spec`, `triage`, `retro`, `wayfinder`, `handoff`, and every pstack skill) are typed by the user, or read from `.agents/skills/<name>/SKILL.md` when another skill needs their method.

## Start a project

| Situation | Run |
|---|---|
| New app, empty folder | `/thulolab-setup`, then `/grill-with-docs` on the first feature |
| Existing repo joining the studio rules | `/thulolab-setup` and pick ratchet when it asks |

## Build a feature

The main flow is Matt's: `/grill-with-docs`, then `/to-spec` and `/to-tickets` for multi-session work, then `/implement` per ticket or `/implement-spec` for the lot. Inside it, the studio adds:

| While you | Reach for |
|---|---|
| write any Swift or TS | `thulolab-guardrails` (a failed check names its section) |
| add state, an async flow, or a second Bool | `thulolab-state-machines` |
| build a screen, component or layout, or pick a framework | `thulolab-swiftui` |
| add a target, sync, Keychain, purchases, telemetry or AI | `thulolab-apple-ecosystem` |
| add sound effects or music | `thulolab-sound` |
| transcribe local audio with word timestamps | `thulolab-transcribe` |
| add haptics | `thulolab-swiftui` (HAPTICS.md) |
| are about to say "done" | `thulolab-verify` |
| write the PR | Matt's `pr`, then `code-review` |

## Ship and grow

| Situation | Run |
|---|---|
| Release, screenshots, icon, review notes, a rejection | `thulolab-ship` |
| Keywords, listing, localization, monthly growth pass, channels | `thulolab-aso` |
| Website pages, SEO checks, ChatGPT and Claude visibility, indexing, a site deploy | `thulolab-seo` |
| Map everything a rival app decides for its user, from its decrypted IPA | `/thulolab-teardown` |
| Decide what to build against a finished teardown | `/thulolab-gap-plan` |
| Generated images, video, audio or PDFs going into a repo or store | `thulolab-ai-marks` |

## Fix and improve

| Situation | Run |
|---|---|
| Something is broken | Matt's `diagnosing-bugs` |
| Old repo still has comments, big files or implicit state | the guardrails ratchet sweep, then `thulolab-state-machines` in Audit mode |
| A session went sideways | `/retro` before clearing; turn mechanical misses into a check in `thulolab-guardrails` |
| Spare time for codebase health | `/improve-codebase-architecture` |

Merging is always the owner's step. Hand back `git pr merge <N>` for a PR or `git stack merge <top-branch> -y` for a stack, then `gwrm <branch>` and `git branch -d <branch>` to clean up. The commands are in `thulolab-verify` (HANDBACK.md).
