# thulolab/skills

The studio's skill pack for native Apple apps, with shared guardrails for TypeScript repos.

## Install in a project

```sh
npx skills add thulolab/skills -y
```

Add `#<branch>` after `thulolab/skills` to install from a branch under review.

Then type `/thulolab-setup` in the project. It installs the upstream skills (Matt Pocock's, pstack, Apple's Xcode 27 skills, Argent), the git hooks, the Xcode build check, CI, and the Claude plugin. `skills-lock.json` pins every source; `npx skills update` refreshes them.

Claude plugin, once per machine:

```
/plugin marketplace add thulolab/skills
/plugin install thulolab@thulolab
```

The plugin carries hooks only. Its manifest sets `"skills": []`, so the skills never load twice: they come from `npx skills add`.

## Which growth skill should I use?

Start with the result you want. For a mixed request, follow the finding to the skill that owns the fix.

| I want to... | Start with |
|---|---|
| See what changed and what to fix first | [SEO scorecard](skills/growth/thulolab-seo/SCORECARD.md). Run `make scorecard` in the site directory |
| Understand a search drop, indexing or a wrong Google citation | [SEO](skills/growth/thulolab-seo/SKILL.md#route) |
| Measure Google AI clicks and impressions | [Scorecard](skills/growth/thulolab-seo/SCORECARD.md#read-the-numbers). These are included in Search |
| See whether assistants find, cite, name or recommend the app | [AEO](skills/growth/thulolab-seo/AEO.md), part of `thulolab-seo` |
| Pick the next topics or spot missing pages | [SEO coverage](skills/growth/thulolab-seo/COVERAGE.md) |
| Write, fact-check or improve one guide | [Article](skills/growth/thulolab-article/SKILL.md#which-skill-leads) |
| Fix a layout, interaction, shared check or missing scorecard command | [Website](skills/growth/thulolab-website/SKILL.md) |
| Improve an App Store listing or run the monthly growth review | [ASO](skills/growth/thulolab-aso/SKILL.md) |
| Plan pins or understand outbound clicks | [Pinterest](skills/growth/thulolab-pinterest/SKILL.md) |

## Skills

| Skill | Invoked by | For |
|---|---|---|
| thulolab | you | Router: which skill fits |
| thulolab-setup | you | Bring a new or existing repo onto the studio rules |
| thulolab-guardrails | model | Every blocked rule, its replacement, and the checks |
| thulolab-state-machines | model | Explicit, exhaustive state machines, proven by BFS and TLA+ |
| thulolab-verify | model | What "done" means: tests, argent e2e, Duo, profiling |
| thulolab-swiftui | model | SwiftUI house style and the framework catalog |
| thulolab-apple-ecosystem | model | Targets, sync, Keychain, purchases, telemetry, AI |
| thulolab-ship | model | Release, review, screenshots, icon |
| thulolab-sound | model | Sound and haptics, measured and signed off by ear |
| thulolab-transcribe | model | Transcribe local audio with start and end timestamps for each word |
| thulolab-aso | model | The growth pipeline, phase by phase |
| thulolab-article | model | Article copy, voice, context, internal links and independent review for one reader |
| thulolab-seo | model | Site scorecard, SEO, AI answer audits (AEO), publishing and live verification |
| thulolab-article-sources | model | Repository only. Prove the article checker's evidence and outside link rules over every case in scope |
| thulolab-verify-seo | model | Repository only. Drive every SEO journey from an installed copy, with sound work and planted faults |
| thulolab-verify-seo-formal | model | Repository only. Machine-checked proofs behind certified SEO outputs |
| thulolab-pinterest | model | Pinterest judged by outbound clicks: own pins, rivals, a six month forecast, image-first samples |
| thulolab-website | model | Rendered guide layout and interactions, shared site checks, hooks and deploy wiring |
| thulolab-teardown | you | Map everything one rival app decides for its user |
| thulolab-gap-plan | you | Turn a rival teardown into a gap map and build plan |
| thulolab-ai-marks | model | Metadata cleaning for generated media |

## Working on the pack

Read `AGENTS.md` and `PLAN.md`. Run `node scripts/check-skills.mjs` before every commit, and `node --test scripts/tests/skill-scripts.test.mjs` when a skill script changes.
