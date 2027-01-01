import { existsSync, readFileSync } from "node:fs";
import { faultOf, foundIn, without, type Allowed, type Table } from "./baseline.ts";

const FILE = "seo/content-baseline.json";

export type Baseline = Table<Allowed>;
export type Finding = [rule: string, where: string, message: string];

export function readJson<T>(path: string, fallback: T): T {
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) as T : fallback;
}

export const tableOf = (findings: Finding[]): Table<string[]> => foundIn(findings.map(([rule, where, message]) => ({ rule, where, message })));

export function judge(findings: Finding[], baseline: Baseline, ran: Set<string> | string[], scope: Set<string> | null = null, held: Set<string> = new Set()) {
  const ranSet = ran instanceof Set ? ran : new Set(ran);
  const grouped = new Map<string, string[]>();
  for (const [rule, where, message] of findings) {
    const key = rule + "\0" + where;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(message);
  }
  const errors: Finding[] = [], stale: Finding[] = [];
  let tolerated = 0;
  const keys = [...grouped.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  for (const key of keys) {
    const [rule, where] = key.split("\0");
    if (scope && !scope.has(where)) continue;
    const messages = grouped.get(key)!;
    const allowed = baseline[rule]?.[where] ?? 0;
    if (typeof allowed !== "number") {
      const added = without(messages.map(faultOf), allowed);
      for (const message of messages) {
        const i = added.indexOf(faultOf(message));
        if (i === -1) { tolerated++; continue; }
        added.splice(i, 1);
        errors.push([rule, where, message]);
      }
    } else if (messages.length > allowed) {
      const note = allowed ? " (" + messages.length + " found, the baseline allows " + allowed + ")" : "";
      messages.forEach((message, i) => errors.push([rule, where, message + (i === 0 ? note : "")]));
    } else {
      tolerated += messages.length;
    }
  }
  for (const rule of Object.keys(baseline).sort()) {
    if (!ranSet.has(rule)) continue;
    for (const where of Object.keys(baseline[rule]).sort()) {
      if (held.has(where) || (scope && !scope.has(where))) continue;
      const allowed = baseline[rule][where];
      const messages = grouped.get(rule + "\0" + where) ?? [];
      if (typeof allowed !== "number") {
        for (const fault of without(allowed, messages.map(faultOf))) stale.push([rule, FILE, where + ' no longer fails "' + fault + '". Delete it with --prune-baseline; the file only shrinks.']);
        continue;
      }
      const actual = messages.length;
      if (actual < allowed) stale.push([rule, FILE, where + " fails " + rule + " " + actual + " time(s), the baseline allows " + allowed + ". Lower it with --prune-baseline; the file only shrinks."]);
    }
  }
  return { errors, stale, tolerated };
}
