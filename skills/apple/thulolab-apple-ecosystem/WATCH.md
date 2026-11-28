# Watch

Snippet validated with XcodeGen 2.48.0, as of 2026-11-28, Xcode 27.2 (27B52). Olivet's audit (1.1) supplies the sync lessons. CHECK marks a fact to read at use time.

## Every Watch app must

1. **Decide companion or standalone, and write it down.** Apple's watchOS guidance says to design the app to function independently, complemented by notifications and complications. A companion that only mirrors the phone is a valid choice when the owner picks it. Ask, recommending standalone only when the Watch holds data of its own.
2. **Activate the session at app launch**, in `application(_:didFinishLaunchingWithOptions:)` on the phone. A watch message that launches the phone in the background otherwise finds no delegate.
3. **Implement `sessionDidBecomeInactive` and `sessionDidDeactivate`** on the phone, and call `activate()` again in the second, as Apple's multi-watch guidance describes (CHECK the `WCSessionDelegate` page). Without them the system terminates the app when the person switches watches.
4. **Budget the payload with a test.** Olivet's application context grew to about 101 KB and every update failed silently. The fix (binary plist, no base64, JPEG quality stepped down) landed near 54 KB per language. CHECK the current context size limit on Apple's WatchConnectivity pages (Olivet's team used 64 KB; no fetched Apple page confirmed it). Set the budget at or below the limit you confirmed.
5. **Encode off the main thread.** Image encoding for the payload blocks the UI otherwise.
6. **Answer when no window exists.** A watch command can reach a phone with no app model. Reply with a clear "open the app on your iPhone" state rather than a wrong answer.
7. **Ignore stale commands** for an item the phone no longer shows, and reset the Watch when the phone's reading ended.
8. **Add a debug seeding path.** Paired simulators never activated the session in Olivet (`activated false, paired false`). Dump the payload from the phone (`-dumpWatchToday <file>` in Debug) and load it on the watch (`-seedToday <file> -seedPage 0`). Real sync needs a physical watch.

Done when the budget test is green, a physical watch receives an update after a cold launch of the phone, and a Debug seed renders every watch page.

## Channels

| Need | Channel | Notes |
|---|---|---|
| Phone state mirrored on the watch | `updateApplicationContext` | Replaces the previous dictionary. Works while the counterpart is unreachable. Call only after activation. |
| A command that needs an answer now | `sendMessage` with a reply handler | The counterpart must be reachable. CHECK the rules on the `WCSession` `sendMessage` page. |
| Media or a recording | `transferFile` | Send once per stop, not per frame. |
| Data the watch must hold without the phone, or that reaches iPad and Mac | SwiftData with CloudKit, see [SYNC.md](SYNC.md) | Only when needed. |

Foundation Models' on-device model is unavailable on watchOS 27 in the SDK. The Private Cloud Compute model is available there, see [AI.md](AI.md).

```swift
import Foundation
import WatchConnectivity

struct WatchToday: Codable, Equatable, Sendable {
    var title: String
    var progress: Double
    var artwork: Data
}

enum WatchPayload {
    static let budgetBytes = 54_000

    static func encode(_ today: WatchToday) throws -> Data {
        let encoder = PropertyListEncoder()
        encoder.outputFormat = .binary
        return try encoder.encode(today)
    }
}

final class PhoneSession: NSObject, WCSessionDelegate {
    private let session = WCSession.default

    func activate() {
        guard WCSession.isSupported() else { return }
        session.delegate = self
        session.activate()
    }

    func push(_ today: WatchToday) throws {
        guard session.activationState == .activated else { return }
        let data = try WatchPayload.encode(today)
        try session.updateApplicationContext(["today": data])
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {}

    func sessionDidBecomeInactive(_ session: WCSession) {}

    func sessionDidDeactivate(_ session: WCSession) {
        session.activate()
    }
}
```

```swift
import Foundation
import Testing

struct WatchPayloadTests {
    @Test func worstCasePayloadFitsBudget() throws {
        let heaviest = WatchToday(title: String(repeating: "W", count: 200), progress: 1, artwork: Data(count: 40_000))
        let data = try WatchPayload.encode(heaviest)
        #expect(data.count <= WatchPayload.budgetBytes)
    }
}
```

The test uses the heaviest payload the app can produce. Rebuild `WatchToday`'s worst case whenever a field is added.

Done when each need in the table names its channel and the payload budget test covers the channel that carries data.

## project.yml

The Watch app and its widgets, added next to the targets in [TARGETS.md](TARGETS.md). The iOS app lists `StudioWatch` under `dependencies` so it embeds.

```yaml
  StudioWatch:
    type: application
    platform: watchOS
    sources:
      - StudioWatch
      - Studio/Shared
    dependencies:
      - target: StudioWatchWidgets
    entitlements:
      path: StudioWatch/StudioWatch.entitlements
      properties:
        com.apple.security.application-groups:
          - group.com.thulolab.studio
    info:
      path: StudioWatch/Info.plist
      properties:
        CFBundleShortVersionString: $(MARKETING_VERSION)
        CFBundleVersion: $(CURRENT_PROJECT_VERSION)
        WKApplication: true
        WKCompanionAppBundleIdentifier: com.thulolab.studio
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.thulolab.studio.watchkitapp
  StudioWatchWidgets:
    type: app-extension
    platform: watchOS
    sources:
      - StudioWatchWidgets
      - Studio/Shared
    entitlements:
      path: StudioWatchWidgets/StudioWatchWidgets.entitlements
      properties:
        com.apple.security.application-groups:
          - group.com.thulolab.studio
    info:
      path: StudioWatchWidgets/Info.plist
      properties:
        CFBundleDisplayName: Studio
        CFBundleShortVersionString: $(MARKETING_VERSION)
        CFBundleVersion: $(CURRENT_PROJECT_VERSION)
        NSExtension:
          NSExtensionPointIdentifier: com.apple.widgetkit-extension
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.thulolab.studio.watchkitapp.widgets
```

- The Watch app and its widgets compile `Shared/` sources and do not link the package.
- Share one `AppIcon.icon` file between the app and Watch targets (`ASSETCATALOG_COMPILER_APPICON_NAME: AppIcon`).
- Watch background audio needs `UIBackgroundModes` with `audio`.

Done when `xcodegen generate` succeeds, the watch scheme builds for `generic/platform=watchOS Simulator`, and the phone app embeds the watch app.

## Complications and widgets

Watch widgets are WidgetKit extensions: circular, rectangular, inline and corner families. Corner is watch only. Read [INTENTS-WIDGETS.md](INTENTS-WIDGETS.md) for the rendering modes.

## Haptics and feedback

Use SwiftUI `.sensoryFeedback` on the Watch. Prefer the watchOS set (Notification, Up, Down, Success, Failure, Retry, Start, Stop, Click) with its documented meanings, and keep Click rare because overuse dulls it.

## Screenshots

The Watch slot is `APP_WATCH_ULTRA` at 422x514. Simulators do not link reliably, so capture from a seeded launch. Call the Skill tool with `thulolab-ship` for the store set.

## Lessons

- A Watch Listen button and CarPlay both need the phone's app model, which Olivet built only when a window opened. Build the model without a window, or the cold start fails.
- Clock text white on a cream light page and a passage under the play button were found only on a watch-size render. Review every watch page in light and dark.
- "System" appearance on the watch was read only while the phone app was active. Store it in the payload.
