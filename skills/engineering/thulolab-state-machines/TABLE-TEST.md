# Table test and owner test

The table test names every (state kind, event kind) pair. It is the check that fails when someone adds a case, deletes a row or changes a transition. The owner test drives the real `PurchaseModel` with a fake store.

## How the table test works

- `StateKind`, `EventKind` and `EffectKind` are `CaseIterable` mirrors of the real enums. Each `kind` property is an exhaustive switch, so a new case breaks the build here too.
- `transitionTable` maps each state kind to a row for each event kind: the destination kind and the effect kinds. Seven state kinds by eleven event kinds give 77 rows.
- `tableNamesEveryStateAndEventPair` asserts each state's row set equals every event kind.
- `reduceMatchesTheTable` runs the cartesian product of the 15 reachable states and the 21 universe events (315 cases) and compares destination kind and effect kinds. A stale reply is checked separately: the state stays and no effect is returned.
- `PurchaseFlowTests.states` is computed by the BFS, so the list of states cannot go stale.

## Sample: the table

```swift
@testable import PurchaseFlow

enum StateKind: CaseIterable {
    case loadingProducts, productsUnavailable, ready, purchasing, awaitingApproval, entitled, failed
}

enum EventKind: CaseIterable {
    case productsLoaded, productsFailed, retryTapped, buyTapped
    case storeSucceeded, storeCancelled, storePending, storeFailed
    case entitlementGranted, entitlementRevoked, failureDismissed
}

enum EffectKind: Hashable {
    case loadProducts, startPurchase, celebrate, warn, refuse
}

extension PurchaseFlow {
    var kind: StateKind {
        switch self {
        case .loadingProducts: .loadingProducts
        case .productsUnavailable: .productsUnavailable
        case .ready: .ready
        case .purchasing: .purchasing
        case .awaitingApproval: .awaitingApproval
        case .entitled: .entitled
        case .failed: .failed
        }
    }
}

extension PurchaseFlow.Event {
    var kind: EventKind {
        switch self {
        case .productsLoaded: .productsLoaded
        case .productsFailed: .productsFailed
        case .retryTapped: .retryTapped
        case .buyTapped: .buyTapped
        case .storeReplied(_, .succeeded): .storeSucceeded
        case .storeReplied(_, .cancelled): .storeCancelled
        case .storeReplied(_, .pending): .storePending
        case .storeReplied(_, .failed): .storeFailed
        case .entitlementGranted: .entitlementGranted
        case .entitlementRevoked: .entitlementRevoked
        case .failureDismissed: .failureDismissed
        }
    }
}

extension PurchaseFlow.Effect {
    var kind: EffectKind {
        switch self {
        case .loadProducts: .loadProducts
        case .startPurchase: .startPurchase
        case .play(.celebrate): .celebrate
        case .play(.warn): .warn
        case .play(.refuse): .refuse
        }
    }
}

typealias Row = (to: StateKind, effects: [EffectKind])

let transitionTable: [StateKind: [EventKind: Row]] = [
    .loadingProducts: [
        .productsLoaded: (.ready, []),
        .productsFailed: (.productsUnavailable, []),
        .retryTapped: (.loadingProducts, []),
        .buyTapped: (.loadingProducts, [.refuse]),
        .storeSucceeded: (.loadingProducts, []),
        .storeCancelled: (.loadingProducts, []),
        .storePending: (.loadingProducts, []),
        .storeFailed: (.loadingProducts, []),
        .entitlementGranted: (.entitled, [.celebrate]),
        .entitlementRevoked: (.loadingProducts, []),
        .failureDismissed: (.loadingProducts, []),
    ],
    .productsUnavailable: [
        .productsLoaded: (.ready, []),
        .productsFailed: (.productsUnavailable, []),
        .retryTapped: (.loadingProducts, [.loadProducts]),
        .buyTapped: (.productsUnavailable, [.refuse]),
        .storeSucceeded: (.productsUnavailable, []),
        .storeCancelled: (.productsUnavailable, []),
        .storePending: (.productsUnavailable, []),
        .storeFailed: (.productsUnavailable, []),
        .entitlementGranted: (.entitled, [.celebrate]),
        .entitlementRevoked: (.productsUnavailable, []),
        .failureDismissed: (.productsUnavailable, []),
    ],
    .ready: [
        .productsLoaded: (.ready, []),
        .productsFailed: (.ready, []),
        .retryTapped: (.ready, []),
        .buyTapped: (.purchasing, [.startPurchase]),
        .storeSucceeded: (.ready, []),
        .storeCancelled: (.ready, []),
        .storePending: (.ready, []),
        .storeFailed: (.ready, []),
        .entitlementGranted: (.entitled, [.celebrate]),
        .entitlementRevoked: (.ready, []),
        .failureDismissed: (.ready, []),
    ],
    .purchasing: [
        .productsLoaded: (.purchasing, []),
        .productsFailed: (.purchasing, []),
        .retryTapped: (.purchasing, []),
        .buyTapped: (.purchasing, [.refuse]),
        .storeSucceeded: (.entitled, [.celebrate]),
        .storeCancelled: (.ready, []),
        .storePending: (.awaitingApproval, []),
        .storeFailed: (.failed, [.warn]),
        .entitlementGranted: (.entitled, [.celebrate]),
        .entitlementRevoked: (.purchasing, []),
        .failureDismissed: (.purchasing, []),
    ],
    .awaitingApproval: [
        .productsLoaded: (.awaitingApproval, []),
        .productsFailed: (.awaitingApproval, []),
        .retryTapped: (.awaitingApproval, []),
        .buyTapped: (.awaitingApproval, [.refuse]),
        .storeSucceeded: (.awaitingApproval, []),
        .storeCancelled: (.awaitingApproval, []),
        .storePending: (.awaitingApproval, []),
        .storeFailed: (.awaitingApproval, []),
        .entitlementGranted: (.entitled, [.celebrate]),
        .entitlementRevoked: (.awaitingApproval, []),
        .failureDismissed: (.awaitingApproval, []),
    ],
    .entitled: [
        .productsLoaded: (.entitled, []),
        .productsFailed: (.entitled, []),
        .retryTapped: (.entitled, []),
        .buyTapped: (.entitled, [.refuse]),
        .storeSucceeded: (.entitled, []),
        .storeCancelled: (.entitled, []),
        .storePending: (.entitled, []),
        .storeFailed: (.entitled, []),
        .entitlementGranted: (.entitled, []),
        .entitlementRevoked: (.ready, []),
        .failureDismissed: (.entitled, []),
    ],
    .failed: [
        .productsLoaded: (.failed, []),
        .productsFailed: (.failed, []),
        .retryTapped: (.failed, []),
        .buyTapped: (.purchasing, [.startPurchase]),
        .storeSucceeded: (.failed, []),
        .storeCancelled: (.failed, []),
        .storePending: (.failed, []),
        .storeFailed: (.failed, []),
        .entitlementGranted: (.entitled, [.celebrate]),
        .entitlementRevoked: (.failed, []),
        .failureDismissed: (.ready, []),
    ],
]
```

## Sample: the owner test

The fake store is a value type, and the feedback recorder is a `@MainActor` class. The tests await the owner directly, so nothing sleeps.

```swift
import Testing
@testable import PurchaseFlow

struct FakeStore: PurchaseStore {
    let products: Bool
    let outcome: StoreOutcome

    struct Unavailable: Error {}

    func loadProducts() async throws {
        if !products { throw Unavailable() }
    }

    func purchase(_ plan: Plan) async -> StoreOutcome { outcome }
}

@MainActor
final class RecordingFeedback: PurchaseFeedback {
    private(set) var cues: [Cue] = []

    func play(_ cue: Cue) { cues.append(cue) }
}

@MainActor
@Suite struct PurchaseModelTests {
    @Test func yearlyPurchaseEndsEntitledAndCelebrates() async {
        let feedback = RecordingFeedback()
        let model = PurchaseModel(store: FakeStore(products: true, outcome: .succeeded), feedback: feedback)
        await model.start()
        #expect(model.flow == .ready)
        await model.buy(.yearly)
        #expect(model.flow == .entitled(.yearly))
        #expect(feedback.cues == [.celebrate])
    }

    @Test func aTapBeforePricesLoadIsRefused() async {
        let feedback = RecordingFeedback()
        let model = PurchaseModel(store: FakeStore(products: false, outcome: .succeeded), feedback: feedback)
        await model.buy(.yearly)
        #expect(model.flow == .loadingProducts)
        #expect(feedback.cues == [.refuse])
    }

    @Test func aSavedPurchaseSurvivesStartingTheModel() async {
        let model = PurchaseModel(
            store: FakeStore(products: false, outcome: .succeeded),
            feedback: RecordingFeedback(),
            restoring: StoredPurchase(ownedPlan: .monthly)
        )
        await model.start()
        #expect(model.flow == .entitled(.monthly))
        #expect(model.saved == StoredPurchase(ownedPlan: .monthly))
    }

    @Test func unavailableProductsLeaveARetryPath() async {
        let model = PurchaseModel(store: FakeStore(products: false, outcome: .succeeded), feedback: RecordingFeedback())
        await model.start()
        #expect(model.flow == .productsUnavailable)
    }

    @Test func aReplyAfterTheFlowMovedOnIsDropped() async {
        let model = PurchaseModel(store: FakeStore(products: true, outcome: .pending), feedback: RecordingFeedback())
        await model.start()
        await model.buy(.monthly)
        #expect(model.flow == .awaitingApproval(.monthly))
        await model.send(.storeReplied(Token(1), .succeeded))
        #expect(model.flow == .awaitingApproval(.monthly))
    }
}
```

The `reduceMatchesTheTable` test is in the test file shown in [PROVING.md](PROVING.md).
