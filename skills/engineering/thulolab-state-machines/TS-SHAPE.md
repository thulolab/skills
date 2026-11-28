# TypeScript shape

The shape from the rayu.ai onboarding machines (`apps/native/src/features/onboarding/machines/`). The samples below are those files without their comments, trimmed to the parts that carry the shape. They were not compiled here. Check them against the repo's current files before copying.

## Parts

- **State**: a union discriminated by `kind`. Data valid in one state sits on that member.
- **Event**: a union discriminated by `type`.
- **Transition**: `transition(state, event): MachineStep<S>`, a pure function over `match([state, event] as const)` from ts-pattern, ending in `.exhaustive()`.
- **MachineStep**: an accepted step carries the next state and, when the stage ends, the event it hands up. A refused step carries the same state and a reason. The caller logs it and the screen never moves on an event its state does not take.
- **Hook**: `useMachineState` keeps the latest state in a ref so a rapid second event is judged against the state the first one left, even before React renders. Each event logs `machine.transition` or `machine.refused` under the machine's stable name.
- **Effects**: return them as data (`emit`, or a list) and run them in the owner. The lint rules from `thulolab-guardrails` block `useEffect`, `setTimeout`, `setInterval`, `any`, `as` assertions and non-null `!` in these files (`as const` stays allowed, so `match([state, event] as const)` passes), so state, events and effects carry every wait.

## MachineStep

```ts
import type { PhoneOnboardingEvent } from "../onboarding-stage-screen";

export type MachineStep<S> =
  | { state: S; accepted: true; emit?: PhoneOnboardingEvent }
  | { state: S; accepted: false; reason: string };

export const accept = <S>(state: S, emit?: PhoneOnboardingEvent): MachineStep<S> =>
  emit ? { state, accepted: true, emit } : { state, accepted: true };

export const refuse = <S>(state: S, reason: string): MachineStep<S> => ({
  state,
  accepted: false,
  reason,
});

export const notHandled = <S extends { kind: string }>(
  state: S,
  event: { type: string },
): MachineStep<S> => refuse(state, `${event.type} is not handled in ${state.kind}`);
```

## The hook

```ts
import { useRef, useState } from "react";

import type { MachineStep } from "./machine-step";

import { logMachineStep } from "../onboarding-log";

export function useMachineState<S, E>(
  name: string,
  initial: S | (() => S),
  transition: (state: S, event: E) => MachineStep<S>,
) {
  const [state, setState] = useState(initial);
  const latest = useRef(state);
  const send = (event: E) => {
    const from = latest.current;
    const step = transition(from, event);
    latest.current = step.state;
    setState(step.state);
    logMachineStep(name, from, event, step);
    return step;
  };
  const peek = () => latest.current;
  return { state, send, peek };
}
```

## A machine

```ts
import { match } from "ts-pattern";

import { accept, type MachineStep, notHandled } from "./machine-step";

export type DoneState = { kind: "welcome" } | { kind: "home" };

export type DoneEvent = { type: "tap" };

export const initialDone = (): DoneState => ({ kind: "welcome" });

export function doneTransition(state: DoneState, event: DoneEvent): MachineStep<DoneState> {
  return match([state, event] as const)
    .returnType<MachineStep<DoneState>>()
    .with([{ kind: "welcome" }, { type: "tap" }], () =>
      accept({ kind: "home" }, { type: "finished" }),
    )
    .with([{ kind: "home" }, { type: "tap" }], () => notHandled(state, event))
    .exhaustive();
}
```

## A machine with tries and a way back

The scale-pairing machine counts failed tries inside the state and sends the third in a row to a help state. The help state has its own exit, so a refusal always has a way back.

```ts
export const SCALE_PAIR_MAX_TRIES = 3;

type ScalePairPhase =
  | { kind: "place" }
  | { kind: "picking" }
  | { kind: "connecting" }
  | { kind: "connected" }
  | { kind: "closed" }
  | { kind: "nothing_found" }
  | { kind: "lost"; unreached?: true }
  | { kind: "reinstall" }
  | { kind: "help" };

export type ScalePair = ScalePairPhase & { tries: number };

export type ScalePairEvent =
  | { type: "tap" }
  | { type: "sheet"; outcome: "approved" | "cancelled" | "failed" | "restricted" }
  | { type: "connected" }
  | { type: "lost"; unreached: boolean }
  | { type: "get_help" }
  | { type: "skip"; appEnv: string | undefined };

export const initialScalePair = (): ScalePair => ({ kind: "place", tries: 0 });

function failed(tries: number, to: ScalePairPhase): ScalePair {
  const next = tries + 1;
  return next >= SCALE_PAIR_MAX_TRIES ? { kind: "help", tries: next } : { ...to, tries: next };
}
```

## The refusal table test

Every event a state has no row for returns the same state back with a reason.

```ts
const refused: Array<[DoneState, DoneEvent]> = [[{ kind: "home" }, { type: "tap" }]];

test.each(refused)("in %o, %o is refused and the state stays", (state, event) => {
  const step = doneTransition(state, event);
  expect(step.accepted).toBe(false);
  expect(step.state).toBe(state);
  expect(step).toHaveProperty("reason", "tap is not handled in home");
});
```

Pair it with a test that lists every accepted transition by name, and one that fails when a state kind or event type has no row in either list.

## Proof in TypeScript

Run the three checks from [PROVING.md](PROVING.md) over `transition`: a table over every state kind and event type, a walk of the reachable states from `initial` with invariants, and a mutated transition the walk must reject. Write the walk from the Swift harness and keep it in the same `__tests__` folder as the machine.