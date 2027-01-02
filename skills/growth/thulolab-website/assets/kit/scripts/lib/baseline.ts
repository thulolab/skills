import { kindOf } from "./seo/kind.ts";

export type Allowed = number | string[];
export type Table<T> = Record<string, Record<string, T>>;
export type Versions = Record<string, number>;
export type Open = { rule: string; kind: string; page: string | null };
export type Debt = { adopted: Versions; places: Table<Allowed>; open: Open[] };
export type Run = { complete: boolean; crashed: boolean; found: Table<string[]>; held: string[] };
export type Rule = "AdoptionKept" | "RulesClosed" | "OpenKept" | "FaultsNamed" | "NothingGained";
export type Unnamed = { rule: string; page: string; known: number; found: number; held: boolean; adopted: boolean };
export type Problem = { rule: Rule; message: string };
export type Finding = { rule: string; where: string; message: string };

const PROTECTED = /<(?:"[^"]*"|[^>"])*>|"[^"]*"|\u201c[^\u201d]*\u201d|https?:\/\/\S+|(?<=^|[\s(])\/[\w\-./%@]+|\d+(?:\.\d+)?/g;
const has = (table: object, key: string): boolean => Object.hasOwn(table, key);
const size = (allowed: Allowed): number => (typeof allowed === "number" ? allowed : allowed.length);
const at = <T>(table: Table<T>, rule: string, page: string): T | undefined => (has(table, rule) && has(table[rule], page) ? table[rule][page] : undefined);

export const WRITE = '--write-baseline --by "<name>"';
export const empty = (): Debt => ({ adopted: {}, places: {}, open: [] });
export const pageOf = (where: string): string => where.replace(/(\/_astro\/[^"\s]*?)\.[\w-]{8}(?:_[\w-]+)?(\.\w+)/g, "$1.HASH$2");
export const faultOf = (message: string): string => pageOf(message).replace(PROTECTED, (part) => (/^\d/.test(part) ? "N" : part));
export const isCrash = (message: string): boolean => message.startsWith("rule crashed: ");

export function spread<T>(places: Table<T>): { rule: string; page: string; value: T }[] {
  return Object.entries(places).flatMap(([rule, pages]) => Object.entries(pages).map(([page, value]) => ({ rule, page, value })));
}

function gather<T>(items: { rule: string; page: string; value: T }[]): Table<T> {
  const table: Table<T> = Object.create(null);
  for (const { rule, page, value } of items) (table[rule] ??= Object.create(null))[page] = value;
  return table;
}

export function foundIn(findings: Finding[]): Table<string[]> {
  const table: Table<string[]> = Object.create(null);
  for (const f of findings) ((table[f.rule] ??= Object.create(null))[pageOf(f.where)] ??= []).push(faultOf(f.message));
  return table;
}

function matched(texts: string[], known: string[]): boolean[] {
  const left = new Map<string, number>();
  for (const text of known) left.set(text, (left.get(text) ?? 0) + 1);
  return texts.map((text) => {
    const n = left.get(text) ?? 0;
    left.set(text, n - 1);
    return n > 0;
  });
}

export function shared(texts: string[], known: string[]): string[] {
  const hit = matched(texts, known);
  return texts.filter((_, i) => hit[i]);
}

export function without(texts: string[], known: string[]): string[] {
  const hit = matched(texts, known);
  return texts.filter((_, i) => !hit[i]);
}

const live = (debt: Debt, versions: Versions, rule: string): boolean => has(versions, rule) && (!has(debt.adopted, rule) || debt.adopted[rule] === versions[rule]);

export const livePlaces = (debt: Debt, versions: Versions): Table<Allowed> => Object.fromEntries(Object.entries(debt.places).filter(([rule]) => !has(versions, rule) || live(debt, versions, rule)));

export function tolerated(debt: Debt, versions: Versions, rule: string, page: string, texts: string[]): string[] {
  const allowed = live(debt, versions, rule) ? at(debt.places, rule, page) : undefined;
  return allowed === undefined || typeof allowed === "number" ? [] : shared(texts, allowed);
}

export const counts = (debt: Debt): { rule: string; page: string; value: Allowed }[] => spread(debt.places).filter(({ value }) => typeof value === "number");

export function isOlder(debt: Debt): boolean {
  return !Object.keys(debt.adopted).length && (spread(debt.places).length > 0 || debt.open.length > 0);
}

const sameOpen = (a: Open, b: Open): boolean => a.rule === b.rule && a.kind === b.kind && a.page === b.page;
const opens = (debt: Debt, rule: string, page: string, text: string): boolean => debt.open.some((o) => o.rule === rule && o.kind === kindOf(text) && (o.page === null || o.page === page));

function gained(before: Debt, rule: string, page: string, now: string[]): string[] {
  const known = at(before.places, rule, page);
  if (typeof known === "number") return now.length <= known ? [] : [`${now.length} where ${known} were known`];
  if (known) return without(now, known);
  return isOlder(before) ? now.filter((text) => !opens(before, rule, page, text)) : now;
}

function fresh(before: Debt, after: Debt, versions: Versions, rule: string): boolean {
  if (!has(versions, rule) || !has(after.adopted, rule) || after.adopted[rule] !== versions[rule]) return false;
  return has(before.adopted, rule) ? before.adopted[rule] < versions[rule] : !isOlder(before);
}

export function growth(before: Debt, after: Debt, versions: Versions): Problem[] {
  const out: Problem[] = [];
  const say = (rule: Rule, message: string) => out.push({ rule, message });
  for (const [rule, version] of Object.entries(before.adopted)) {
    const now = has(after.adopted, rule) ? after.adopted[rule] : undefined;
    if (now !== version && !(now !== undefined && now === versions[rule] && version < now)) say("AdoptionKept", `${rule} was adopted at version ${version} and now says ${now ?? "nothing"}`);
  }
  for (const [rule, version] of Object.entries(after.adopted)) {
    if (!has(before.adopted, rule) && !(has(versions, rule) && versions[rule] === version)) say("AdoptionKept", `${rule} is adopted at version ${version}, which this kit does not have`);
  }
  if (isOlder(before) && !isOlder(after)) for (const rule of Object.keys(versions)) if (!has(after.adopted, rule)) say("RulesClosed", `${rule} is not adopted, so its known gaps could start again`);
  for (const o of after.open) if (!before.open.some((b) => sameOpen(o, b))) say("OpenKept", `${o.rule} "${o.kind}" ${o.page ?? "on every page"}`);
  for (const { rule, page, value } of counts(after)) say("FaultsNamed", `${rule} ${page}: a count of ${value} without the faults`);
  for (const { rule, page, value } of spread(after.places)) {
    if (typeof value !== "number" && !fresh(before, after, versions, rule)) for (const text of gained(before, rule, page, value)) say("NothingGained", `${rule} ${page}: ${text}`);
  }
  return out;
}

const standing = (debt: Debt, versions: Versions, rule: string): boolean => !has(versions, rule) || (has(debt.adopted, rule) && debt.adopted[rule] >= versions[rule]);

export function unnamed(debt: Debt, versions: Versions, run: Run): Unnamed[] {
  const old = isOlder(debt), held = new Set(run.held);
  return counts(debt).filter(({ rule }) => has(versions, rule)).map(({ rule, page, value }) => ({
    rule, page, known: size(value), found: at(run.found, rule, page)?.length ?? 0, held: old && held.has(page), adopted: standing(debt, versions, rule),
  })).filter((one) => one.adopted || one.held || (old && one.found > one.known));
}

export function adopt(debt: Debt, versions: Versions, run: Run): Debt | null {
  if (!run.complete || run.crashed || unnamed(debt, versions, run).length) return null;
  const old = isOlder(debt), held = new Set(run.held);
  const value = (rule: string, page: string): Allowed => {
    const known = at(debt.places, rule, page), found = at(run.found, rule, page) ?? [];
    if (standing(debt, versions, rule)) return typeof known === "number" ? [] : known ?? [];
    if (!old) return found;
    if (known === undefined) return found.filter((text) => opens(debt, rule, page, text));
    if (held.has(page)) return known;
    return typeof known === "number" ? found : shared(found, known);
  };
  const keys = gather([...spread<unknown>(debt.places), ...spread<unknown>(run.found)]);
  const adopted: Versions = { ...debt.adopted };
  for (const rule of Object.keys(versions)) if (!standing(debt, versions, rule)) adopted[rule] = versions[rule];
  return { adopted, places: gather(spread(keys).map(({ rule, page }) => ({ rule, page, value: value(rule, page) })).filter((p) => size(p.value) > 0)), open: [] };
}

export function prune(debt: Debt, versions: Versions, run: Run): Debt | null {
  if (!run.complete || run.crashed || counts(debt).length) return null;
  const held = new Set(run.held);
  const places = spread(debt.places).map(({ rule, page, value }) => {
    if (!has(versions, rule) || held.has(page) || typeof value === "number") return { rule, page, value };
    return { rule, page, value: shared(at(run.found, rule, page) ?? [], value) };
  });
  return { ...debt, places: gather(places.filter((p) => size(p.value) > 0)) };
}
