# Keychain

Verified from Apple's Keychain Services pages and the iPhoneOS 27.2 SDK, as of 2026-11-28, Xcode 27 (27B52). CHECK marks a fact to read at use time. Olivet has no Keychain precedent: it has no account and keeps its entitlement cache in a state file.

## Every app must

1. **Put every secret in the Keychain**: tokens, refresh tokens, API credentials the person owns, derived keys. Keep secrets out of `UserDefaults`, the bundle, `Info.plist` and source. A public vendor key (Superwall's `pk_` key, the Firebase plist) is not a secret, but still comes from a build setting so a placeholder fails the Release build.
2. **Wrap `SecItem*` in one small type** (below). Typed throws, no force unwraps, one place that knows the query shape.
3. **Set `kSecAttrAccessGroup` explicitly.** An item belongs to exactly one access group and new items default to the app's first group, so an extension or Watch app silently misses an item written without a group.
4. **Choose accessibility on purpose.** The sample uses `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` (house default for secrets that must not leave the device). CHECK Apple's "Restricting keychain item accessibility" page when a background extension must read the item.
5. **Test first launch after a reinstall on a device.** Whether items survive a reinstall is CHECK, so treat a leftover item as possibly stale and store a version or created-at field with each secret.
6. **Test the wrapper in a hosted test target** (the Keychain needs the app's entitlements). Use a throwaway `service` per test run.

```swift
import Foundation
import Security

struct KeychainStore: Sendable {
    enum Failure: Error, Equatable {
        case missing
        case unreadable
        case status(OSStatus)
    }

    let service: String
    let accessGroup: String

    func read(account: String) throws(Failure) -> Data {
        var query = identity(account: account)
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        if status == errSecItemNotFound { throw .missing }
        if status != errSecSuccess { throw .status(status) }
        guard let data = result as? Data else { throw .unreadable }
        return data
    }

    func write(_ data: Data, account: String) throws(Failure) {
        let update = [kSecValueData as String: data]
        let status = SecItemUpdate(identity(account: account) as CFDictionary, update as CFDictionary)
        if status == errSecSuccess { return }
        if status != errSecItemNotFound { throw .status(status) }
        var item = identity(account: account)
        item[kSecValueData as String] = data
        item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        let added = SecItemAdd(item as CFDictionary, nil)
        if added != errSecSuccess { throw .status(added) }
    }

    func remove(account: String) throws(Failure) {
        let status = SecItemDelete(identity(account: account) as CFDictionary)
        if status != errSecSuccess && status != errSecItemNotFound { throw .status(status) }
    }

    private func identity(account: String) -> [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecAttrAccessGroup as String: accessGroup,
        ]
    }
}
```

```swift
import Foundation
import Testing

struct KeychainStoreTests {
    @Test func writeThenReadReturnsTheLatestValue() throws {
        let store = KeychainStore(service: "tests.\(UUID().uuidString)", accessGroup: "group.com.thulolab.studio")
        try store.write(Data("first".utf8), account: "token")
        try store.write(Data("second".utf8), account: "token")
        #expect(try store.read(account: "token") == Data("second".utf8))
        try store.remove(account: "token")
        #expect(throws: KeychainStore.Failure.missing) { try store.read(account: "token") }
    }
}
```

Done when the hosted test passes on a simulator, and a device test shows the item readable from the extension that needs it.

## Sharing with extensions and the Watch

An app's access groups, in order: the `keychain-access-groups` entitlement strings, the app id (team id plus bundle id), then the `com.apple.security.application-groups` strings. App group names work as keychain access group names without being added to `keychain-access-groups`. So the studio App Group (`group.com.thulolab.<app>`) can double as the keychain group: pass it as `accessGroup`. Sharing is limited to apps from one development team.

## iCloud Keychain sync

Use only for items that are safe on every device the person owns.

- Set `kSecAttrSynchronizable` to `true` on add and on query. Use `kSecAttrSynchronizableAny` to match both synced and local items.
- Updating or deleting a synchronizable item affects every copy.
- It cannot combine with `kSecAttrAccessControl` or any `...ThisDeviceOnly` accessibility, has no persistent references, and queries are limited to the class, attributes and `kSecMatchLimit`.
- Passwords, certificates and keys sync since iOS 14 and watchOS 7. tvOS does not sync.

## Accounts and sign-in

- With any account, offer account deletion inside the app (guideline 5.1.1(v)). With no significant account features, let people use the app without one.
- With a third-party or social login for the primary account, also offer an equivalent login that limits data to name and email, can hide the email, and does not track for ads without consent (guideline 4.8). An app with only its own account system is exempt.
- Prefer passkeys through AuthenticationServices (needs the `webcredentials:` associated domain). With Sign in with Apple, store the user identifier in the Keychain and handle revoked access.
- Biometric lock uses LocalAuthentication `.deviceOwnerAuthentication` (passcode fallback), needs `NSFaceIDUsageDescription`, and answers only "is this the owner". The data it guards stays in the Keychain.

## Rules from Olivet

- Entitlement caches stay local and are rebuilt from StoreKit at launch, so a lost Keychain item never costs a purchase. Olivet itself has no Keychain code.
