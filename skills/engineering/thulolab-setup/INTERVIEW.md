# Interview

One question per message. Lead with your recommendation and the reason in one plain sentence, then a concrete case. Read each answer back and get a yes before writing. The answers land where each consumer reads them, so nothing is stored twice.

## 1. Name and bundle id

Recommend a PascalCase name and `com.thulolab.<lowercase name>`. Reason: the name becomes the target folders, and the bundle id becomes the App Group, the Keychain group and the store listing, and renaming any of them later breaks paired data. Case: Mehendi becomes `com.thulolab.mehendi`, its widget `com.thulolab.mehendi.widget`, its group `group.com.thulolab.mehendi`.

Lands in: `project.yml`, `marketing/config.md` (Bundle ID).

## 2. Targets

Call the Skill tool with `thulolab-apple-ecosystem` and walk section 2. Recommend every row the app's requirements touch, one row per message when the answer is not obvious. Reason: each target is cheap on day one and costs a refactor when the app already ships. Case: a daily streak app gets App Intents, a widget, a control, a reminder extension and a Watch app, and skips CarPlay because it has no eligible category.

Lands in: `project.yml` targets, written by `thulolab-apple-ecosystem`.

## 3. Sync

Choices: none, key-value for settings, or SwiftData with CloudKit. Recommend the smallest that meets the requirement. Reason: CloudKit schema is additive forever and every property must be optional or defaulted. Case: an app with four settings uses key-value; a journal edited on iPhone and iPad needs SwiftData with CloudKit. Sync rules are in `thulolab-apple-ecosystem`, SYNC.md.

Lands in: `project.yml` entitlements, written by `thulolab-apple-ecosystem`.

## 4. iPad

Recommend iPhone only for the first release, with adaptive layout from day one. Reason: iPad adds the 13-inch screenshot set and a review pass, and the layout rules make the later switch a settings change. Case: with `TARGETED_DEVICE_FAMILY: "1"` the first release needs one screenshot set; flipping it to `"1,2"` adds the iPad set and the iPad orientation keys.

Lands in: `project.yml` `TARGETED_DEVICE_FAMILY`.

## 5. Analytics consent wording

Recommend asking before any collection, in every region, with two buttons and a Settings switch. Reason: App Review guideline 5.1.1(ii) asks for consent even for anonymous data (details in `thulolab-apple-ecosystem`, TELEMETRY.md). Wording to offer: "Share anonymous usage data to help improve the app? You can change this in Settings." with "Share" and "Not now". The owner edits the words.

Crash reports are not part of this question. Recommend them on from first launch, disclosed as crash and diagnostic data, and not behind the analytics switch. Reason: a crash before the consent answer is the one you most need to see. The rules and the privacy label wording are in `thulolab-apple-ecosystem`, TELEMETRY.md.

Lands in: CONTEXT.md, `{{CONSENT}}`.

## 6. Brand word in the store name

Recommend deciding at the start of the listing, from keyword data, and never flipping after the listing ships. Reason: the pack's own notes record one app that dropped the brand two days after launch and confounded both of its tests, and brand-out ranking is unproven. Setup writes `TODO until Phase 3 data`. If the owner already knows, record in or out with today's date.

Lands in: `marketing/config.md` (Brand in name), CONTEXT.md `{{BRAND}}`.

## 7. Locales

Recommend English only for 1.0 unless the owner names others. Reason: each locale adds a store listing, a screenshot set and a String Catalog pass. Case: adding Nepali later is a catalog and listing task and touches no code when strings are catalog-based. Ask which store locales ship.

Lands in: `project.yml` `CFBundleLocalizations`, `marketing/config.md` (Shipped locales), CONTEXT.md `{{LOCALES}}`.

## 8. TypeScript

Ask only when TypeScript files exist or a web app is planned. Recommend `--ts`. Reason: without it the TypeScript bans are not checked at all. The ESLint dependencies and the root `eslint.config.mjs` come with the flag.

Lands in: the `install.sh` flags.

## 9. Existing repo: ratchet or strict

Ask only for an existing repo. Recommend the ratchet. Reason: it freezes today's counts and fails only new findings, so an app with old findings can still commit on day one. Case: a repo with 135 old findings across 92 files freezes them and commits the same afternoon. A file with 34 comments may keep 34, and its 35th fails. Strict fits a repo that is already clean. Then the sweep runs in stacked PRs by area until the baseline is empty and `ratchet` becomes `null`.

Lands in: the `install.sh` flags.
