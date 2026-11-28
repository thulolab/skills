# TypeScript bans

Checked by ESLint with `assets/eslint.config.mjs`, plus ast-grep for comments. The check runs ESLint only when the repo has an ESLint flat config. Each section is named by the id the check prints. The index is in [SKILL.md](SKILL.md).

Install into the repo: copy `assets/eslint.config.mjs` to the repo root and add the dev dependencies pinned in `tests/eslint-deps.json` (`eslint`, `typescript`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-you-might-not-need-an-effect`). The config sets `noInlineConfig`, so an `eslint-disable` comment does nothing. Samples tagged `ts` and `tsx` pass; samples tagged `ts-banned` and `tsx-banned` fail.

The config ignores `dist`, `build`, `.expo`, `ios`, `android` and `node_modules`. The check exits 2 if ESLint returns no result for any other TypeScript file, so a clean report always means the file was linted. Not scanned: JavaScript files. Barrel and effect rules apply to `.ts`, `.tsx`, `.mts` and `.cts`.

## no-use-effect

Why: effects derive state, chain updates and duplicate event logic. Source: react.dev "You Might Not Need an Effect". The selector bans `useEffect`, `useLayoutEffect` and `useInsertionEffect`, called bare or as `React.useEffect`. There is no allowlisted wrapper hook and no inline escape. Syncing with an external system goes through `useSyncExternalStore` or a library hook.

```tsx-banned
export function List({ items }: { items: string[] }) {
  const [filtered, setFiltered] = useState<string[]>([]);
  useEffect(() => {
    setFiltered(items.filter(Boolean));
  }, [items]);
  return <p>{filtered.length}</p>;
}
```

Derive in render.

```tsx
export function List({ items }: { items: string[] }) {
  const filtered = items.filter(Boolean);
  return <p>{filtered.length}</p>;
}
```

Do work in the event handler that caused it.

```tsx
export function SaveButton({ onSave }: { onSave: () => Promise<void> }) {
  return <button onClick={() => void onSave()}>Save</button>;
}
```

Subscribe to an external store.

```ts
import { useSyncExternalStore } from 'react';

export function useOnline(subscribe: (notify: () => void) => () => void, getSnapshot: () => boolean) {
  return useSyncExternalStore(subscribe, getSnapshot);
}
```

Reset state by changing `key`, fetch through a data hook such as React Query.

## you-might-not-need-an-effect

The plugin `eslint-plugin-react-you-might-not-need-an-effect` is the second net. It reports nine shapes: derived state, chained state updates, event logic in an effect, adjusting state on a prop change, resetting all state on a prop change, passing live state or data to the parent, subscribing to an external store, and initialising state. Each message maps to a section of the react.dev page. With `no-use-effect` on, a hit here means the file already has an effect to remove; the fix is the replacement under `no-use-effect`.

## react-hooks

`react-hooks/rules-of-hooks` and `react-hooks/exhaustive-deps` run as errors. Fix the dependency list, or remove the hook that needs it.

```tsx
import { useMemo } from 'react';

export function Total({ prices }: { prices: number[] }) {
  const total = useMemo(() => prices.reduce((sum, price) => sum + price, 0), [prices]);
  return <p>{total}</p>;
}
```

## no-timers

Why: `setTimeout` and `setInterval`, bare or on `window` and `globalThis`, sequence the UI by wall time and leak when the screen unmounts.

```ts-banned
export function hideLater(hide: () => void) {
  setTimeout(hide, 300);
}
```

Run the next step from the animation completion callback or from an event.

```ts
import { runOnJS, withTiming } from 'react-native-reanimated';

export function fadeOut(opacity: { value: number }, onDone: () => void) {
  opacity.value = withTiming(0, { duration: 300 }, (finished) => {
    if (finished) runOnJS(onDone)();
  });
}
```

Check the Reanimated version in the repo before copying: the callback shape is documented per release.

## no-barrel-files

Why: re-export barrels create import cycles and slow bundling. `export *` is banned in every file. `export { x } from` is banned in `index.ts` and `index.tsx`. Import from the defining module.

```ts-banned
export * from './format';
```

```ts
import { formatPrice } from '../money/format';

export const label = formatPrice(1200);
```

When splitting a file, update the callers to the new module. Do not leave a re-export shim at the old path (see [FILE-BUDGET.md](FILE-BUDGET.md#split-recipe)).

## no-explicit-any

Why: `any` switches the type checker off for everything it touches.

```ts-banned
export const parse = (input: string): any => JSON.parse(input);
```

Use `unknown` and narrow it.

```ts
export const parse = (input: string): unknown => JSON.parse(input);

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
```

## no-type-assertions

Why: `as T` and `<T>x` tell the compiler something it cannot check. The rule is `consistent-type-assertions` with `assertionStyle: never`. `as const` stays legal.

```ts-banned
export const user = JSON.parse('{"id":1}') as { id: number };
```

Parse at the boundary, or write a type guard.

```ts
type User = { id: number };

export const isUser = (value: unknown): value is User =>
  typeof value === 'object' && value !== null && 'id' in value;

export const defaults = { id: 0 } satisfies User;
```

## no-non-null-assertion

Why: `x!` crashes where an absent value could be handled.

```ts-banned
export const first = (items: string[]) => items[0]!;
```

```ts
export const first = (items: string[]) => items[0] ?? '';
```

## no-console

Why: `console` calls ship noise with no level and no destination.

```ts-banned
export const report = (message: string) => console.log(message);
```

Send it through the app logger module so release builds can route it.

```ts
import { logger } from './logger';

export const report = (message: string) => logger.error(message);
```

## no-bool-use-state

Severity: warning, a reviewer standard (the rule is a syntactic proxy and was not scanned against a TypeScript corpus in this pass). Why: a second boolean `useState` in one component often encodes a phase.

```tsx-banned
export function Panel() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return <button onClick={() => { setOpen(!open); setBusy(!busy); }}>Toggle</button>;
}
```

Use one state of a union whose members carry their data, and match it exhaustively. `ts-pattern` with `.exhaustive()` gives the compile error when a member is missing.

```tsx
import { useState } from 'react';
import { match } from 'ts-pattern';

type Phase = { kind: 'idle' } | { kind: 'saving'; startedAt: number } | { kind: 'failed'; reason: string };

export function Panel() {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const label = match(phase)
    .with({ kind: 'idle' }, () => 'Save')
    .with({ kind: 'saving' }, () => 'Saving')
    .with({ kind: 'failed' }, ({ reason }) => reason)
    .exhaustive();
  return <button onClick={() => setPhase({ kind: 'saving', startedAt: 0 })}>{label}</button>;
}
```

Call the Skill tool with `thulolab-state-machines` for the reducer form.
