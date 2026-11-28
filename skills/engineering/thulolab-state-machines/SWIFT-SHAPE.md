# Swift shape

The shape every Swift machine takes. The sample below is a purchase flow. It compiled and passed under Swift 6.4.2 (swiftlang-6.4.2.1.9) with `swift test` on macOS 27: 18 tests in 3 suites, a 315-case table test, a BFS over 15 reachable states, six mutants caught. The test files are in [PROVING.md](PROVING.md) and [TABLE-TEST.md](TABLE-TEST.md).

## Parts

- **State**: an `enum` with data in its cases (`purchasing(Plan, Token)`, `failed(Plan, Failure)`). `Hashable` and `Sendable`, so the BFS can put it in a set.
- **Event**: facts, including every async reply (`storeReplied(Token, StoreOutcome)`) and every outside push (`entitlementGranted`).
- **Effect**: data the owner acts on: `loadProducts`, `startPurchase(Plan, Token)`, `play(Cue)`. Haptics and sounds are effects too, so a test sees them.
- **Reduce**: `static func reduce(_ state:, _ event:) -> (State, [Effect])`. It switches on the state first, then calls one function per state that switches on the event. Each inner switch names every event case. When several events do the same thing they share one `case` line, which still names each of them.
- **Computed views**: `isBusy`, `canBuy`, `isEntitled`, `inFlightToken`. Each is an exhaustive switch. Views and invariants read these, never a stored flag.
- **Owner**: an `@Observable @MainActor` class holding one `private(set) var flow`. `send` runs reduce, stores the state, then runs each effect and feeds the reply back through `send`. The class stores no Task and no second flag.
- **Token**: the owner mints a token per buy. The reply carries it back, and reduce compares it with the token in the waiting state.

## Rules the sample shows

1. **Refusal as an effect.** A buy tap while prices load returns `[.play(.refuse)]` and the same state. The screen never starts a second purchase.
2. **Stale replies change nothing.** `reply == token ? settle(...) : same state`.
3. **Outside pushes win.** `entitlementGranted` moves any state that is not yet entitled to `entitled` and celebrates, because the transaction listener can beat the buy reply. In `entitled` it changes the plan and stays quiet.
4. **One way out per state.** `productsUnavailable` has `retryTapped`. `failed` has `failureDismissed` and a new `buyTapped`. `awaitingApproval` leaves through `entitlementGranted`. The BFS dead-end check proves this.
5. **A new case breaks the build.** Add `case refunded` to `Event` and every per-state function stops compiling until it names the case.
6. **Start by effect.** `launch(restoring:)` returns the state to start from and the effects to run: `[.loadProducts]`, or none for a restored `entitled`. The view calls `start()` from a `.task` modifier, never from `onAppear { Task { } }`.

## Variants the olivet run used

Older machines use `mutating func handle(_ event: Event) -> [Effect]` (PurchaseActivity, ReminderFlow) or `static func reduce(_ state:, _ event:, now: Date)` (WatchReaderPhase takes the clock as a parameter). New machines use the pure `reduce` above. Convert a `handle` machine when it is touched, and keep its behaviour pinned by the table test first.

When a platform value cannot be `Hashable` (a continuation, a Task), keep it out of the state: carry a token in the state and keep the platform value in the owner's effect runner, keyed by the token.

## Platform and package

Pure domain machines live in a package target so `swift test` runs them on the Mac. The sample's `Package.swift`:

```swift
// swift-tools-version: 6.2
import PackageDescription

let package = Package(
    name: "PurchaseFlow",
    platforms: [.macOS("27.0"), .iOS("27.0")],
    products: [.library(name: "PurchaseFlow", targets: ["PurchaseFlow"])],
    targets: [
        .target(name: "PurchaseFlow"),
        .testTarget(name: "PurchaseFlowTests", dependencies: ["PurchaseFlow"]),
    ]
)
```

## Persisted data keeps its shape

Stored data that spreads one state across fields stays as it is. Expose the state as a computed view over the fields, and save through an initializer that goes the other way. No schema changes and no migration. The olivet example is `PassageStatus` over the stored `inProgress` and `completions` dictionaries.

In the sample, `StoredPurchase` keeps two optional fields (`ownedPlan`, `pendingPlan`). `restoredFlow` switches on both optionals and names every combination. `init(saving:)` switches on every state. The owner takes `restoring:` in its init and exposes `saved`. Three tests guard it: every reachable state, saved and restored, still satisfies the invariants and is itself reachable; owned and pending plans survive the round trip; the encoded JSON is still `{"ownedPlan":"yearly"}`. Code for these tests is in [PROVING.md](PROVING.md).

## Sample: the machine

```swift
public enum Plan: String, Hashable, Sendable, CaseIterable, Codable {
    case monthly, yearly
}

public enum Failure: Hashable, Sendable, CaseIterable {
    case network, verification
}

public struct Token: Hashable, Sendable {
    public let rawValue: Int

    public init(_ rawValue: Int) {
        self.rawValue = rawValue
    }
}

public enum Cue: Hashable, Sendable {
    case celebrate, warn, refuse
}

public enum StoreOutcome: Hashable, Sendable {
    case succeeded, cancelled, pending, failed(Failure)
}

public enum PurchaseFlow: Hashable, Sendable {
    case loadingProducts
    case productsUnavailable
    case ready
    case purchasing(Plan, Token)
    case awaitingApproval(Plan)
    case entitled(Plan)
    case failed(Plan, Failure)

    public enum Event: Hashable, Sendable {
        case productsLoaded
        case productsFailed
        case retryTapped
        case buyTapped(Plan, Token)
        case storeReplied(Token, StoreOutcome)
        case entitlementGranted(Plan)
        case entitlementRevoked
        case failureDismissed
    }

    public enum Effect: Hashable, Sendable {
        case loadProducts
        case startPurchase(Plan, Token)
        case play(Cue)
    }

    public typealias Step = (PurchaseFlow, [Effect])

    public static func launch(restoring state: PurchaseFlow = .loadingProducts) -> Step {
        switch state {
        case .entitled: (state, [])
        case .loadingProducts, .productsUnavailable, .ready, .purchasing, .awaitingApproval, .failed:
            (state, [.loadProducts])
        }
    }

    public static func reduce(_ state: PurchaseFlow, _ event: Event) -> Step {
        switch state {
        case .loadingProducts: whileLoading(event)
        case .productsUnavailable: whileUnavailable(event)
        case .ready: whileReady(event)
        case .purchasing(let plan, let token): whilePurchasing(plan, token, event)
        case .awaitingApproval(let plan): whileAwaitingApproval(plan, event)
        case .entitled(let plan): whileEntitled(plan, event)
        case .failed(let plan, let failure): whileFailed(plan, failure, event)
        }
    }

    public var isBusy: Bool {
        switch self {
        case .loadingProducts, .purchasing, .awaitingApproval: true
        case .productsUnavailable, .ready, .entitled, .failed: false
        }
    }

    public var canBuy: Bool {
        switch self {
        case .ready, .failed: true
        case .loadingProducts, .productsUnavailable, .purchasing, .awaitingApproval, .entitled: false
        }
    }

    public var isEntitled: Bool {
        switch self {
        case .entitled: true
        case .loadingProducts, .productsUnavailable, .ready, .purchasing, .awaitingApproval, .failed: false
        }
    }

    public var inFlightToken: Token? {
        switch self {
        case .purchasing(_, let token): token
        case .loadingProducts, .productsUnavailable, .ready, .awaitingApproval, .entitled, .failed: nil
        }
    }

    private static func whileLoading(_ event: Event) -> Step {
        switch event {
        case .productsLoaded: (.ready, [])
        case .productsFailed: (.productsUnavailable, [])
        case .buyTapped: (.loadingProducts, [.play(.refuse)])
        case .entitlementGranted(let plan): (.entitled(plan), [.play(.celebrate)])
        case .retryTapped, .storeReplied, .entitlementRevoked, .failureDismissed: (.loadingProducts, [])
        }
    }

    private static func whileUnavailable(_ event: Event) -> Step {
        switch event {
        case .productsLoaded: (.ready, [])
        case .retryTapped: (.loadingProducts, [.loadProducts])
        case .buyTapped: (.productsUnavailable, [.play(.refuse)])
        case .entitlementGranted(let plan): (.entitled(plan), [.play(.celebrate)])
        case .productsFailed, .storeReplied, .entitlementRevoked, .failureDismissed: (.productsUnavailable, [])
        }
    }

    private static func whileReady(_ event: Event) -> Step {
        switch event {
        case .buyTapped(let plan, let token): (.purchasing(plan, token), [.startPurchase(plan, token)])
        case .entitlementGranted(let plan): (.entitled(plan), [.play(.celebrate)])
        case .productsLoaded, .productsFailed, .retryTapped, .storeReplied, .entitlementRevoked, .failureDismissed:
            (.ready, [])
        }
    }

    private static func whilePurchasing(_ plan: Plan, _ token: Token, _ event: Event) -> Step {
        switch event {
        case .storeReplied(let reply, let outcome): reply == token ? settle(plan, outcome) : (.purchasing(plan, token), [])
        case .buyTapped: (.purchasing(plan, token), [.play(.refuse)])
        case .entitlementGranted(let granted): (.entitled(granted), [.play(.celebrate)])
        case .productsLoaded, .productsFailed, .retryTapped, .entitlementRevoked, .failureDismissed:
            (.purchasing(plan, token), [])
        }
    }

    private static func settle(_ plan: Plan, _ outcome: StoreOutcome) -> Step {
        switch outcome {
        case .succeeded: (.entitled(plan), [.play(.celebrate)])
        case .cancelled: (.ready, [])
        case .pending: (.awaitingApproval(plan), [])
        case .failed(let failure): (.failed(plan, failure), [.play(.warn)])
        }
    }

    private static func whileAwaitingApproval(_ plan: Plan, _ event: Event) -> Step {
        switch event {
        case .buyTapped: (.awaitingApproval(plan), [.play(.refuse)])
        case .entitlementGranted(let granted): (.entitled(granted), [.play(.celebrate)])
        case .productsLoaded, .productsFailed, .retryTapped, .storeReplied, .entitlementRevoked, .failureDismissed:
            (.awaitingApproval(plan), [])
        }
    }

    private static func whileEntitled(_ plan: Plan, _ event: Event) -> Step {
        switch event {
        case .buyTapped: (.entitled(plan), [.play(.refuse)])
        case .entitlementGranted(let granted): (.entitled(granted), [])
        case .entitlementRevoked: (.ready, [])
        case .productsLoaded, .productsFailed, .retryTapped, .storeReplied, .failureDismissed: (.entitled(plan), [])
        }
    }

    private static func whileFailed(_ plan: Plan, _ failure: Failure, _ event: Event) -> Step {
        switch event {
        case .buyTapped(let next, let token): (.purchasing(next, token), [.startPurchase(next, token)])
        case .failureDismissed: (.ready, [])
        case .entitlementGranted(let granted): (.entitled(granted), [.play(.celebrate)])
        case .productsLoaded, .productsFailed, .retryTapped, .storeReplied, .entitlementRevoked:
            (.failed(plan, failure), [])
        }
    }
}
```

## Sample: the stored shape

```swift
public struct StoredPurchase: Codable, Hashable, Sendable {
    public var ownedPlan: Plan?
    public var pendingPlan: Plan?

    public init(ownedPlan: Plan? = nil, pendingPlan: Plan? = nil) {
        self.ownedPlan = ownedPlan
        self.pendingPlan = pendingPlan
    }

    public init(saving flow: PurchaseFlow) {
        switch flow {
        case .entitled(let plan): self.init(ownedPlan: plan)
        case .awaitingApproval(let plan): self.init(pendingPlan: plan)
        case .loadingProducts, .productsUnavailable, .ready, .purchasing, .failed: self.init()
        }
    }

    public var restoredFlow: PurchaseFlow {
        switch (ownedPlan, pendingPlan) {
        case (let plan?, _): .entitled(plan)
        case (nil, let plan?): .awaitingApproval(plan)
        case (nil, nil): .loadingProducts
        }
    }
}
```

## Sample: the owner

```swift
import Observation

public protocol PurchaseStore: Sendable {
    func loadProducts() async throws
    func purchase(_ plan: Plan) async -> StoreOutcome
}

@MainActor
public protocol PurchaseFeedback: AnyObject {
    func play(_ cue: Cue)
}

@Observable
@MainActor
public final class PurchaseModel {
    public private(set) var flow: PurchaseFlow = .loadingProducts
    private var issuedTokens = 0
    private let store: any PurchaseStore
    private let feedback: any PurchaseFeedback

    public init(store: any PurchaseStore, feedback: any PurchaseFeedback, restoring saved: StoredPurchase = StoredPurchase()) {
        flow = saved.restoredFlow
        self.store = store
        self.feedback = feedback
    }

    public var saved: StoredPurchase { StoredPurchase(saving: flow) }

    public func start() async {
        let (state, effects) = PurchaseFlow.launch(restoring: flow)
        flow = state
        for effect in effects {
            await run(effect)
        }
    }

    public func buy(_ plan: Plan) async {
        issuedTokens += 1
        await send(.buyTapped(plan, Token(issuedTokens)))
    }

    public func send(_ event: PurchaseFlow.Event) async {
        let (state, effects) = PurchaseFlow.reduce(flow, event)
        flow = state
        for effect in effects {
            await run(effect)
        }
    }

    private func run(_ effect: PurchaseFlow.Effect) async {
        switch effect {
        case .loadProducts:
            do {
                try await store.loadProducts()
                await send(.productsLoaded)
            } catch {
                await send(.productsFailed)
            }
        case .startPurchase(let plan, let token):
            let outcome = await store.purchase(plan)
            await send(.storeReplied(token, outcome))
        case .play(let cue):
            feedback.play(cue)
        }
    }
}
```

The owner is async so a test awaits the whole chain with no sleep and no polling. A view calls it inside a Button action Task. A second `send` that lands while the first awaits meets the state the first one left, and the BFS has already walked those orderings.
