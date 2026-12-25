# Proving a machine

Every machine gets four checks in Swift Testing, plus a TLA+ model when the flow is on the list below. The sample is the purchase flow from [SWIFT-SHAPE.md](SWIFT-SHAPE.md). It compiled and passed under Swift 6.4.2 with `swift test`: 18 tests in 3 suites.

## The four checks

1. **Table test.** Every (state kind, event kind) pair has a row, and `reduce` matches the row for every concrete state and event. Code in [TABLE-TEST.md](TABLE-TEST.md). Done when the test fails if a row is deleted or a transition changes.
2. **BFS with invariants.** Walk every reachable state from `initial` through every event in `universe`. Check the state invariants on each state and the edge invariants on each transition. Done when the reachable count is pinned (`#expect(run.paths.count == 15)`) and violations are empty.
3. **Dead-end check.** Every reachable, non-terminal state has an event that changes it. Done when no violation named "dead end" exists. A machine with a real end state returns true from `isTerminal` for it.
4. **Mutation check.** Run the same checker over a deliberately broken reducer and expect a violation. Done when each edge rule and the dead-end check has a mutant that trips it. The sample has six: stale replies accepted, revocation ignored, a second purchase started, celebration skipped, refusal silent, a trap state. The two state invariants hold by construction here, because the views they read are exhaustive switches over disjoint cases; they guard a later edit to a view. A check that was never seen failing proves nothing.

Add a fifth check for a refactor: keep the old catch-all reducer as a `reference` function in the test and assert the explicit one matches it on every pair. Delete the reference once the layer merges.

## Making the machine explorable

- State, Event and Effect are `Hashable`. Counters are capped and ids come from a small fixture set (two tokens, two plans).
- `universe` lists every event once with payloads from those fixtures. It is the `Next` relation of the model.
- Effects return as data, so exploration is deterministic.
- Async results are events, so "the reply arrives late" is one more edge in the walk.
- Invariants are plain functions returning rule names. A violation prints the shortest event path to it, the same idea as a TLC counterexample.

## Invariants to write per flow type

| Flow | Invariants worth writing |
|---|---|
| Purchase and entitlement | entitled never offers a buy; a purchase starts only from a buyable state with its own token; a stale reply changes nothing; a revoke ends entitlement; entering entitled always celebrates |
| Permission | never prompt twice; no pre-prompt after denied |
| Onboarding | no dead end; relaunch resumes the same step; completed never regresses |
| Sync | no acknowledged write is lost; a retry is idempotent |
| Anything with a countdown | the timeout is an event, so the BFS walks it |

## Sample: the harness

```swift
protocol Machine {
    associatedtype State: Hashable & Sendable
    associatedtype Event: Hashable & Sendable
    associatedtype Effect: Hashable & Sendable

    static var initial: State { get }
    static var universe: [Event] { get }
    static func reduce(_ state: State, _ event: Event) -> (State, [Effect])
    static func isTerminal(_ state: State) -> Bool
    static func brokenRules(in state: State) -> [String]
    static func brokenRules(from: State, event: Event, to: State, effects: [Effect]) -> [String]
}

extension Machine {
    static func isTerminal(_ state: State) -> Bool { false }
}

struct Violation: Hashable {
    let rule: String
    let path: [String]
}

struct Exploration<M: Machine> {
    struct Edge {
        let from: M.State
        let event: M.Event
        let to: M.State
        let effects: [M.Effect]
    }

    private(set) var paths: [M.State: [M.Event]] = [:]
    private(set) var edges: [Edge] = []
    private(set) var hitLimit = false

    init(limit: Int = 10_000, reduce: (M.State, M.Event) -> (M.State, [M.Effect]) = M.reduce) {
        var queue = [M.initial]
        var head = 0
        paths[M.initial] = []
        while head < queue.count {
            let state = queue[head]
            head += 1
            for event in M.universe {
                let (next, effects) = reduce(state, event)
                edges.append(Edge(from: state, event: event, to: next, effects: effects))
                if paths[next] == nil {
                    paths[next] = (paths[state] ?? []) + [event]
                    queue.append(next)
                }
            }
            if paths.count > limit {
                hitLimit = true
                break
            }
        }
    }

    func violations() -> [Violation] {
        var found: [Violation] = []
        for (state, path) in paths {
            for rule in M.brokenRules(in: state) {
                found.append(Violation(rule: rule, path: path.map { String(describing: $0) }))
            }
        }
        for edge in edges {
            let path = (paths[edge.from] ?? []) + [edge.event]
            for rule in M.brokenRules(from: edge.from, event: edge.event, to: edge.to, effects: edge.effects) {
                found.append(Violation(rule: rule, path: path.map { String(describing: $0) }))
            }
        }
        let moving = Set(edges.filter { $0.from != $0.to }.map(\.from))
        for (state, path) in paths where !moving.contains(state) && !M.isTerminal(state) {
            found.append(Violation(rule: "dead end", path: path.map { String(describing: $0) }))
        }
        return found.sorted { ($0.path.count, $0.rule) < ($1.path.count, $1.rule) }
    }
}
```

`reduce` is a parameter with the real reducer as its default. A mutant is one closure, so no second type is needed.

## Sample: the rules and the universe

```swift
@testable import PurchaseFlow

enum Rule: String {
    case entitledCannotBuy = "an entitled user is never offered a purchase"
    case busyCannotBuy = "a busy flow is never offered a purchase"
    case startNeedsFreeFlow = "a purchase starts only from a state that can buy, and carries its own token"
    case staleReplyChangesNothing = "a stale reply changes nothing"
    case grantCelebrates = "entering entitled always celebrates"
    case revokeEndsEntitlement = "a revoked entitlement never stays entitled"
    case refusedTapKeepsState = "a refused tap keeps the state and says so"
}

extension PurchaseFlow: Machine {
    static var initial: PurchaseFlow { launch().0 }

    static var universe: [Event] {
        let tokens = [Token(1), Token(2)]
        let outcomes: [StoreOutcome] = [.succeeded, .cancelled, .pending] + Failure.allCases.map { .failed($0) }
        return [.productsLoaded, .productsFailed, .retryTapped, .entitlementRevoked, .failureDismissed]
            + Plan.allCases.map { Event.entitlementGranted($0) }
            + Plan.allCases.flatMap { plan in tokens.map { Event.buyTapped(plan, $0) } }
            + tokens.flatMap { token in outcomes.map { Event.storeReplied(token, $0) } }
    }

    static func brokenRules(in state: PurchaseFlow) -> [String] {
        var broken: [Rule] = []
        if state.isEntitled && state.canBuy { broken.append(.entitledCannotBuy) }
        if state.isBusy && state.canBuy { broken.append(.busyCannotBuy) }
        return broken.map(\.rawValue)
    }

    static func brokenRules(from: PurchaseFlow, event: Event, to: PurchaseFlow, effects: [Effect]) -> [String] {
        var broken: [Rule] = []
        for case .startPurchase(let plan, let token) in effects where !from.canBuy || to != .purchasing(plan, token) {
            broken.append(.startNeedsFreeFlow)
        }
        if case .storeReplied(let reply, _) = event, let current = from.inFlightToken, reply != current,
           to != from || !effects.isEmpty {
            broken.append(.staleReplyChangesNothing)
        }
        if !from.isEntitled && to.isEntitled && !effects.contains(.play(.celebrate)) {
            broken.append(.grantCelebrates)
        }
        if event == .entitlementRevoked && to.isEntitled { broken.append(.revokeEndsEntitlement) }
        if case .buyTapped = event, !from.canBuy, to != from || effects != [.play(.refuse)] {
            broken.append(.refusedTapKeepsState)
        }
        return broken.map(\.rawValue)
    }
}
```

## Sample: the tests

```swift
import Testing
@testable import PurchaseFlow

@Suite struct PurchaseFlowTests {
    static let reachable: Set<PurchaseFlow> = Set(Exploration<PurchaseFlow>().paths.keys)

    static let states: [PurchaseFlow] = reachable.sorted { String(describing: $0) < String(describing: $1) }

    static let events: [PurchaseFlow.Event] = PurchaseFlow.universe

    @Test func tableNamesEveryStateAndEventPair() {
        for state in StateKind.allCases {
            let named = Set(transitionTable[state, default: [:]].keys)
            #expect(named == Set(EventKind.allCases), "\(state) is missing rows")
        }
    }

    @Test(arguments: states, events)
    func reduceMatchesTheTable(state: PurchaseFlow, event: PurchaseFlow.Event) throws {
        let (next, effects) = PurchaseFlow.reduce(state, event)
        if case .storeReplied(let reply, _) = event, let current = state.inFlightToken, reply != current {
            #expect(next == state && effects.isEmpty)
            return
        }
        let row = try #require(transitionTable[state.kind]?[event.kind])
        #expect(next.kind == row.to, "\(state) + \(event)")
        #expect(effects.map(\.kind) == row.effects, "\(state) + \(event)")
    }

    @Test func everyReachableStateKeepsTheInvariants() {
        let run = Exploration<PurchaseFlow>()
        #expect(!run.hitLimit)
        #expect(run.paths.count == 15)
        #expect(run.violations().isEmpty, "\(run.violations())")
    }

    @Test func noReachableStateIsADeadEnd() {
        let run = Exploration<PurchaseFlow>()
        #expect(!run.violations().contains { $0.rule == "dead end" })
    }

    @Test func theCheckerCatchesAReducerThatAcceptsStaleReplies() {
        let run = Exploration<PurchaseFlow> { state, event in
            guard case .purchasing(_, let token) = state, case .storeReplied(_, let outcome) = event else {
                return PurchaseFlow.reduce(state, event)
            }
            return PurchaseFlow.reduce(state, .storeReplied(token, outcome))
        }
        #expect(run.violations().contains { $0.rule == Rule.staleReplyChangesNothing.rawValue })
    }

    @Test func theCheckerCatchesAReducerThatIgnoresRevocation() {
        let run = Exploration<PurchaseFlow> { state, event in
            event == .entitlementRevoked ? (state, []) : PurchaseFlow.reduce(state, event)
        }
        #expect(run.violations().contains { $0.rule == Rule.revokeEndsEntitlement.rawValue })
    }

    @Test func theCheckerCatchesAReducerThatStartsASecondPurchase() {
        let run = Exploration<PurchaseFlow> { state, event in
            guard case .buyTapped(let plan, let token) = event, state.isBusy else {
                return PurchaseFlow.reduce(state, event)
            }
            return (.purchasing(plan, token), [.startPurchase(plan, token)])
        }
        #expect(run.violations().contains { $0.rule == Rule.startNeedsFreeFlow.rawValue })
    }

    @Test func theCheckerCatchesAReducerThatSkipsTheCelebration() {
        let run = Exploration<PurchaseFlow> { state, event in
            let (next, effects) = PurchaseFlow.reduce(state, event)
            return (next, effects.filter { $0 != .play(.celebrate) })
        }
        #expect(run.violations().contains { $0.rule == Rule.grantCelebrates.rawValue })
    }

    @Test func theCheckerCatchesAReducerThatRefusesInSilence() {
        let run = Exploration<PurchaseFlow> { state, event in
            let (next, effects) = PurchaseFlow.reduce(state, event)
            return (next, effects.filter { $0 != .play(.refuse) })
        }
        #expect(run.violations().contains { $0.rule == Rule.refusedTapKeepsState.rawValue })
    }

    @Test func theCheckerCatchesATrap() {
        let run = Exploration<PurchaseFlow> { state, event in
            state == .awaitingApproval(.yearly) ? (state, []) : PurchaseFlow.reduce(state, event)
        }
        #expect(run.violations().contains { $0.rule == "dead end" })
    }
}
```

## Sample: the persistence test

```swift
import Foundation
import Testing
@testable import PurchaseFlow

@Suite struct StoredPurchaseTests {
    @Test(arguments: PurchaseFlowTests.states)
    func everyRestoredFlowKeepsTheInvariants(state: PurchaseFlow) {
        let restored = StoredPurchase(saving: state).restoredFlow
        #expect(PurchaseFlow.brokenRules(in: restored).isEmpty)
        #expect(PurchaseFlowTests.reachable.contains(restored))
    }

    @Test func ownedAndPendingSurviveASaveAndRestore() {
        #expect(StoredPurchase(saving: .entitled(.yearly)).restoredFlow == .entitled(.yearly))
        #expect(StoredPurchase(saving: .awaitingApproval(.monthly)).restoredFlow == .awaitingApproval(.monthly))
    }

    @Test func theStoredShapeStaysTwoOptionalFields() throws {
        let data = try JSONEncoder().encode(StoredPurchase(ownedPlan: .yearly))
        let object = try #require(try JSONSerialization.jsonObject(with: data) as? [String: String])
        #expect(object == ["ownedPlan": "yearly"])
    }
}
```

## When to add TLA+

For a flow with one reducer and one actor, the Swift enum is the model. A hand-written TLA+ copy adds drift and no power. Add TLA+ when independent actors interleave and the product of their steps is too large to list as one `Event` enum, or when the property is liveness ("the queue eventually drains"):

- **Purchase and entitlement.** The user, the StoreKit transaction listener, the server check and the app launch all act on their own clocks. Harm is a paid user locked out or a free user unlocked.
- **Sync.** Local edit, server push, backgrounding and retry. Harm is a lost write.

Concrete case: a local edit at t0, a push at t1, the app backgrounded at t2 and a retry at t3. A six-step trace where the edit is lost when the push lands between retry and background is the kind a reducer test never explores, because nobody wrote that event order.

How to run it:

1. Read `.agents/skills/statechart/SKILL.md` (pstack, user-invoked, so read it rather than call it) for the model-checking workflow. Where that file is missing, call the Skill tool with `pstack:statechart`, or ask the user to type `/statechart`. Never copy its commands, options or paths into another file.
2. Tell the user to run `create-formal-verification-skill` for the first model and `maintain-formal-verification-skill` after code changes. Both are user-invoked slash commands, so name them and wait.
3. Map the Swift onto the spec: stored properties are VARIABLES; `initial` is Init; each `Event` case is one action in Next; switch arms are guards; an invariant function is an INVARIANT; a cap on retries or queue length is a CONSTRAINT; the BFS parent chain is the counterexample.
4. Keep the sync commit. The verification skill records the commit at which the model was last confirmed to match the code. Move it forward only after rechecking the model against the code at the new commit.
5. Replay every counterexample against the real code as a test. If it cannot happen there, the model is wrong, so fix the model and leave the property alone.
6. Check at use time: `statechart` needs Java and TLC, installed on first run through mise with network access. Read its SKILL.md for the current requirements before promising a run.

The TLA+ model complements the Swift tests. It never replaces the table test or the BFS.