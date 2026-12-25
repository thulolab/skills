# thulolab skill pack: plan

Agreed in the grilling session on 2026-11-28. Research reports behind each section live in `.scratch/research/` (local, ignored).

## Shape

This repo becomes `thulolab/skills`, public on GitHub (private until 2026-11-28), laid out like `mattpocock/skills`:

- `skills/<bucket>/<name>/SKILL.md`, buckets `engineering`, `apple`, `growth`, `in-progress`.
- Each skill keeps its reference in sibling UPPERCASE `.md` files, scripts in `scripts/`, templates in `assets/`.
- `AGENTS.md` (a plain file, no `CLAUDE.md`) holds only the repo's own rules: promotion checklist, naming, how to add a skill.
- `scripts/check-skills.mjs` in CI: strict frontmatter, name equals folder, description length, every link resolves, no em or en dashes, every file under 20,000 bytes, router covers every promoted skill, zero comments in the pack's own scripts.
- A `CHANGELOG.md` section and a `vX.Y.Z` tag for each release. No changesets.
- Projects install with `npx skills add thulolab/skills`, pinned in `skills-lock.json`.
- Every skill name starts with `thulolab-` so nothing collides with harness or upstream names.

## Upstream, as live dependencies

Never copied, never edited. Our skills hold only deltas and call upstream skills by name.

| Source | Skills | Install | Refresh |
|---|---|---|---|
| mattpocock/skills | grill-with-docs, grilling, to-spec, to-tickets, implement, implement-spec, tdd, code-review, diagnosing-bugs, domain-modeling, codebase-design, improve-codebase-architecture, retro, pr, triage, handoff, prototype, wayfinder, writing-for-agents | the `mattpocock-skills` plugin, else `upstream-skills.sh` copies them in | `npx skills update` for copies, then re-run the script |
| cursor/plugins (pstack) | no-comments, unslop, create-formal-verification-skill, maintain-formal-verification-skill, statechart, principle-model-the-domain, principle-type-system-discipline, principle-test-behavior-not-implementation, principle-fix-root-causes, principle-prove-it-works, principle-subtract-before-you-add | the `pstack` plugin, else the same script | same |
| Xcode 27 | swiftui-specialist, swiftui-whats-new-27, app-intents-specialist, app-intents-whats-new-27, modernize-tests, xctrace, device-interaction, accessibility-*, translation* | `xcrun agent skills export --output-dir .agents/skills --replace-existing` from the plugin path, stamped with the Xcode build | `thulolab-setup` re-runs it when `xcodebuild -version` changes |
| Argent | argent-* | `argent init -y` (global) | argent's own update |

Dropped on purpose: pstack poteto-mode, setup-pstack, never-block-on-the-human (it fights grilling), outcome-oriented-execution; the `mariusfanu/xcode-skills` mirror.

## Skills we write

| Skill | Invocation | Job |
|---|---|---|
| thulolab | user | Router: which skill or upstream flow for each situation. One thing to remember. |
| thulolab-setup | user | New or existing repo: interview (recommendation first), then install upstream skills, guards, plugin settings, CI, XcodeGen template, argent, marketing scaffold. Idempotent. Recommends every target that fits the app. |
| thulolab-guardrails | model | Single source of truth for every blocked rule: why, the positive replacement, how to split a file. Every check's error message names its section here. |
| thulolab-state-machines | model | Find implicit machines, model them explicit and exhaustive, prove them with BFS, TLA+ for money and sync. Has an audit mode for old repos. |
| thulolab-swiftui | model | House style over Apple's swiftui-specialist: native components first, brand by tint, type and icon only, Liquid Glass, size-driven layout and iPhone Duo, 120 Hz, recycling lists, haptics, accessibility, localization. |
| thulolab-apple-ecosystem | model | Every-app-must and when-relevant checklists per area: targets, App Groups, Siri, Intents, Shortcuts, widgets, controls, Watch, CarPlay, Live Activities, Clip, iMessage, SwiftData with CloudKit, Keychain, StoreKit and Superwall, Crashlytics and dSYMs, consent-first analytics, privacy manifest, Foundation Models, Private Cloud Compute, Core AI. |
| thulolab-verify | model | What "done" means: build-for-testing once, test-without-building, Swift Testing, argent e2e per acceptance criterion on one existing simulator, Duo posture matrix, reviewed baselines, two green passes, profile on device. |
| thulolab-sound | model | Sound and haptics: measured gate (LUFS, peak, 2.5 to 5 kHz band, attack, spectrogram), market study of rival apps from your own recordings, then a human listening sign-off in a ledger. |
| thulolab-ship | model | App Review traps, screenshot specs including Duo and iPad, Icon Composer `.icon`, privacy labels, release upload with dSYMs, store copy rules. |
| thulolab-aso | model | The olivet growth pipeline as explicit steps, phase by phase, with cadences and the owner rules, run against each app's own `marketing/` state. |
| thulolab-seo | model | Website SEO and AI answers: audit, keyword coverage, writing, checklist gate, publishing, index submission, live checks. |
| thulolab-ai-marks | model | Strip C2PA and generator metadata from every generated asset. Metadata only. |

## Decisions

- **Baseline**: iOS 27, Swift 6, Xcode 27, XcodeGen `project.yml`. The floor lives in per-repo config so olivet (iOS 17) can run the same checks.
- **Zero comments**: no `//`, `///`, `/* */`, `// MARK:` in authored Swift, TS, Python or shell. The only exempt lines are a line-1 shebang and line 1 `// swift-tools-version` in `Package.swift`. Checked with ast-grep, so `//` inside a string never trips it.
- **File budget**: staged authored files may not pass 5,000 tokens (bytes/4, so 20,000 bytes). Lockfiles, codegen and assets are exempt by path list. The error message carries the split recipe (`Type+Concern.swift` for Swift).
- **State machines**: `enum State` with data in its cases, `enum Event`, pure `reduce(State, Event) -> (State, [Effect])`, an `@Observable @MainActor` owner that runs effects and feeds results back as events. No `default:`. Every machine gets a table test and a BFS over reachable states with invariants. Purchase, entitlement and sync also get a TLA+ model. TS uses a `kind` union with `ts-pattern` `.exhaustive()`.
- **Banned and blocked** (ast-grep for Swift, ESLint for TS): `DispatchQueue.main.asyncAfter`, `Task.sleep` for UI timing, `Timer` for UI sequencing, `onAppear { Task }`, `onChange` syncing one state into another, Bool `@State` phase flags, `ObservableObject`, `@Published`, `NavigationView`, `AnyView`, `try!`, force unwrap, `print`, `UIScreen.main`, mutable singletons, `@unchecked Sendable`, `nonisolated(unsafe)`, soft-deprecated SwiftUI, `#available` below the floor; `useEffect`, `setTimeout`, `setInterval`, `any`, `as`, non-null `!`, `console`, barrel files.
- **No escape hatch**: no allowlist and no inline suppression. A heuristic rule becomes blocking only once it shows zero false positives on olivet and puzy. Until then it lives in the reviewer standards that `code-review` enforces.
- **Enforcement layers**: `.githooks` via `core.hooksPath` (every agent), an XcodeGen pre-build script phase that fails the build, a GitHub Actions job, and a `thulolab` Claude plugin carrying the PreToolUse and PostToolUse hooks for fast feedback and the git guards.
- **Old repos**: ratchet first (counts may only fall, new files must be clean), then a sweep in stacked PRs by area.
- **Sync**: SwiftData with CloudKit only when the app needs it, chosen in setup. The rules (optional or defaulted properties, no unique constraints, additive schema) live in the ecosystem skill.
- **Targets**: setup recommends as many as fit the app (Siri, Intents, Shortcuts, widgets, controls, Watch, Live Activities, Clip, iMessage, CarPlay where a category applies) and asks.
- **Analytics**: off until the user agrees, in every region. Crash reports (Crashlytics) are on from first launch, disclosed as crash and diagnostic data in the privacy label and manifest, and not behind the analytics switch. Debug and simulator traffic never counts.
- **Argent**: e2e YAML committed always; baselines committed after you review them, through LFS.
- **Builds**: xcslot slots, one existing simulator booted machine-wide, UDID passed on every call.
- **AI marks**: metadata cleaning only, with olivet's broken hook rewritten on the real payload keys. The Pinterest label guard is not carried over.
- **Competitor sound study**: from recordings made on your own device and public store pages. No IPA decryption.

## Not from olivet

Olivet never had CloudKit, SwiftData, Keychain, Live Activities, CarPlay, or tested Watch sync. Those sections come from Apple's docs, with any unverified fact written as "look it up at use time" rather than stated.

## Build order

1. `thulolab-guardrails` and its checks, proven on fixtures and on olivet and puzy read-only.
2. `thulolab-setup` with `install.sh`, run twice in a scratch repo to prove it is idempotent, every hook fired for real.
3. `thulolab-state-machines`, `thulolab-swiftui`, `thulolab-verify`.
4. `thulolab-apple-ecosystem`, `thulolab-ship`, `thulolab-sound`.
5. `thulolab-aso`, `thulolab-ai-marks`.
6. `thulolab` router, `check-skills.mjs`, CI, first tag.
