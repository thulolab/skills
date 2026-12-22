import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { MANUAL_GROUPS as SEO_MANUAL_GROUPS } from "./seo/coverage.ts";
import type { Pair } from "./content-types.ts";

export const MANUAL_GROUPS: Record<string, [number, string]> = Object.fromEntries(Object.entries(SEO_MANUAL_GROUPS).map(([name, g]) => [name, [g.days, g.what]]));

export type Baseline = Record<string, Record<string, number>>;
type Finding = [rule: string, where: string, message: string];

export function readJson<T>(path: string, fallback: T): T {
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) as T : fallback;
}

export function serialize(baseline: Baseline): string {
  const lines = ["{"];
  const rules = Object.keys(baseline).sort();
  rules.forEach((rule, i) => {
    lines.push(" " + JSON.stringify(rule) + ": {");
    const places = Object.keys(baseline[rule]).sort();
    places.forEach((place, j) => {
      lines.push("  " + JSON.stringify(place) + ": " + baseline[rule][place] + (j < places.length - 1 ? "," : ""));
    });
    lines.push(" }" + (i < rules.length - 1 ? "," : ""));
  });
  lines.push("}");
  return lines.join("\n") + "\n";
}

export function counts(findings: Finding[]): Baseline {
  const table: Baseline = {};
  for (const [rule, where] of findings) {
    table[rule] ??= {};
    table[rule][where] = (table[rule][where] ?? 0) + 1;
  }
  return table;
}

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
    if (messages.length > allowed) {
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
      const actual = grouped.get(rule + "\0" + where)?.length ?? 0;
      if (actual < allowed) stale.push([rule, "seo/baseline.json", where + " fails " + rule + " " + actual + " time(s), the baseline allows " + allowed + ". Lower it with --prune-baseline; the file only shrinks."]);
    }
  }
  return { errors, stale, tolerated };
}

export function writeBaseline(path: string, findings: Finding[], elsewhere: Baseline = {}): number {
  const table = counts(findings);
  writeFileSync(path, serialize({ ...elsewhere, ...table }));
  return Object.values(table).reduce((sum, places) => sum + Object.values(places).reduce((a, b) => a + b, 0), 0);
}

export function pruneBaseline(path: string, baseline: Baseline, findings: Finding[], elsewhere: Baseline = {}, held: Set<string> = new Set()): number {
  const table = counts(findings);
  const pruned: Baseline = { ...elsewhere };
  for (const [rule, places] of Object.entries(baseline)) {
    if (rule in elsewhere) continue;
    for (const [where, allowed] of Object.entries(places)) {
      const actual = held.has(where) ? allowed : Math.min(allowed, table[rule]?.[where] ?? 0);
      if (actual) {
        pruned[rule] ??= {};
        pruned[rule][where] = actual;
      }
    }
  }
  writeFileSync(path, serialize(pruned));
  const total = (b: Baseline) => Object.values(b).reduce((sum, places) => sum + Object.values(places).reduce((a, b) => a + b, 0), 0);
  return total(baseline) - total(pruned);
}

export function baselineGrowth(repo: string, ref: string, current: Baseline, file = "website/seo/baseline.json"): string[] {
  let stdout = "";
  try {
    stdout = execFileSync("git", ["show", ref + ":" + file], { cwd: repo, encoding: "utf8" });
  } catch {
    return [];
  }
  const before = JSON.parse(stdout) as Baseline;
  const grown: string[] = [];
  for (const [rule, places] of Object.entries(current)) {
    for (const [where, allowed] of Object.entries(places)) {
      const old = before[rule]?.[where] ?? 0;
      if (allowed > old) grown.push(rule + " " + where + " " + old + " -> " + allowed);
    }
  }
  return grown;
}

function isoOf(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

function validIso(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function dayNumber(value: string): number {
  return Math.floor(new Date(value + "T00:00:00Z").getTime() / 86400000);
}

export function manualFindings(attestations: Record<string, any>, todayInput: unknown): [severity: string, message: string][] {
  const out: [string, string][] = [];
  const today = isoOf(todayInput);
  const graceText = attestations._graceUntil;
  let grace: string | null = null;
  if (graceText !== undefined && graceText !== null) {
    if (typeof graceText !== "string" || !validIso(graceText)) return [["error", '_graceUntil "' + graceText + '" is not YYYY-MM-DD.']];
    grace = graceText;
  }
  for (const name of Object.keys(attestations)) {
    if (!name.startsWith("_") && !(name in MANUAL_GROUPS)) {
      out.push(["error", '"' + name + '" is not a manual group. Groups: ' + Object.keys(MANUAL_GROUPS).join(", ") + "."]);
    }
  }
  for (const [name, [days, what]] of Object.entries(MANUAL_GROUPS)) {
    const entry = attestations[name] ?? {};
    const how = "Do it (" + what + '), then record "' + name + '": {"checked": "YYYY-MM-DD", "by": "name", "note": "where the result is"}.';
    if (!entry.checked) {
      const soft = grace !== null && today <= grace;
      out.push([soft ? "warn" : "error", "manual task " + name + " was never recorded" + (soft ? " (allowed until " + grace + ")" : "") + ". " + how]);
      continue;
    }
    if (typeof entry.checked !== "string" || !validIso(entry.checked)) {
      out.push(["error", name + ': checked "' + entry.checked + '" is not YYYY-MM-DD.']);
      continue;
    }
    const age = dayNumber(today) - dayNumber(entry.checked);
    if (age < -1) out.push(["error", name + ": checked " + entry.checked + " is in the future."]);
    else if (!String(entry.by ?? "").trim()) out.push(["error", name + ': has a date but no "by": who did it?']);
    else if (age > days) out.push(["error", name + ": last done " + entry.checked + ", " + age + " days ago; it repeats every " + days + " days. " + how]);
  }
  return out;
}

export { readFileSync };
