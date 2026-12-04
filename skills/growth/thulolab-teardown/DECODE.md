# Decoding a rival IPA

## Preflight

Gate 1 runs at intake (step 1); gates 2 and 3 open step 3. A gate that fails stops the decode and goes to the owner as a question, recommendation first.

1. **Decrypted.** An App Store binary is FairPlay encrypted and decompiles to noise. Every executable in the IPA (the app, each `.appex`, each framework) must show `cryptid 0`, or no `LC_ENCRYPTION_INFO` command at all:

   ```sh
   mkdir -p /tmp/<rival>-research/ipa /tmp/<rival>-research/findings
   unzip -q <path>.ipa -d /tmp/<rival>-research/ipa
   find /tmp/<rival>-research/ipa/Payload -type f -perm +111 -exec sh -c 'otool -l "$1" 2>/dev/null | grep -q LC_ENCRYPTION_INFO && printf "%s %s\n" "$(otool -l "$1" | awk "/cryptid/{print \$2; exit}")" "$1"' _ {} \;
   ```

   Any line starting `1` fails the gate: ask the owner for a decrypted IPA of the same version. The owner supplies it; the teardown reads it.
2. **REA connected.** `binary_session` answers. If the REA tools are absent, ask the owner whether to install REA now. On a yes, install it with the `reverse-engineer-anything` skill's own setup guide, then ask the owner to restart the client.
3. **Ghidra bound.** `binary_session` lists the `ghidra` candidate as available. If it says `not_configured`, ask the owner whether to install Ghidra. On a yes: `brew install ghidra` (12.2 or later), set `GHIDRA_INSTALL_DIR` to `$(brew --prefix)/opt/ghidra/libexec` and `JAVA_HOME` to a full JDK 25 or later (`/usr/libexec/java_home -v 25+`) in the `rea` MCP server's env, and ask the owner to restart the client. Ghidra is the studio's engine because it is free; Hopper and IDA need licenses.

Done when all three gates pass, with the `cryptid` lines saved to `findings/00-preflight.md`.

## Read with REA

Read the `reverse-engineer-anything` skill's SKILL.md and follow it; this section holds only the teardown's delta.

- **Ghidra, named.** Open every executable with `open_binary` and `provider_id: "ghidra"`, so auto routing never lands on another engine.
- **Static only.** Read files, metadata and pseudocode. The runtime tools (`observe_native_calls`, `observe_native_ui`, `capture_native_ui_scenario`) launch the rival, so they stay out of a teardown.
- **Cold import.** Ghidra's first query on a large app binary (Opal's was 83 MB) runs import and auto-analysis and can pass the 330 second default. Follow the skill's Ghidra startup deadline recovery instead of reopening.
- **Retained evidence.** Work summary-first and cite each claim's REA Evidence ID beside its label. Export the bundle with `export_evidence_bundle` to `/tmp/<rival>-research/rea-evidence.bundle` before `close_binary`.

| Want | REA route |
|---|---|
| Targets and extensions | `open_binary` on the IPA, `inspect_artifact` with `detail: "summary"`, then `project_apple_application_graph` |
| Keys, URL schemes, permissions | `open_bundle_resources` on the `.app`, then `inspect_plist` on each `Info.plist` |
| Entitlements | `inspect_signature` on each executable (Family Controls, App Group, network extension, push) |
| Linked frameworks and imported API | `inspect_macho` summary, then its `dependencies` and `imports` facets per executable |
| Type and flow names | `analyze_swift_types`, `get_objc_classes`, `demangle_swift` |
| How a feature works | `search_strings` for a UI phrase or API name, `xrefs` to its users, `analyze_function` on each |
| Screens | `decode_interface_builder` on nibs and storyboards |
| Copy, funnel order, bundled data | `.strings`, `.xcstrings`, `.json`, `.plist`, `.storekit` from `extract_artifact`; count records, quote one sample |
| Art | `inspect_asset_catalog`, described in words |

**One target at a time.** REA holds one active target per server, shared by every subagent. The lead owns `open_binary` and `close_binary`; the order is in the briefs below.

**Pseudocode is the rival's code.** Describe its logic in plain words in the reports. It stays in `/tmp` with the evidence bundle, out of the research folder and out of every commit.

## Evidence labels

Every claim in every report carries one label, its evidence path and its REA Evidence ID when REA produced it:

- **CONFIRMED**: seen directly (an import, a string, a data file, a decompiled call, a live listing, the owner's device use, a platform doc).
- **INFERRED**: put together from confirmed parts (an import plus a UI string suggests how they connect).
- **UNKNOWN**: looked for and not found, with where you looked.

An absence is CONFIRMED only when the framework is missing from the `dependencies` and `imports` of every executable and REA reports that coverage as complete. With partial coverage it stays UNKNOWN. This is how "no NetworkExtension, so no DNS or VPN blocking" was proven for Opal.

## Subagent briefs

Give each subagent the IPA path, the findings path, the evidence labels above, the REA rules above, and the line: research only, quote at most a short phrase. Each writes one Markdown report to `findings/NN-<topic>.md` and returns a ten-line summary. Workers run their reads in the foreground and leave the git tree as they found it: no `git stash`, `git reset` or `git checkout --`.

Order, so REA's single target holds still:

1. The lead runs the preflight, the inventory rows of the table, and opens the main app executable.
2. Workers 02, 03, 04 and 05 run in parallel. They query the open target and leave `open_binary` and `close_binary` to the lead. Each ends its report with the questions only an extension can answer.
3. Worker 01 runs alone after them. It owns the session: it opens each `.appex` executable in turn, answers its own brief and the extension questions the others left, then the lead exports the evidence bundle and closes.

### 01 Enforcement

How does the rival stop the thing it stops? For a blocker: which APIs block apps, categories and websites (Screen Time `shield`, `webContent.blockedByFilter`, NetworkExtension, DNS, VPN, MDM); how a site is tied to an app; what the block screen shows and what each button does; strictness tools (uninstall lock, clock lock, PIN, hard modes, passes); schedules, usage thresholds and monitor counts; what lives on a server versus on device. List every extension and its job.

### 02 Money

Paywall vendor and entitlement layer; every product id with period, trial and price from the binary; the live listing's in-app purchase list; paywall placements and their triggers; offer codes, win-back, referral, gift, family and school plans; feature flags and experiment keys; which features are paid.

### 03 Funnel and retention

Onboarding screen by screen in order, from strings and flow names: questions asked, permission priming, projections, commitment steps, where the offer appears. Retention: notifications (count the kinds), streaks, scores, collectibles, reports, widgets, Live Activities, Focus filters. Mark any lookalike system alert or invented statistic.

### 04 Stack

Languages and UI frameworks, every third-party SDK with its job (analytics, attribution, crash, push, ads, AI), backend endpoints named in strings, localizations shipped, minimum OS, privacy manifest contents.

### 05 Our app

Read our repo, not the IPA: every target and its job, what is guarded or offered free and paid, current prices and trial, onboarding steps, retention loops, SDKs, the glossary's banned words, and open decisions in the docs. File paths for each. This worker needs no REA.
