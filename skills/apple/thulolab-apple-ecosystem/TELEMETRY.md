# Telemetry: crash reports, analytics, privacy

Verified from App Review guideline text and Olivet's setup, as of 2026-11-28, Xcode 27.2 (27B52). CHECK marks a fact to read at use time. This file owns the telemetry rules; other files point here. The owner's rules: analytics stay off until the person agrees, in every region; crash reports are on from first launch and disclosed as crash and diagnostic data; debug and simulator traffic never counts.

## Every app must

1. **Wire crash reporting and dSYM upload before the first TestFlight build.** Crash reporting is on by default from first launch and does not wait for the analytics answer. Olivet added Crashlytics on 2026-11-23, after 1.0 and 1.1 had shipped, so every earlier crash lived only in Apple's organizer.
2. **Upload dSYMs through both paths.** Olivet runs both: the build phase covers builds made in Xcode, and the post-archive upload covers the release archive with its extensions and frameworks (its symbols log lists them).
   - Release build phase on every target that ships code you want symbolicated (snippet below).
   - After the archive, run Firebase's `upload-symbols` over `<archive>/dSYMs` and require the success line in its log.
3. **Ship every analytics SDK disabled in Info.plist**, so nothing starts before consent. For Firebase: `FIREBASE_ANALYTICS_COLLECTION_ENABLED` false, `FirebaseAutomaticScreenReportingEnabled` false, `FIREBASE_MESSAGING_AUTO_INIT_ENABLED` false. One consent switch enables all of them. Crashlytics is the exception: ship `FirebaseCrashlyticsCollectionEnabled` false so Debug and simulator runs stay quiet, then call `Crashlytics.crashlytics().setCrashlyticsCollectionEnabled(true)` at launch when `TelemetryGate.allowsCrashReports` holds (CHECK the call against Firebase's Crashlytics opt-in page at use).
4. **Ask before collecting, in every region.** Guideline 5.1.1(ii): apps that collect usage data must secure consent "even if such data is considered to be anonymous", and give an easy way to withdraw it. Ask once, put a switch in Settings, queue nothing before the answer (hold the screen name in memory), and on withdrawal stop every sender and delete local identifiers. Olivet asked only in the EU, EEA, UK and Switzerland and defaulted on elsewhere, which is the stricter-reading risk this rule removes.
5. **Exclude debug and simulator traffic by default**, crash reports included. Opt in with a launch argument (`-firebaseLive`, `-clarityLive`, `-umamiLive`, `-crashlyticsTest`). The consent UI still works in the simulator. Olivet's own runs landed in GA4 and Crashlytics for a day before the gate went in.
6. **Collect nothing in the App Clip.** Give it a no-op telemetry type under `#if APP_CLIP`.
7. **Name screens yourself** with slash-separated ids that are identical in every language (`reading/passage`), not controller names. Leave automatic screen reporting off.
8. **Tag handled errors** with build details and guard the call until the SDK is configured.
9. **Keep the privacy manifest and the store label identical**, with crash and diagnostic data declared in both (next section).
10. **Link the privacy policy** in App Store Connect and inside the app (guideline 5.1.1(i)). With no tracking, set `NSPrivacyTracking` false and show no ATT prompt.

```swift
import Foundation

enum ConsentMachine {
    enum State: Equatable, Sendable {
        case undecided
        case granted
        case declined
    }

    enum Event: Equatable, Sendable {
        case userAccepted
        case userDeclined
        case userWithdrew
    }

    enum Effect: Equatable, Sendable {
        case startCollection
        case stopCollection
        case deleteLocalIdentifiers
    }

    static func reduce(_ state: State, _ event: Event) -> (State, [Effect]) {
        switch event {
        case .userAccepted: (.granted, [.startCollection])
        case .userDeclined: (.declined, [.stopCollection])
        case .userWithdrew: (.declined, [.stopCollection, .deleteLocalIdentifiers])
        }
    }
}

enum TelemetryGate {
    static func allowsAnalytics(consent: ConsentMachine.State, launchArguments: [String]) -> Bool {
        switch consent {
        case .undecided, .declined: false
        case .granted: passesBuildExclusion(launchArguments, optIn: "-firebaseLive")
        }
    }

    static func allowsCrashReports(launchArguments: [String]) -> Bool {
        passesBuildExclusion(launchArguments, optIn: "-crashlyticsTest")
    }

    private static func passesBuildExclusion(_ launchArguments: [String], optIn: String) -> Bool {
        #if DEBUG || targetEnvironment(simulator)
        launchArguments.contains(optIn)
        #else
        true
        #endif
    }
}
```

Crash reports do not read the consent state. Withdrawing analytics consent leaves them on, and the privacy policy says so.

```swift
import Testing

struct ConsentMachineTests {
    @Test func acceptingStartsCollection() {
        let (next, effects) = ConsentMachine.reduce(.undecided, .userAccepted)
        #expect(next == .granted)
        #expect(effects == [.startCollection])
    }

    @Test func withdrawingStopsCollectionAndDeletesIdentifiers() {
        let (next, effects) = ConsentMachine.reduce(.granted, .userWithdrew)
        #expect(next == .declined)
        #expect(effects == [.stopCollection, .deleteLocalIdentifiers])
    }

    @Test func undecidedNeverSendsAnalytics() {
        #expect(!TelemetryGate.allowsAnalytics(consent: .undecided, launchArguments: ["-firebaseLive"]))
    }

    @Test func crashReportsIgnoreConsent() {
        #expect(TelemetryGate.allowsCrashReports(launchArguments: ["-crashlyticsTest"]))
    }
}
```

Done when a simulator run sends nothing without `-firebaseLive` or `-crashlyticsTest`, a device run sends no analytics before the consent answer, withdrawing stops analytics within the session, and the dashboard shows a symbolicated crash from a Release build on a device with no consent answer given (`Crashlytics test crash` in a TestFlight build).

## dSYM path one: Release build phase

```yaml
    postBuildScripts:
      - name: Upload dSYMs to Crashlytics
        basedOnDependencyAnalysis: false
        inputFiles:
          - ${DWARF_DSYM_FOLDER_PATH}/${DWARF_DSYM_FILE_NAME}/Contents/Resources/DWARF/${TARGET_NAME}
          - $(SRCROOT)/$(BUILT_PRODUCTS_DIR)/$(INFOPLIST_PATH)
        script: |
          if [ "${CONFIGURATION}" = "Release" ]; then
            "${BUILD_DIR%/Build/*}/SourcePackages/checkouts/firebase-ios-sdk/Crashlytics/run"
          fi
```

- CHECK that Release builds produce dSYMs: `xcodebuild -showBuildSettings -configuration Release | grep DEBUG_INFORMATION_FORMAT` must print `dwarf-with-dsym`.
- Add the phase to each target whose symbols you need. Olivet's symbol log listed its Messages extension, Clarity framework, assets extension and clip, so check yours the same way.

## dSYM path two: after the archive

Archive with `-derivedDataPath build/DerivedData` so the Firebase tool sits at a known path, and fail loudly when it does not. Call the Skill tool with `thulolab-ship` for the surrounding archive and export. This is the symbol step:

```sh
#!/bin/sh
set -eu
archive=build/release/Studio.xcarchive
symbols=build/DerivedData/SourcePackages/checkouts/firebase-ios-sdk/Crashlytics/upload-symbols
plist=Studio/Resources/GoogleService-Info.plist
test -x "$symbols" || { echo "upload-symbols missing at $symbols" >&2; exit 1; }
test -d "$archive/dSYMs" || { echo "no dSYMs in $archive" >&2; exit 1; }
"$symbols" -gsp "$plist" -p ios "$archive/dSYMs" > build/release/symbols.log 2>&1
grep -q "Successfully uploaded Crashlytics symbols" build/release/symbols.log
```

## Privacy manifest and store label

- Put a `PrivacyInfo.xcprivacy` in the app and in every target that bundles an SDK. Top-level keys, as in Olivet's file: `NSPrivacyTracking`, `NSPrivacyTrackingDomains`, `NSPrivacyCollectedDataTypes`, `NSPrivacyAccessedAPITypes`. CHECK the reason codes for your own API use against Apple's required-reason list.
- Declare required-reason APIs with a reason that matches real use. Olivet's: UserDefaults CA92.1 and 1C8F.1, FileTimestamp C617.1.
- Declare each collected type as a dictionary with `NSPrivacyCollectedDataType`, `NSPrivacyCollectedDataTypeLinked`, `NSPrivacyCollectedDataTypeTracking` and `NSPrivacyCollectedDataTypePurposes`. Olivet's: product interaction, other usage data, device id, coarse location and purchase history (purpose `NSPrivacyCollectedDataTypePurposeAnalytics`), customer support (purpose `NSPrivacyCollectedDataTypePurposeAppFunctionality`), all not linked and not tracking.
- Crash reports are collected from first launch, so declare crash data, performance data and other diagnostic data (`NSPrivacyCollectedDataTypeCrashData`, `NSPrivacyCollectedDataTypePerformanceData`, `NSPrivacyCollectedDataTypeOtherDiagnosticData`) in the manifest and the store label, never behind the analytics switch. CHECK linked, tracking and purpose against Firebase's Crashlytics data-collection page at use, and keep both files equal.
- Declare each required-reason API as `NSPrivacyAccessedAPIType` with `NSPrivacyAccessedAPITypeReasons`, for example `NSPrivacyAccessedAPICategoryUserDefaults` with `CA92.1` and `1C8F.1`, and `NSPrivacyAccessedAPICategoryFileTimestamp` with `C617.1`.
- The manifest and the App Privacy label (`store/privacy.json` in the studio layout) describe one fact. Olivet's label declared crash data, performance data and other diagnostic data while its manifest declared none of them. Add a test that maps both files to one set of data types and asserts they are equal, and run it in CI.
- Adding Crashlytics or Firebase changes both files in the same PR.

## When relevant

- **Umami:** send a stable, browser-shaped User-Agent (it is hashed to the session id and junk still returns 200). Put the website id inside the payload (an unknown id returns 404). Tag per surface (`app_ios`, `app_web`). The batch endpoint is not served: queue, flush singly, 20 at once over a 5 second window, queue file in Caches capped at 200, stop on 429 or 5xx, drop on 4xx, restamp records older than a minute. Cloud free tier: one website, 100K events a month.
- **Clarity:** SwiftPM `https://github.com/microsoft/clarity-apps`, Olivet from 4.1.2. Masking is set in the dashboard; unmask SwiftUI roots deliberately and only when nothing personal shows. Tag the install source on sessions.
- **MetricKit** for field hangs and diagnostics beyond crashes (iOS 13 and later).
- **Accounts:** account deletion in the app and Sign in with Apple parity are in [KEYCHAIN.md](KEYCHAIN.md).
