# Changelog

Each release adds a section here and gets a `vX.Y.Z` tag. Newest first.

## Unreleased

- **Instruction files are checked**: `thulolab-instructions` fails on a skill link with no `SKILL.md`, a named path, package script or make target that does not exist, and an always-loaded file over 8,000 bytes. `install.sh` adds it to the hook and CI; `install.sh --instructions` installs it alone. `check-vendored.sh` names each installed `thulolab-*` copy that differs from the pack. The pack check now fails when a page calls a skill that neither the pack nor UPSTREAM.md has.
- **Enforced, not only written**: the plugin now asks the owner before a simulator is created, refuses to boot a second one, and refuses a build piped into `tail` or `head`. New scripts decide what pages used to describe: `check-listing.py` (store words), `verify-live.mjs` (a deployed site), `check-answers.mjs` (an AI answer run), `check-handback.sh` (a PR ready for the owner). Each has tests that plant the fault. `git add -A -- <paths>` with named paths is allowed again.
- **thulolab** (router): rows by situation with the page to open, the proof command for each kind of work, and what the hooks already hold. The pack check now verifies skill names, slashes and page names in it.
- **thulolab-swiftui**: FLOWS.md gains refusal schedules, page tokens, held asks, purchase against direct launch, sync merges and daily notifications; PERFORMANCE.md covers views drawn by another process inside a scroll view.
- **thulolab-seo** (new): website SEO and AI answers in one method. An AI answer audit on top of `openaeo` that tracks retrieval first, a keyword coverage pass, page writing rules, the checklist gate (26 sections, coverage map, shrinking baseline, dated manual tasks, release-day build), a rule catalogue, scheduling and deploys, IndexNow and Bing submission, live checks, and a table of what slipped through. A seven rung verification ladder runs from the staged file to the re-asked prompt. The checklist and an attestations template ship as assets.
- **thulolab-verify**: how much to run now depends on the change, and runs once it has settled. The first full green run counts as pass 1. Simulators: use an existing one, one booted on the whole machine, ask before creating; the physical iPhone has its own section. A stack is one worktree and one build folder. New WEB-PARITY.md for a website that plays the app's game.
- **thulolab-swiftui**: new FLOWS.md (refusals, pages between steps, onboarding) and MOTION.md (transitions, sheets, ticking numbers); glass edges and nesting; measured 120 Hz findings. Device traces and posture checks apply only to changes that affect them.
- **thulolab-apple-ecosystem**: widget, Live Activity, notification copy and offer rules learned in two apps.
- **thulolab-aso**: a data gate and a no-repeat rule before any listing field is written; store copy is written for the reader; Phase 6 points at `thulolab-seo` for the method.
- **thulolab-sound**: WEB.md for the app's sounds on its website.
- **thulolab-setup**: records an existing simulator instead of creating one per worktree.
- **thulolab-teardown**: two new steps. Depth (new DEPTH.md) builds a per-function index of strings, constants and callees, ranks unread own functions, drops compiler boilerplate, and runs read passes until a read coverage target set at intake; `functions.csv` gains a `depth` column and `count_functions.py` reports read coverage apart from placement. Profile (new PROFILE.md) writes a cited one page summary and a fixed-column `profile.tsv` that joins across teardowns. Worker 6 adds `remote-control.md` and `store-risk.md` with a risk checklist checked against the current App Review Guidelines. Workers keep a Progress section and are relaunched with only their units left. Web research adds listing status, every storefront's reviews, the rival's community, founder posts and fetch fallbacks. Intake records the build read when it differs from the one asked about, and the decision the teardown feeds. ERRATA.md holds contradictions between rows.
- **thulolab-transcribe** adds local word-by-word transcription with start and end timestamps for each recording.

- **All skills**: app-neutral wording. Facts learned in one app are stated as rules marked house default or observed, with placeholders where a name stood.
- **thulolab-sound**: physical events (match, fire, paper) come from CC0 recordings with A/B/C takes sent together, per-role gate overrides with the owner's yes, and a provenance file (new RECORDED.md). Targets come from the role table, never a rival recording's absolute LUFS. Generators carry zero comments.
- **thulolab-swiftui**: measure the safe-area inset at the container that survives a transition; animate fades, not live blur, on content that moves every frame.
- **thulolab-ship**: guideline 5.2.1 row: stand-in marks instead of real app icons.
- **thulolab-verify**: a hooks gate before step 1, and clean reinstalls on a physical iPhone for first-run flows.
- **thulolab-teardown**: a typed skill that maps everything one rival app decides for its user, from a decrypted IPA gated on `cryptid 0` and read statically with REA on Ghidra. Six workers fill 29 area files, each ending on a count over a denominator fixed before its first row. Three maps sit on top: a state machine per flow, a decision map and a function map checked by `count_functions.py`. Six evidence labels, with UNKNOWN as the last resort. Web research runs on its own inside a credit budget, and reviews are pinned to the screens they are about. The rival's code stays in `~/thulolab-research`, outside git. Research only; planning moves to `thulolab-gap-plan`.
- **thulolab-gap-plan**: a typed skill that takes a finished teardown and the app in the repo and writes the gap map with Close, Reframe or Skip per row, the grilled decisions and a P0 to P2 plan tied to the studio skills. It refuses a teardown with an area under 100 percent and no stated reason, and it ends at `/to-spec`.

## 0.1.0 (2026-11-28)

First release of the pack. Install with `npx skills add thulolab/skills#feat/skill-pack -y` until the repo has a `main`, then the plain `npx skills add thulolab/skills -y`. The `thulolab` Claude plugin ships alongside the skills and carries only hooks.

- **thulolab**: the router. One place to ask which thulolab skill or upstream flow (Matt Pocock's skills, pstack, Apple's Xcode skills, argent) fits the situation.
- **thulolab-setup**: the interview and an idempotent install into a new or existing repo: guard scripts and git hooks, upstream skills, CI workflow, plugin settings, argent folders, the XcodeGen template with its pre-build check, xcslot with its `.xcslot.json`, one named simulator per worktree, the marketing scaffold, and the repo docs.
- **thulolab-guardrails**: every blocked rule with its reason, its positive replacement and the split recipe for big files, plus `thulolab-check` and `thulolab-ratchet`, the ast-grep and ESLint rules, and a fixture suite that runs under dash.
- **thulolab-state-machines**: explicit exhaustive state machines for Swift and TypeScript, an audit mode for old repos, table tests, breadth-first proof over reachable states, and TLA+ for money and sync.
- **thulolab-swiftui**: house style on top of Apple's swiftui-specialist: native components first, brand by tint and type, Liquid Glass, size-driven layout and iPhone Duo, 120 Hz lists, haptics, accessibility, localization and the framework catalog.
- **thulolab-apple-ecosystem**: checklists per area for targets, App Groups, Siri and Intents, widgets, Watch, CarPlay, sync, Keychain, purchases, crash reporting, consent-first analytics, privacy manifest and on-device and cloud AI.
- **thulolab-verify**: what done means: one build-for-testing, tests on the worktree's own simulator, argent e2e per acceptance criterion, Duo postures, reviewed baselines, two green passes, with the xcslot and simulator rules.
- **thulolab-sound**: sound and haptics studied from rival apps, gated by measurement (loudness, peak, band energy, attack) and signed off by ear in a ledger.
- **thulolab-ship**: App Review traps, screenshot specs including Duo and iPad, Icon Composer icons, privacy labels and the release upload with dSYMs.
- **thulolab-aso**: the growth pipeline as explicit phases with cadences, owner rules, scripts and a `marketing/` scaffold copied into each app.
- **thulolab-ai-marks**: metadata cleaning for generated images, video, audio and PDFs, with the cleaner service pinned to v0.7.0 and a write hook the plugin runs on every edit.
