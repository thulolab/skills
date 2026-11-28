---
name: thulolab-apple-ecosystem
description: "Apple ecosystem checklists for studio apps: targets, App Group, Siri and App Intents, widgets, Watch, CarPlay, sync, Keychain, purchases, crash reporting, analytics, on-device and cloud AI. Use when adding a target or extension, wiring cross-device sync or Keychain, adding purchases, crash reporting or analytics, or adding on-device or cloud AI."
---

# Apple ecosystem

Each area has two lists in its file: **every app must** and **when relevant**, with exact keys and entitlements. Cached facts are stamped as of 2026-11-28, Xcode 27 (27B52). A fact marked CHECK is read at use time (commands at the end).

## 1. Read what exists

Read `project.yml`, every `.entitlements` and each `Info.plist` before saying anything about the app. Prose checklists in an app's docs go stale: Olivet's said "no crash reporter" and "iOS 16" long after both were false.

Done when you can list every target with its bundle id, entitlements and SDKs, and every capability the app already uses.

## 2. Offer targets by requirement

Offer each row the app's requirements touch and **recommend as many as fit**. Put the recommendation first, with the reason in one plain sentence and a concrete case. Example: a daily-streak app gets App Intents, a widget, a control, a reminder extension and a Watch app, and skips CarPlay because it has no eligible category.

| The app has | Offer | Recommend when | File |
|---|---|---|---|
| A user action worth naming aloud | App Intents with App Shortcuts (Siri, Spotlight, Shortcuts, Action button) | Always, one to three actions | [INTENTS-WIDGETS.md](INTENTS-WIDGETS.md) |
| State that changes through the day | Home and Lock Screen widgets | Always | [INTENTS-WIDGETS.md](INTENTS-WIDGETS.md) |
| One action that ends in a tap | Control widget | The action is one tap | [INTENTS-WIDGETS.md](INTENTS-WIDGETS.md) |
| Sound or a streak that Focus should quiet | Focus filter | Either exists | [INTENTS-WIDGETS.md](INTENTS-WIDGETS.md) |
| An event with a start and an end | Live Activity | Such an event exists | [INTENTS-WIDGETS.md](INTENTS-WIDGETS.md) |
| Daily reminders | Notification content extension | Reminders exist | [TARGETS.md](TARGETS.md) |
| State worth a glance on the wrist | Watch app and watch widgets | Phone state is useful there | [WATCH.md](WATCH.md) |
| Shareable content | iMessage stickers or cards | Content travels well | [TARGETS.md](TARGETS.md) |
| A free first-use slice | App Clip | It needs no purchase | [TARGETS.md](TARGETS.md) |
| A large first download | Background Assets | The pack is large | [TARGETS.md](TARGETS.md) |
| Audio, or another Apple CarPlay category | CarPlay | Only when the category is eligible and Apple grants the entitlement | [CARPLAY.md](CARPLAY.md) |

Done when each row has a recorded answer: yes, no, or later with the reason.

## 3. Ask the decisions that cross areas

One question each, recommendation first.

- iPad: yes or no. Yes makes the 13-inch screenshot set mandatory and the App Clip match it.
- Sync: none, key-value for settings, or SwiftData with CloudKit. Recommend the smallest that meets the requirement ([SYNC.md](SYNC.md)).
- Selling: what, and through which paywall ([COMMERCE.md](COMMERCE.md)).
- AI: on device only, or Private Cloud Compute too ([AI.md](AI.md)).
- Watch: companion or standalone ([WATCH.md](WATCH.md)).
- Accounts or secrets: any token or credential means Keychain ([KEYCHAIN.md](KEYCHAIN.md)).
- Crash reports: same consent switch as analytics, or on by default ([TELEMETRY.md](TELEMETRY.md)).

## 4. Apply the every-app-must lists

| Area | Every app must | File |
|---|---|---|
| Targets | One App Group on the app and every extension (the clip stays out), repeated version keys, one shared-code layout, a Release key gate | [TARGETS.md](TARGETS.md) |
| Navigation | One destination door for widgets, intents, Spotlight and links | [INTENTS-WIDGETS.md](INTENTS-WIDGETS.md) |
| Secrets | Keychain with an explicit access group | [KEYCHAIN.md](KEYCHAIN.md) |
| Crash reports | Wired, with dSYM upload on both paths, before the first TestFlight | [TELEMETRY.md](TELEMETRY.md) |
| Analytics | Off until the person agrees, in every region; debug and simulator excluded | [TELEMETRY.md](TELEMETRY.md) |
| Privacy | A manifest that matches the store label | [TELEMETRY.md](TELEMETRY.md) |
| Sync | Whole or deleted, never a stub | [SYNC.md](SYNC.md) |
| Purchases | StoreKit 2 owns the entitlement; a free feature never becomes paid | [COMMERCE.md](COMMERCE.md) |
| AI | Availability check and a non-AI path | [AI.md](AI.md) |

Open the file for each area the app touches and work its list top to bottom. Each file ends with a Done line.

## 5. Verify

Done when all of these hold:

- Every `.entitlements` and Info file is generated from `project.yml`: after `xcodegen generate`, `git diff --exit-code` is clean.
- `xcodegen generate` succeeds and `xcodebuild -scheme <scheme> build` passes for every scheme.
- Each area's Done line is met, on a device where the line says device.
- Call the Skill tool with `thulolab-verify` for the test pass.

## Upstream and sibling skills

- Call the Skill tool with `app-intents-specialist` and `app-intents-whats-new-27` before writing intents, entities or shortcuts.
- Call the Skill tool with `swiftui-specialist` for widget, Watch and CarPlay-adjacent views, and `thulolab-swiftui` for house layout.
- Call the Skill tool with `thulolab-guardrails` when a check blocks a pattern, and `thulolab-state-machines` for the purchase, entitlement, consent and sync machines.
- Call the Skill tool with `thulolab-ship` for privacy labels, screenshots and release upload, and `thulolab-sound` for audio.
- Call the Skill tool with `argent-device-interact` for simulator and device checks.
- Call the Skill tool with `superwall-framework` for Superwall mechanics ([COMMERCE.md](COMMERCE.md)).

## Rules from Olivet that cross areas

- **Ship it or delete it.** Dead iCloud code with a "ready to enable" checklist rotted. A feature lands with its capability, entitlement and test, or stays out.
- **Budget what crosses a wire, with a test.** A 101 KB watch payload failed silently against the context limit until a budget test existed.
- **Wire observability before the first TestFlight.** Crash reporting arrived after 1.0 and 1.1 had shipped.
- **Gate every network sink.** Debug and simulator runs leaked into GA4 and Crashlytics for a day.
- **One source of truth per fact.** The privacy manifest and the store label drifted apart.

## Check at use time

- A named symbol or key: `SDK=$(xcrun --sdk iphoneos --show-sdk-path)`, then `grep -rhoE "<symbol>" "$SDK/System/Library/Frameworks/<Framework>.framework/Modules"`. Test-side frameworks (Testing, Evaluations, AppIntentsTesting, StoreKitTest) sit under `$(xcode-select -p)/Platforms/iPhoneOS.platform/Developer/Library/Frameworks`.
- An Apple page: the normal page is a script shell, so read its data file: `curl -s https://developer.apple.com/tutorials/data/documentation/<slug>.json`, for example `bundleresources/entitlements/<key>`.
- An entitlement key: add the capability in Xcode once and read the generated `.entitlements`.
- App Store Connect help pages are script shells too. Read them in a browser, and say so when you could not.
- Apple's own skills refresh with Xcode: `xcrun agent skills export --output-dir .agents/skills --replace-existing` (the setup skill runs it).
