# Commerce

Verified from App Review guideline text, Apple's StoreKit pages, the iPhoneOS 27.2 SDK and house practice, as of 2026-11-28, Xcode 27.2 (27B52). CHECK marks a fact to read at use time. For apps that sell anything; an app that sells nothing skips this file.

Call the Skill tool with `superwall-framework` (if installed) for building surfaces, placements and products, and `superwall` (if installed) for account and CLI tasks.

## Every selling app must

1. **Let StoreKit 2 own the entitlement.** Read `Transaction.currentEntitlements` at every launch and after every purchase, start a `Transaction.updates` listener at launch (`start()` in the sample), and read purchase facts from `AppTransaction.shared`. The paywall vendor only renders. Its buttons call the app's own purchase service through the vendor's purchase controller.
2. **Keep an own fallback offer page** for no network, no vendor key and no campaign. A paid item never opens without a plan, whatever the vendor reports.
3. **Fail the Release build without the vendor key** (the pre-build script is in [TARGETS.md](TARGETS.md)). A Release without the key once sold through the fallback and the vendor saw nothing.
4. **Never demote a free feature.** This is the owner's rule. The neighbouring Apple rule is guideline 3.1.2(a): changing an app to a subscription model must not take away primary functionality existing users already paid for. Treat anything free in any shipped version as `.freeForever` in code. Detect early users from `AppTransaction.shared`. Mention that detection in the review notes: in a review or sandbox install the record reads as the first version, so the purchase appears as it does for new users.
5. **Offer Restore Purchases and Manage Subscription in Settings** (guideline 3.1.1 asks for a restore mechanism).
6. **Race `AppStore.sync()` against a timeout.** It was observed never to return and does not respond to cancellation. Run the sync and a timer as two tasks behind one `CheckedContinuation`, let the purchase-activity machine take whichever answers first, and cancel the other. The house timeout is 90 seconds because the call can include typing an Apple Account password. The sample's bare `restore()` shows the wiring only; wrap it this way.
7. **Keep the cache local.** Persist product ids for fast launch, never sync them through iCloud, and rebuild from StoreKit every launch. A failed refresh keeps the last known access (machine below).
8. **Make the offer honest.** Show the billed price as the most prominent price element, the trial second, terms of use (Apple's standard EULA) and the privacy policy on the offer and in the description, and what the price buys (guideline 3.1.2(c)). CHECK Apple's subscription guidelines page for the billed-price wording, because the fetched guideline text did not carry it. Leading with "free" is a review risk.
9. **Test the real thing.** Mirror products in a `Products.storekit` file and attach it to the scheme's Test action (a `postGenCommand` script can copy it in; without it tests reach the real Sandbox and stop at an Apple Account prompt). Use `SKTestSession` in unit tests. Before release run one purchase, one restore and one renewal in Sandbox on a device. Until then say "verified in the StoreKit configuration only".
10. **Brief the reviewer.** Review notes say how to reach the purchase screen, attach a screen recording, give prices, say whether Family Sharing is on, and explain any configured product that cannot be found in the app (guideline 2.1(b)). Call the Skill tool with `thulolab-ship`.

```swift
import Foundation
import Observation
import StoreKit

enum EntitlementMachine {
    enum State: Equatable, Sendable {
        case launching(cached: Set<String>)
        case free
        case entitled(productIDs: Set<String>)
        case refreshFailed(lastKnown: Set<String>)
    }

    enum Event: Equatable, Sendable {
        case appLaunched
        case restoreRequested
        case entitlementsRead(Set<String>)
        case readFailed
        case purchaseCompleted(productID: String)
        case revoked(productID: String)
    }

    enum Effect: Equatable, Sendable {
        case readCurrentEntitlements
        case persistCache(Set<String>)
    }

    static func reduce(_ state: State, _ event: Event) -> (State, [Effect]) {
        switch event {
        case .appLaunched, .restoreRequested:
            return (state, [.readCurrentEntitlements])
        case .entitlementsRead(let ids):
            return (ids.isEmpty ? .free : .entitled(productIDs: ids), [.persistCache(ids)])
        case .readFailed:
            return (.refreshFailed(lastKnown: state.knownProductIDs), [])
        case .purchaseCompleted(let productID):
            let ids = state.knownProductIDs.union([productID])
            return (.entitled(productIDs: ids), [.persistCache(ids)])
        case .revoked(let productID):
            let ids = state.knownProductIDs.subtracting([productID])
            return (ids.isEmpty ? .free : .entitled(productIDs: ids), [.persistCache(ids)])
        }
    }
}

extension EntitlementMachine.State {
    var knownProductIDs: Set<String> {
        switch self {
        case .launching(let cached): cached
        case .free: []
        case .entitled(let ids): ids
        case .refreshFailed(let lastKnown): lastKnown
        }
    }
}

enum Feature: Sendable {
    case freeForever
    case paid
}

extension EntitlementMachine.State {
    func allows(_ feature: Feature) -> Bool {
        switch feature {
        case .freeForever: true
        case .paid: !knownProductIDs.isEmpty
        }
    }
}

@Observable @MainActor
final class EntitlementStore {
    private(set) var state: EntitlementMachine.State
    private let persist: @MainActor (Set<String>) -> Void
    private var updatesTask: Task<Void, Never>?

    init(cached: Set<String>, persist: @escaping @MainActor (Set<String>) -> Void) {
        state = .launching(cached: cached)
        self.persist = persist
    }

    func start() {
        guard updatesTask == nil else { return }
        updatesTask = Task { [weak self] in
            for await result in Transaction.updates {
                guard case .verified(let transaction) = result else { continue }
                await transaction.finish()
                let isRevoked = transaction.revocationDate != nil
                self?.send(isRevoked ? .revoked(productID: transaction.productID) : .purchaseCompleted(productID: transaction.productID))
            }
        }
        send(.appLaunched)
    }

    func purchase(_ product: Product) async throws {
        let result = try await product.purchase()
        guard case .success(.verified(let transaction)) = result else { return }
        await transaction.finish()
        send(.purchaseCompleted(productID: transaction.productID))
    }

    func restore() async {
        do {
            try await AppStore.sync()
            send(.restoreRequested)
        } catch {
            send(.readFailed)
        }
    }

    func send(_ event: EntitlementMachine.Event) {
        let (next, effects) = EntitlementMachine.reduce(state, event)
        state = next
        for effect in effects { run(effect) }
    }

    private func run(_ effect: EntitlementMachine.Effect) {
        switch effect {
        case .readCurrentEntitlements:
            Task { send(await Self.readEntitlements()) }
        case .persistCache(let ids):
            persist(ids)
        }
    }

    private static func readEntitlements() async -> EntitlementMachine.Event {
        var ids: Set<String> = []
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result, transaction.revocationDate == nil {
                ids.insert(transaction.productID)
            }
        }
        return .entitlementsRead(ids)
    }
}
```

The machine is pure, so it takes a table test and a reachability search (call the Skill tool with `thulolab-state-machines`, which also owns the TLA+ model for purchase and entitlement).

```swift
import Testing

struct EntitlementMachineTests {
    private let everyState: [EntitlementMachine.State] = [
        .launching(cached: []),
        .launching(cached: ["pro"]),
        .free,
        .entitled(productIDs: ["pro"]),
        .refreshFailed(lastKnown: []),
        .refreshFailed(lastKnown: ["pro"]),
    ]

    @Test func freeFeaturesStayOpenInEveryState() {
        for state in everyState {
            #expect(state.allows(.freeForever))
        }
    }

    @Test func failedRefreshKeepsLastKnownAccess() {
        let (next, effects) = EntitlementMachine.reduce(.entitled(productIDs: ["pro"]), .readFailed)
        #expect(next == .refreshFailed(lastKnown: ["pro"]))
        #expect(next.allows(.paid))
        #expect(effects.isEmpty)
    }

    @Test func revokingTheLastProductReturnsToFree() {
        let (next, effects) = EntitlementMachine.reduce(.entitled(productIDs: ["pro"]), .revoked(productID: "pro"))
        #expect(next == .free)
        #expect(effects == [.persistCache([])])
    }
}
```

Done when the table test passes, a reinstall on a device restores access from `Transaction.currentEntitlements`, and airplane mode at launch keeps a paying user's access.

## When relevant

- **Native paywall:** `SubscriptionStoreView` and `StoreView` come from StoreKit for SwiftUI. Apple's page lists iOS 17.0 for the subscription view (CHECK the page, the SDK grep did not surface it). Use them when no vendor is wanted.
- **Products:** an auto-renewable group with an intro trial, and a non-consumable for a lifetime option. The owner sets prices and trial length. Family Sharing is irreversible once on, so decide before creating the product. Turn on Billing Grace Period and keep access during grace.
- **Subscription terms:** at least seven days, ongoing value, available on all the person's devices, and no extra tasks such as posting on social media (3.1.2(a)).
- **Offer copy:** lead with what the person gains. Every line is true for this person today: no invented countdown, no borrowed proof, no date that says there is no hurry. Leave out what a buyer already knows.
- **Offer layout:** two buttons at most, the yearly plan preselected (house default), prices formatted by StoreKit for the storefront. A per-day or per-month price is rounded up and never larger than the billed price. Store listing text names no price.
- **Offer test matrix:** eligible and not eligible for the introductory offer, cancelled, pending, offline, restored, already entitled, and a direct launch during a purchase.
- **Trial reminders:** opt-in, and ask for notification permission only when the switch is turned on.
- **Review prompt:** `@Environment(\.requestReview)`, asked after a good moment, never at launch.
- **Server side:** with an own backend, verify with the App Store Server API and Server Notifications V2. Local receipt parsing and `SKPaymentQueue` are deprecated.
- **App Clip:** sells nothing. A locked item shows Apple's Get overlay.
- **Apple Pay (`PassKit`):** for physical goods and services, never for digital goods.
