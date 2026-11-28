# Sync

Verified from Apple's SwiftData, CloudKit and Core Data pages, the iPhoneOS 27.2 SDK and Olivet, as of 2026-11-28, Xcode 27 (27B52). CHECK marks a fact to read at use time. Olivet never shipped CloudKit or SwiftData: those parts come from Apple's pages.

## Every app must

1. **Start local.** Keep user data in the app's own store (`Codable` file or SwiftData), with an App Group copy for extensions. Add cross-device sync only when a feature needs it, chosen in setup.
2. **Ship sync whole or delete it.** Olivet kept a `CloudSync` wrapper around iCloud key-value storage that nothing instantiated, with no iCloud entitlement anywhere, plus a "ready to enable" checklist. It rotted. Sync code lands in the same PR as its capability, its entitlement and its two-device test, or it stays out of the tree.
3. **Claim nothing the test has not shown.** Store copy never says progress survives reinstall until a two-device test passed on real devices.
4. **Keep entitlements local.** The purchase cache is never taken from iCloud. StoreKit is the source of truth (see [COMMERCE.md](COMMERCE.md)).
5. **Model sync as an explicit machine.** Call the Skill tool with `thulolab-state-machines` for the sync machine and its TLA+ model.

## Choose the channel

| The app needs | Use |
|---|---|
| Nothing beyond one device | Local store. Pass `.none` to `cloudKitDatabase` (below). |
| A few settings on every device (theme, toggles, last-used choice) | iCloud key-value storage |
| User records on iPhone, iPad and Mac | SwiftData with CloudKit |
| Watch mirrors phone state | WatchConnectivity, see [WATCH.md](WATCH.md) |
| Watch works without the phone | SwiftData with CloudKit, see [WATCH.md](WATCH.md) |
| Tokens that must follow the person | Keychain with `kSecAttrSynchronizable`, see [KEYCHAIN.md](KEYCHAIN.md) |

Ask when the choice is not obvious, recommending the smallest channel that meets the requirement.

## iCloud key-value storage (small settings)

- Add the iCloud capability with Key-value storage. CHECK the entitlement key by reading the `.entitlements` Xcode writes. The SDK has `NSUbiquitousKeyValueStore` and the notification `NSUbiquitousKeyValueStoreDidChangeExternallyNotification` with reasons for server change, initial sync, quota violation and account change.
- CHECK the total size and per-key limits on the `NSUbiquitousKeyValueStore` page. Olivet's checklist called for a 1 MB limit test.
- Handle each change reason, including account change and quota violation, in one place.
- Test on two devices signed into one iCloud account.

```swift
import Foundation

struct SettingsSync {
    private let store = NSUbiquitousKeyValueStore.default

    func write(_ value: Bool, key: String) {
        store.set(value, forKey: key)
    }

    func read(key: String) -> Bool {
        store.bool(forKey: key)
    }

    func changedKeys(in userInfo: [AnyHashable: Any]) -> [String] {
        userInfo[NSUbiquitousKeyValueStoreChangedKeysKey] as? [String] ?? []
    }
}
```

## SwiftData with CloudKit

Capabilities: iCloud with a CloudKit container, and Background Modes with Remote notifications (`UIBackgroundModes: remote-notification`). Entitlements: `com.apple.developer.icloud-container-identifiers` and `com.apple.developer.icloud-services` with CloudKit.

Schema rules from Apple's pages:

- No unique constraints. `@Attribute(.unique)` cannot be enforced by CloudKit.
- Every relationship is optional, with an explicit inverse.
- No `.deny` delete rule.
- The schema is additive once promoted to production. You cannot delete model types or change existing attributes after promotion. Plan names and types before the first promotion.
- Initialize the development schema from a `#if DEBUG` path with `NSPersistentCloudKitContainer.initializeCloudKitSchema()`, then promote it in the CloudKit Dashboard before release. CHECK how this reads for a SwiftData container: grep the SwiftData interface (command in SKILL.md) for the current hook.

House rule (not stated by Apple): give every stored property a default value or make it optional, so a record from an older schema always decodes.

```swift
import Foundation
import SwiftData

@Model
final class Journey {
    var title: String = ""
    var startedAt: Date = Date.now
    @Relationship(deleteRule: .nullify, inverse: \Stop.journey)
    var stops: [Stop]? = []

    init(title: String) {
        self.title = title
    }
}

@Model
final class Stop {
    var name: String = ""
    var visitedAt: Date?
    var journey: Journey?

    init(name: String) {
        self.name = name
    }
}

enum Store {
    static func makeLocalContainer() throws -> ModelContainer {
        let configuration = ModelConfiguration(cloudKitDatabase: .none)
        return try ModelContainer(for: Journey.self, Stop.self, configurations: configuration)
    }

    static func makeContainer(cloudContainerID: String) throws -> ModelContainer {
        let configuration = ModelConfiguration(cloudKitDatabase: .private(cloudContainerID))
        return try ModelContainer(for: Journey.self, Stop.self, configurations: configuration)
    }
}
```

- `ModelConfiguration`'s `cloudKitDatabase` defaults to `.automatic` in the SDK. An app that gains the iCloud entitlement later starts syncing a store that was meant to stay local. Pass `.none` explicitly for local stores and `.private(containerID)` for synced ones.
- Container ids conventionally start with `iCloud.`. CHECK the id Xcode creates when you add the capability, and use that string.

Done when two real devices on one iCloud account show an insert, an edit and a delete from either side, an offline edit merges after reconnect, and the dashboard schema matches the models.

## WatchConnectivity limits

WatchConnectivity mirrors phone state to the Watch without the cloud. Its limits matter more than its API:

- Application context replaces the previous dictionary and carries state, not history.
- Olivet's payload grew to about 101 KB and every update failed silently until it was cut to about 54 KB per language. CHECK Apple's current size limit (Olivet's team used 64 KB, and no fetched Apple page confirmed it), and keep a budget test.
- With only one session active, transfers happen opportunistically in the background.
- Paired simulators did not activate the session in Olivet, so real sync needs a physical watch.

The activation rules, the budget test and the debug seeding path are in [WATCH.md](WATCH.md). Move to SwiftData with CloudKit only when the Watch must work without the phone or the data must also reach iPad and Mac.

## Rules from Olivet

- A half-wired sync stub plus a checklist is worse than no sync. Delete or finish.
- Retrofitting unique constraints out of a CloudKit schema is expensive because the schema only grows. Check every model against the rules above before the first promotion.
- Keep one source of truth per datum. A player state file merged by hand is fine until a second writer appears; at that point model the merge as a machine.
