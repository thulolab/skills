export const HORIZON = 3650;

export type Slot = number | "queue" | null;
export type Article = { file: string; path: string; others: string[]; slot: Slot };
export type Move = { action: "schedule"; from: number } | { action: "shift"; from: number; days: number };
export type Request = { articles: Article[]; routes: string[]; perDay: number; perWeek: number; today: number };
export type Entry = { file: string; path: string; day: number };
export type Rule = "LimitsPositive" | "PagesDistinct" | "MoveValid" | "AlternatesAgree" | "AlternatesKnown" | "EachOnce" | "DaysRight" | "Together" | "OrderKept" | "DayLimit" | "WeekLimit";
export type Refusal = { rule: Rule | "GroupTooLarge" | "NoRoom"; pages: string[]; day?: number };

type Dated = { names: string; path: string; day: number };

export const weekOf = (day: number): number => Math.floor((day - 1) / 7);
const names = (a: Article): string[] => [...new Set([a.path, ...a.others])].sort();
const nameKey = (a: Article): string => JSON.stringify(names(a));
const first = (m: Move): number => (m.action === "shift" && m.days < 0 ? m.from + m.days : m.from);
const chosen = (m: Move, a: Article): boolean => (m.action === "schedule" ? a.slot === "queue" : typeof a.slot === "number" && a.slot >= m.from);
const scoped = (m: Move, a: Article): boolean => chosen(m, a) || (typeof a.slot === "number" && weekOf(a.slot) >= weekOf(first(m)));
export const picked = (m: Move, articles: Article[]): Article[] => articles.filter((a) => chosen(m, a));
const standing = (m: Move, articles: Article[]): Dated[] => articles.flatMap((a) => (typeof a.slot === "number" && !chosen(m, a) ? [{ names: nameKey(a), path: a.path, day: a.slot }] : []));
const isLimit = (value: unknown): boolean => value === Infinity || (Number.isInteger(value) && (value as number) >= 1);

function repeated(values: string[]): string | undefined {
  const seen = new Set<string>();
  return values.find((value) => seen.size === seen.add(value).size);
}

export function inputFault(q: Request, m: Move): Refusal | null {
  if (!isLimit(q.perDay) || !isLimit(q.perWeek)) return { rule: "LimitsPositive", pages: [] };
  const twice = repeated(q.articles.map((a) => a.file)) ?? repeated(q.articles.map((a) => a.path));
  if (twice !== undefined) return { rule: "PagesDistinct", pages: [twice] };
  if (!(first(m) > q.today) || !Number.isInteger(m.from) || (m.action === "shift" && !(Number.isInteger(m.days) && m.days !== 0 && Math.abs(m.days) <= HORIZON))) return { rule: "MoveValid", pages: [], day: first(m) };
  const byPath = new Map(q.articles.map((a) => [a.path, a]));
  for (const a of q.articles) {
    const other = names(a).map((name) => byPath.get(name)).find((b) => b && (scoped(m, a) || scoped(m, b)) && nameKey(a) !== nameKey(b));
    if (other) return { rule: "AlternatesAgree", pages: [a.path, other.path] };
  }
  const routes = new Set(q.routes);
  for (const a of picked(m, q.articles)) {
    const lost = names(a).find((name) => !byPath.has(name) && !routes.has(name));
    if (lost !== undefined) return { rule: "AlternatesKnown", pages: [a.path, lost] };
  }
  return null;
}

class Calendar {
  days = new Map<number, string[]>();
  weeks = new Map<number, Map<string, string>>();
  constructor(dated: Dated[]) { for (const one of dated) this.add(one); }

  add({ names: key, path, day }: Dated): void {
    this.days.set(day, [...(this.days.get(day) ?? []), path]);
    const week = this.weeks.get(weekOf(day)) ?? new Map<string, string>();
    if (!week.has(key)) week.set(key, path);
    this.weeks.set(weekOf(day), week);
  }

  fits(key: string, size: number, day: number, q: Request): boolean {
    const week = this.weeks.get(weekOf(day));
    return (this.days.get(day)?.length ?? 0) + size <= q.perDay && ((week?.has(key) ?? false) || (week?.size ?? 0) < q.perWeek);
  }
}

export function judge(q: Request, m: Move, entries: Entry[]): Refusal | null {
  const wrong = inputFault(q, m);
  if (wrong) return wrong;
  const moved = picked(m, q.articles);
  const astray = Array.from({ length: Math.max(moved.length, entries.length) }, (_, i) => i).find((i) => !moved[i] || !entries[i] || moved[i].file !== entries[i].file || moved[i].path !== entries[i].path);
  if (astray !== undefined) return { rule: "EachOnce", pages: [(moved[astray] ?? entries[astray]).path] };
  const offDay = moved.findIndex((a, i) => (m.action === "schedule" ? !(Number.isInteger(entries[i].day) && entries[i].day >= m.from && entries[i].day < m.from + HORIZON) : entries[i].day !== (a.slot as number) + m.days));
  if (offDay >= 0) return { rule: "DaysRight", pages: [moved[offDay].path], day: entries[offDay].day };
  const before = standing(m, q.articles), landed = moved.map((a, i) => ({ names: nameKey(a), path: a.path, day: entries[i].day }));
  if (m.action === "schedule") {
    const groupDay = new Map<string, Dated>();
    for (const one of landed) if (!groupDay.has(one.names)) groupDay.set(one.names, one);
    const apart = [...landed, ...before].find((one) => one.day >= m.from && groupDay.has(one.names) && groupDay.get(one.names)!.day !== one.day);
    if (apart) return { rule: "Together", pages: [groupDay.get(apart.names)!.path, apart.path], day: apart.day };
  } else {
    const latest = before.reduce<Dated | undefined>((top, one) => (!top || one.day > top.day ? one : top), undefined);
    const passing = latest && landed.find((one) => one.day < latest.day);
    if (latest && passing) return { rule: "OrderKept", pages: [passing.path, latest.path], day: latest.day };
  }
  const calendar = new Calendar([...before, ...landed]);
  const fullDay = [...calendar.days].find(([day, pages]) => day >= first(m) && pages.length > q.perDay);
  if (fullDay) return { rule: "DayLimit", pages: fullDay[1], day: fullDay[0] };
  const fullWeek = [...calendar.weeks].find(([week, groups]) => week >= weekOf(first(m)) && groups.size > q.perWeek);
  if (fullWeek) return { rule: "WeekLimit", pages: [...fullWeek[1].values()], day: fullWeek[0] * 7 + 1 };
  return null;
}

export function propose(q: Request, from: number): { entries: Entry[] } | { refusal: Refusal } {
  const m: Move = { action: "schedule", from };
  const wrong = inputFault(q, m);
  if (wrong) return { refusal: wrong };
  const waiting = picked(m, q.articles), before = standing(m, q.articles), calendar = new Calendar(before);
  const groups = new Map<string, string[]>();
  for (const a of waiting) groups.set(nameKey(a), [...(groups.get(nameKey(a)) ?? []), a.path]);
  const large = [...groups.values()].find((pages) => pages.length > q.perDay);
  if (large) return { refusal: { rule: "GroupTooLarge", pages: large } };
  const dayOf = new Map<string, number>();
  const settle = (key: string, pages: string[], day: number) => {
    dayOf.set(key, day);
    for (const path of pages) calendar.add({ names: key, path, day });
  };
  for (const [key, pages] of groups) {
    const partner = before.find((one) => one.names === key && one.day >= from);
    if (!partner) continue;
    if (!calendar.fits(key, pages.length, partner.day, q)) return { refusal: { rule: "NoRoom", pages, day: partner.day } };
    settle(key, pages, partner.day);
  }
  let day = from;
  for (const [key, pages] of groups) {
    if (dayOf.has(key)) continue;
    while (day < from + HORIZON && !calendar.fits(key, pages.length, day, q)) day += 1;
    if (day >= from + HORIZON) return { refusal: { rule: "NoRoom", pages } };
    settle(key, pages, day);
  }
  const entries = waiting.map((a) => ({ file: a.file, path: a.path, day: dayOf.get(nameKey(a))! }));
  const refusal = judge(q, m, entries);
  return refusal ? { refusal } : { entries };
}
