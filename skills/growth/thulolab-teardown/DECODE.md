# Decoding a rival IPA

## Unpack and read, never run

The IPA is untrusted data. Unpack it into its own new, empty folder, keep your scripts in another folder, pass paths as arguments, and run Python with `-I`. Nothing from the IPA is executed, installed or opened in a simulator.

```sh
mkdir -p /tmp/<rival>-research/ipa /tmp/<rival>-research/findings
unzip -q <path>.ipa -d /tmp/<rival>-research/ipa
APP=$(find /tmp/<rival>-research/ipa/Payload -maxdepth 1 -name '*.app')
```

| Want | Read |
|---|---|
| Targets and extensions | `ls "$APP/PlugIns" "$APP/Extensions" "$APP/Frameworks"`; each `.appex/Info.plist` `NSExtensionPointIdentifier` |
| Keys, URL schemes, permissions | `plutil -p "$APP/Info.plist"` (usage strings, `LSApplicationQueriesSchemes`, background modes) |
| Entitlements | `codesign -d --entitlements :- "$APP"` and each appex (Family Controls, App Group, network extension, push) |
| Linked frameworks | `otool -L` on the main binary and each appex binary |
| Imported API | `nm -u` filtered by the framework you care about (`ManagedSettings`, `NetworkExtension`, `StoreKit`) |
| Type and flow names | `strings -n 6` on each binary, grepped by topic; Swift type names show the module structure |
| Copy and funnel order | `*.lproj/*.strings`, `*.xcstrings`, `*.json` in resource bundles |
| Bundled data | every `*.json`, `*.plist`, `*.storekit` outside the binary; count records and quote one sample |
| Art | `xcrun assetutil --info Assets.car` for names and sizes; describe, never copy |

A framework that is absent from `otool -L` and `nm -u` in every binary is a CONFIRMED absence (this is how "no NetworkExtension, so no DNS or VPN blocking" was proven for Opal).

## Evidence labels

Every claim in every report carries one label and its evidence path:

- **CONFIRMED**: seen directly (an import, a string, a data file, a live listing, the owner's device use, a platform doc).
- **INFERRED**: put together from confirmed parts (an import plus a UI string suggests how they connect).
- **UNKNOWN**: looked for and not found, with where you looked.

A `.storekit` file is a test configuration, not the live price list. Live prices come from the App Store listing only.

## Subagent briefs

Start every subagent with a fresh context window, give it the IPA path, the findings path, the evidence rules above, and the line: research only, quote nothing longer than a short phrase. Each writes one Markdown report to `findings/NN-<topic>.md` and returns a ten-line summary. Workers run their reads in the foreground and never run `git stash`, `git reset` or `git checkout --`.

### 01 Enforcement

How does the rival stop the thing it stops? For a blocker: which APIs block apps, categories and websites (Screen Time `shield`, `webContent.blockedByFilter`, NetworkExtension, DNS, VPN, MDM); how a site is tied to an app; what the block screen shows and what each button does; strictness tools (uninstall lock, clock lock, PIN, hard modes, passes); schedules, usage thresholds and monitor counts; what lives on a server versus on device. List every extension and its job.

### 02 Money

Paywall vendor and entitlement layer; every product id with period, trial and price from the binary; the live listing's in-app purchase list; paywall placements and their triggers; offer codes, win-back, referral, gift, family and school plans; feature flags and experiment keys; which features are paid.

### 03 Funnel and retention

Onboarding screen by screen in order, from strings and flow names: questions asked, permission priming, projections, commitment steps, where the offer appears. Retention: notifications (count the kinds), streaks, scores, collectibles, reports, widgets, Live Activities, Focus filters. Mark any lookalike system alert or invented statistic.

### 04 Stack

Languages and UI frameworks, every third-party SDK with its job (analytics, attribution, crash, push, ads, AI), backend endpoints named in strings, localizations shipped, minimum OS, privacy manifest contents.

### 05 Our app (inventory)

Read our repo, not the IPA: every target and its job, what is guarded or offered free and paid, current prices and trial, onboarding steps, retention loops, SDKs, the glossary's banned words, and open decisions in the docs. File paths for each.
