import { isDay } from "../../site/lib/calendar.ts";
import { groupOf, isOut, mondayOf, type Listed } from "../../site/lib/release.ts";

export type Recorded = Map<string, string>;
export type Paced = { path: string; group: string; day: string | null };
export type Crowd = { on: string; pages: string[]; size: number };

const goes = (a: Listed): boolean => a.meta.draft !== "yes" && a.reviewed && isDay(a.published);

export function liveDay(a: Listed, line: string | undefined, kept: boolean, today: string): string | null {
  if (line !== undefined && line <= today) return line;
  if (kept && a.meta.draft !== "yes" && isOut(a, today)) return today;
  return isDay(a.published) ? a.published : null;
}

export function nextLine(a: Listed | undefined, line: string | undefined, built: boolean, today: string): string | undefined {
  if (line !== undefined && line <= today) return line;
  if (!a || !goes(a) || (line === undefined && !built)) return undefined;
  return a.published > today ? a.published : today;
}

export const pacedOf = (a: Listed, day: string | null): Paced => ({ path: a.path, group: groupOf(a), day });

function crowds(paced: Paced[], slot: (day: string) => string, size: (own: Paced[]) => number, limit: number): Crowd[] {
  const held = new Map<string, Paced[]>();
  for (const one of paced) if (one.day !== null) held.set(slot(one.day), [...(held.get(slot(one.day)) ?? []), one]);
  return [...held].filter(([, own]) => size(own) > limit).map(([on, own]) => ({ on, pages: own.map((one) => one.path).sort(), size: size(own) }));
}

export const fullDays = (paced: Paced[], perDay: number): Crowd[] => crowds(paced, (day) => day, (own) => own.length, perDay);
export const fullWeeks = (paced: Paced[], perWeek: number): Crowd[] => crowds(paced, mondayOf, (own) => new Set(own.map((one) => one.group)).size, perWeek);
