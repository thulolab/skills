---
name: thulolab-state-machines
description: "Model every flow as an explicit, exhaustive state machine and prove it. Use when adding an async flow or a multi-step flow, when a view gains a second Bool or optional that must stay in sync, or when auditing a repo for implicit machines to convert."
---

# State machines

A thing with modes is a machine: one `enum State` with data in its cases, one `enum Event`, one pure `reduce(State, Event) -> (State, [Effect])`, and one `@Observable @MainActor` owner that runs the effects and feeds each result back as an event. The compiler then names every case, the table test pins every pair, and the BFS test shows every reachable moment.

## Terms

- **Machine**: the enum, its events and its reduce, with nothing else holding state. One stored enum per machine; the Booleans a view needs are computed from it with exhaustive switches.
- **State**: a noun a reader would say aloud ("awaiting approval"). Data that exists only in that state lives in that case.
- **Event**: something that happened (a tap, a reply, a timeout), never a command.
- **Effect**: something to do, returned as data. Reduce is pure: no await, no StoreKit, AVFoundation or WatchConnectivity call, no clock read; time enters as an event or a parameter. The owner runs effects and sends each result back as an event. Cancellation is an effect.
- **Token**: an id minted per async wait, stored in the waiting state, carried by the reply. A reply with an old token is stale and changes nothing.
- **Exhaustive**: every case is named, so a new state or event breaks the build until each switch names it.
- **Refusal**: an event a state does not take. The state stays, an effect says so, and a way out exists.
- **Drift**: code that grew back an implicit machine or a catch-all after the conversion.

## What counts

A machine is any UI, flow, service or component with more than one mode: screens, stages, loading and error, pairing, purchase, reminders, playback, sync, gestures, retries.

Leave these as they are: a single sheet's `isPresented`, one optional cleared by one cancellable task, layout measurements, a single confirm flag. Write each one down on the audit's "not worth converting" list with its reason so nobody re-audits it.

## Build

Run these steps for a new machine. Call the Skill tool with `tdd` to drive the tests. When the shape is unclear, read `.agents/skills/principle-model-the-domain/SKILL.md`, or call the Skill tool with `pstack:principle-model-the-domain` where that file is missing.

1. **Confirm it is a machine.** Two or more flags that must stay in sync, an async wait, or a phase. Done when you can name the states in nouns.
2. **Write the table before the code.** List states, events and effects, then one row per (state, event) pair. Done when every cell holds a destination or "refused, stays", and every state has an event that leaves it.
3. **Place it.** Pure domain machines go in the Swift package and test on the Mac. A machine that holds platform values (StoreKit, AVFoundation, WatchConnectivity) sits next to its owner. Watch, widget and Clip machines go in `Shared/` because those targets do not link the package; test them from the app test target. Done when the placement matches the target that compiles it.
4. **Write the machine.** Follow [SWIFT-SHAPE.md](SWIFT-SHAPE.md) for Swift or [TS-SHAPE.md](TS-SHAPE.md) for TypeScript. Done when the build passes with no `default:` in the machine and no flag stored beside the state.
5. **Wire the owner and the view.** The view reads computed properties of the state and sends events. Done when no view holds a Bool or optional that mirrors the state, and no Task handle sits beside it.
6. **Prove it.** Follow [PROVING.md](PROVING.md): table test, BFS with invariants, dead-end check, mutation check. Done when `swift test` is green and each mutant is caught.
7. **Pick the extra proof.** Purchase, entitlement and sync flows also get a TLA+ model: [PROVING.md](PROVING.md) says how.
8. **Record the rule.** The project's architecture doc (or AGENTS.md) carries a "State machines" section. Done when it names the placement rule and links the "not worth converting" list.

## Audit

Use this branch on an existing repo: find every implicit machine, convert it, raise UX, DX and AX, break nothing. Follow [AUDIT.md](AUDIT.md). It runs inventory, stacked PRs by machine, a re-audit until zero drift, and an umbrella issue for leftovers. Done when AUDIT.md's re-audit pass finds zero drift and the umbrella issue lists every leftover.

## Rules for both branches

1. A waiting state holds a token. A late reply for an old token is dropped, so no Task handle is stored beside the state.
2. Resume each continuation exactly once, on the transition that ends the wait.
3. Persisted data keeps its shape. Expose the state as a computed view over the stored fields (a `Status` over `inProgress` and `completions`), so no schema changes.
4. Every refusal has a way back. Failed tries count inside the state, and the count's limit leads to a help state that offers "Try again".
5. Start every worker with a fresh context window, never a fork of this conversation, and say "exhaustive" in its brief. A first pass without it keeps catch-alls and tasks beside the state.
6. Time and ordering belong to events: a countdown is an effect that later sends `.timedOut(token)`. Call the Skill tool with `thulolab-guardrails` for the blocked timing patterns and their replacements.

## Reference

- [SWIFT-SHAPE.md](SWIFT-SHAPE.md): the Swift shape, with a purchase flow that compiled and passed.
- [TS-SHAPE.md](TS-SHAPE.md): kind unions, ts-pattern, MachineStep.
- [PROVING.md](PROVING.md): BFS harness, invariants, mutation check, when to add TLA+.
- [TABLE-TEST.md](TABLE-TEST.md): the table test and the owner test for the purchase flow.
- [AUDIT.md](AUDIT.md): detection signals, inventory, stacked PRs, re-audit.