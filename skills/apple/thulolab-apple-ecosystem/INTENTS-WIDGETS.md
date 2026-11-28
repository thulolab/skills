# Intents, widgets, controls, Live Activities

Verified against the iPhoneOS 27.2 SDK interfaces and Olivet, as of 2026-11-28, Xcode 27 (27B52). CHECK marks a fact to read at use time.

Call the Skill tool with `app-intents-specialist` for the evergreen rules and `app-intents-whats-new-27` for the new APIs. Call the Skill tool with `swiftui-specialist` before writing widget views. This file holds only the studio's delta.

## Every app must

1. **One door.** Widget links, intents, Spotlight results, deep links, notification taps and the App Clip all deliver an `AppDestination` to one inbox, and the root view navigates from it. A locked item opens the paywall exactly as a tap does.
2. **Name 1 to 3 core actions as App Intents** and list them in one `AppShortcutsProvider`. This is what makes the app answer Siri, Spotlight and Shortcuts, so recommend it for every app.
3. **Every phrase carries `\(.applicationName)`.** A phrase without it is dropped silently. Provide `shortTitle` and `systemImageName`.
4. **Write titles and phrases as literal strings.** Metadata extraction cannot read a runtime string. Translate phrases in `AppShortcuts.xcstrings`.
5. **Use `supportedModes`.** `openAppWhenRun` is deprecated since iOS 26.
6. **Register every `@Dependency` at launch** with `AppDependencyManager.shared.add(dependency:)` (present in the 27.2 SDK). Apple's intents skill says a missing registration is a runtime fatal error.
7. **Put intents that a widget or control runs in `Shared/`**, so the extension target compiles them.
8. **Answer from the snapshot** when an intent only reads state (a streak, today's item). Skip launching the app.

```swift
import AppIntents
import Observation

enum AppDestination: Hashable, Sendable {
    case today
    case item(id: String)
}

@Observable @MainActor
final class DestinationInbox {
    private(set) var pending: AppDestination?

    func deliver(_ destination: AppDestination) {
        pending = destination
    }

    func take() -> AppDestination? {
        defer { pending = nil }
        return pending
    }
}

struct OpenTodayIntent: AppIntent {
    static let title: LocalizedStringResource = "Open Today"
    static let supportedModes: IntentModes = .foreground

    @Dependency private var inbox: DestinationInbox

    @MainActor
    func perform() async throws -> some IntentResult {
        inbox.deliver(.today)
        return .result()
    }
}

struct StudioShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: OpenTodayIntent(),
            phrases: ["Open today in \(.applicationName)"],
            shortTitle: "Open Today",
            systemImageName: "sun.max"
        )
    }
}
```

The app creates one `DestinationInbox`, registers it with `AppDependencyManager`, and reads `take()` in the root view when the scene becomes active.

Unit-test intents, entities and queries with `AppIntentsTesting` (a test-side framework under the platform's developer frameworks, see SKILL.md). Done when each core action runs from Shortcuts, from Spotlight and from Siri on a device, and the Shortcuts editor shows the phrase with the app name.

## Spotlight and entities

- Make the app's main nouns `AppEntity` plus `IndexedEntity` (both exist in the 27.2 SDK). Reindex on launch and on language change.
- Keep entity ids stable across launches and devices. Never renumber an `AppEnum` raw value: raw values persist as strings.
- Spotlight on the simulator does not match citation keywords. Test search on a device.

## Widgets

- Offer every family you can justify: `systemSmall`, `systemMedium`, `systemLarge`, and Lock Screen `accessoryCircular`, `accessoryRectangular`, `accessoryInline`. `accessoryCorner` is watch only. A small widget also appears in CarPlay with no change, so read it there once.
- The app writes a snapshot (`WidgetSnapshot`) to the App Group only when something shown changed, then asks WidgetKit to reload timelines. One writer, one file.
- Design each widget for full-color, accented and vibrant rendering. The SDK has `widgetAccentable(_:)` and the `widgetRenderingMode` environment value. In a clear or tinted appearance the system desaturates content, so legibility cannot lean on color alone.
- Widgets are snapshots on a schedule, not live views. A secondary source puts an often-viewed widget at 40 to 70 refreshes a day (CHECK). Call `WidgetCenter.shared.reloadAllTimelines()` after the person's action, and drive countdowns with `Text(timerInterval:)` so the system ticks them.
- Show a graceful state past midnight and with no data, not an empty box.
- Deep links use the app's scheme (`app://walk-on`, `app://item/<id>`) and flow through the door above.

Done when each family renders in the widget gallery in full color, in a tinted Home Screen and on the Lock Screen, and a tap lands on the right screen.

## Controls (Control Center, Lock Screen, Action button)

- The SDK has `ControlWidget`, `StaticControlConfiguration` and `AppIntentControlConfiguration`. A control runs an intent, so the intent lives in `Shared/`.
- Offer a control when the app has one action that finishes in a tap (start, log, open today).
- A control opening the app uses `supportedModes` with a foreground mode, then the door.

## Focus filter

Add a `SetFocusFilterIntent` when the app makes sound or shows a streak (Olivet: Silence Sounds, Hide Streak, stored in the App Group). The simulator has no Focus settings, so test on a device.

## Live Activities (no studio precedent)

Use one only for an event with a start and an end that people watch: a timer, a delivery, a workout, a session. The SDK has `Activity<Attributes>` and `ActivityContent`.

CHECK before writing code, from Apple's ActivityKit pages (DocC JSON, see SKILL.md):
- Info keys `NSSupportsLiveActivities` and `NSSupportsLiveActivitiesFrequentUpdates`.
- The active and Lock Screen durations and the update payload size (a secondary source said 8 hours active, 4 more on the Lock Screen, 4 KB payload).
- Whether push updates need APNs setup for this app.
- A Live Activity is UI only: it does not keep the app running or use the network on its own, and buttons run `LiveActivityIntent` (secondary source, CHECK).

A Live Activity also appears in CarPlay with no change.

## Notifications that look like alarms

For real alarms use AlarmKit (`NSAlarmKitUsageDescription`, iOS 26). A notification is not an alarm: it follows Silent and Focus.

## SiriKit

Skip legacy SiriKit domain intents in new code. App Intents cover the same ground without the Siri capability.

## Rules from Olivet

- Widgets, intents and notifications showed the app's chosen language, which can differ from the phone's, so each carried that language by hand. Following the system language removes the work.
- A locked destination reached from an intent must show the paywall, not a dead end.
- Keep `AppDestination` in one file so a new surface costs one case.
