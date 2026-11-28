# TypeScript shape

The same machine shape as [SWIFT-SHAPE.md](SWIFT-SHAPE.md), for TypeScript and React Native. Every sample below was type-checked with `tsc --strict` and its tests run with Vitest on 2026-11-28 (TypeScript 7.0, ts-pattern 5.9).

## Parts

- **State**: a union discriminated by `kind`. Data valid in one state sits on that member.
- **Event**: a union discriminated by `type`.
- **Effect**: a union discriminated by `type`, returned as data. The owner runs it and feeds the result back as an event.
- **Transition**: `transition(state, event): MachineStep<S, Out>`, a pure function over `match([state, event] as const)` from ts-pattern, ending in `.exhaustive()`.
- **MachineStep**: an accepted step carries the next state and, when there is work to do, the effect. A refused step carries the same state and a reason. The caller logs it, and the screen never moves on an event its state does not take.
- **Refusals are rows**: each state lists the events it refuses with `P.union(...)`. A catch-all row would hide a missing case; with explicit rows, deleting one makes `tsc` fail with `NonExhaustiveError`.
- **Hook**: `useMachineState` keeps the latest state in a ref, so a rapid second event is judged against the state the first one left, even before React renders. Each event is logged under the machine's stable name.
- **Waits**: the lint rules from `thulolab-guardrails` block `useEffect`, `setTimeout`, `setInterval`, `any`, `as` assertions and non-null `!` (`as const` stays allowed). States, events and effects carry every wait.

## MachineStep

```ts
export type MachineStep<S, Out = never> =
  | { state: S; accepted: true; emit?: Out }
  | { state: S; accepted: false; reason: string };

export const accept = <S, Out = never>(state: S, emit?: Out): MachineStep<S, Out> =>
  emit === undefined ? { state, accepted: true } : { state, accepted: true, emit };

export const refuse = <S, Out = never>(state: S, reason: string): MachineStep<S, Out> => ({
  state,
  accepted: false,
  reason,
});

export const notHandled = <S extends { kind: string }, Out = never>(
  state: S,
  event: { type: string },
): MachineStep<S, Out> => refuse(state, `${event.type} is not handled in ${state.kind}`);
```

## The hook

```ts
import { useRef, useState } from "react";

import type { MachineStep } from "./machine-step";

export type StepLog = <S, E, Out>(name: string, from: S, event: E, step: MachineStep<S, Out>) => void;

export function useMachineState<S, E, Out>(
  name: string,
  initial: S | (() => S),
  transition: (state: S, event: E) => MachineStep<S, Out>,
  log: StepLog,
) {
  const [state, setState] = useState(initial);
  const latest = useRef(state);
  const send = (event: E) => {
    const from = latest.current;
    const step = transition(from, event);
    latest.current = step.state;
    setState(step.state);
    log(name, from, event, step);
    return step;
  };
  const peek = () => latest.current;
  return { state, send, peek };
}
```

## A machine: email code sign-in

Tries live inside the state, the third rejected code locks, and every resting state has a way back through `startOver`.

```ts
import { match, P } from "ts-pattern";

import { accept, type MachineStep, notHandled } from "./machine-step";

export const MAX_CODE_TRIES = 3;

export type SignIn =
  | { kind: "signedOut" }
  | { kind: "sending"; email: string }
  | { kind: "awaitingCode"; email: string; tries: number }
  | { kind: "verifying"; email: string; tries: number }
  | { kind: "locked"; email: string }
  | { kind: "signedIn"; email: string };

export type SignInEvent =
  | { type: "submitEmail"; email: string }
  | { type: "codeSent" }
  | { type: "sendFailed" }
  | { type: "submitCode"; code: string }
  | { type: "verified" }
  | { type: "codeRejected" }
  | { type: "startOver" };

export type SignInEffect =
  | { type: "sendCode"; email: string }
  | { type: "checkCode"; email: string; code: string };

type Step = MachineStep<SignIn, SignInEffect>;

export const initialSignIn = (): SignIn => ({ kind: "signedOut" });

export function signInTransition(state: SignIn, event: SignInEvent): Step {
  return match([state, event] as const)
    .returnType<Step>()
    .with([{ kind: "signedOut" }, { type: "submitEmail" }], ([, e]) =>
      accept({ kind: "sending", email: e.email }, { type: "sendCode", email: e.email }),
    )
    .with([{ kind: "sending" }, { type: "codeSent" }], ([s]) =>
      accept({ kind: "awaitingCode", email: s.email, tries: 0 }),
    )
    .with([{ kind: "sending" }, { type: "sendFailed" }], () => accept({ kind: "signedOut" }))
    .with([{ kind: "awaitingCode" }, { type: "submitCode" }], ([s, e]) =>
      accept(
        { kind: "verifying", email: s.email, tries: s.tries },
        { type: "checkCode", email: s.email, code: e.code },
      ),
    )
    .with([{ kind: "verifying" }, { type: "verified" }], ([s]) =>
      accept({ kind: "signedIn", email: s.email }),
    )
    .with([{ kind: "verifying" }, { type: "codeRejected" }], ([s]) =>
      accept(
        s.tries + 1 >= MAX_CODE_TRIES
          ? { kind: "locked", email: s.email }
          : { kind: "awaitingCode", email: s.email, tries: s.tries + 1 },
      ),
    )
    .with([{ kind: P.union("awaitingCode", "locked", "signedIn") }, { type: "startOver" }], () =>
      accept({ kind: "signedOut" }),
    )
    .with(
      [{ kind: "signedOut" }, { type: P.union("codeSent", "sendFailed", "submitCode", "verified", "codeRejected", "startOver") }],
      ([s, e]) => notHandled<SignIn, SignInEffect>(s, e),
    )
    .with(
      [{ kind: "sending" }, { type: P.union("submitEmail", "submitCode", "verified", "codeRejected", "startOver") }],
      ([s, e]) => notHandled<SignIn, SignInEffect>(s, e),
    )
    .with(
      [{ kind: "awaitingCode" }, { type: P.union("submitEmail", "codeSent", "sendFailed", "verified", "codeRejected") }],
      ([s, e]) => notHandled<SignIn, SignInEffect>(s, e),
    )
    .with(
      [{ kind: "verifying" }, { type: P.union("submitEmail", "codeSent", "sendFailed", "submitCode", "startOver") }],
      ([s, e]) => notHandled<SignIn, SignInEffect>(s, e),
    )
    .with(
      [{ kind: P.union("locked", "signedIn") }, { type: P.union("submitEmail", "codeSent", "sendFailed", "submitCode", "verified", "codeRejected") }],
      ([s, e]) => notHandled<SignIn, SignInEffect>(s, e),
    )
    .exhaustive();
}
```

## Tests

```ts
import { describe, expect, test } from "vitest";

import { initialSignIn, MAX_CODE_TRIES, type SignIn, type SignInEvent, signInTransition } from "./sign-in-machine";

const refused: Array<[SignIn, SignInEvent]> = [
  [{ kind: "signedOut" }, { type: "verified" }],
  [{ kind: "sending", email: "a@b.c" }, { type: "submitCode", code: "1" }],
  [{ kind: "signedIn", email: "a@b.c" }, { type: "submitEmail", email: "x@y.z" }],
];

describe("sign-in machine", () => {
  test.each(refused)("in %o, %o is refused and the state stays", (state, event) => {
    const step = signInTransition(state, event);
    expect(step.accepted).toBe(false);
    expect(step.state).toBe(state);
  });

  test("the third rejected code locks the account", () => {
    let state: SignIn = { kind: "awaitingCode", email: "a@b.c", tries: 0 };
    for (let attempt = 0; attempt < MAX_CODE_TRIES; attempt++) {
      state = signInTransition(state, { type: "submitCode", code: "0" }).state;
      state = signInTransition(state, { type: "codeRejected" }).state;
    }
    expect(state).toEqual({ kind: "locked", email: "a@b.c" });
  });

  test("submitting an email asks for a code as an effect, not a call", () => {
    const step = signInTransition(initialSignIn(), { type: "submitEmail", email: "a@b.c" });
    expect(step).toEqual({
      state: { kind: "sending", email: "a@b.c" },
      accepted: true,
      emit: { type: "sendCode", email: "a@b.c" },
    });
  });
});
```

Pair these with a test that lists every accepted transition by name.

## Proof in TypeScript

Run the three checks from [PROVING.md](PROVING.md) over the transition: a table over every state kind and event type, a walk of the reachable states from `initial` with invariants, and a mutated transition the walk must reject. Port the walk from the Swift harness and keep it beside the machine's tests.
