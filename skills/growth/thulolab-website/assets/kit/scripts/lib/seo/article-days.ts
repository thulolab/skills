import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { listArticles, realDay, type Listed } from "../../../site/lib/release.ts";
import { CONFIG, ruleOff } from "../../../site/lib/site-config.ts";
import { fullDays, fullWeeks, liveDay, nextLine, pacedOf, type Paced, type Recorded } from "../release-pace.ts";
import { ARTICLES, LEDGER_FILE, pageKey } from "./page-groups-record.ts";

export const articleDays = (ledger: string): Recorded =>
  new Map(ledger.split("\n").map((line) => line.split("\t")).filter(([group]) => group === ARTICLES).map(([, url, day]) => [url, day]));

export function recordedDays(web: string): Recorded | null {
  const path = resolve(web, LEDGER_FILE);
  return existsSync(path) ? articleDays(readFileSync(path, "utf8")) : null;
}

export const dayIn = (recorded: Recorded | null, a: Listed, today = realDay()): string | null => liveDay(a, recorded?.get(pageKey(a.path)), recorded !== null, today);

export const COUNTS = "A page counts on the day it really goes live, and an earlier typed date changes nothing. Record a plan before its first day with node scripts/verify-release.mjs --record.";

const since = (rule: string, paced: Paced[]): Paced[] => (ruleOff(rule) ? [] : paced.filter(({ day }) => day !== null && day >= (CONFIG.editorial.from[rule] ?? "")));

export type Recording = { days: Recorded; hits: [where: string, message: string][] };

export function recordArticles(web: string, built: Set<string>, today = realDay()): Recording {
  const held = recordedDays(web) ?? new Map(), listed = new Map(listArticles(web).map((a) => [pageKey(a.path), a])), days: Recorded = new Map();
  for (const key of [...new Set([...held.keys(), ...listed.keys()])].sort()) {
    const day = nextLine(listed.get(key), held.get(key), built.has(key), today);
    if (day !== undefined) days.set(key, day);
  }
  const fresh = new Set([...days].filter(([key, day]) => held.get(key) !== day).map(([key]) => listed.get(key)!.path));
  const paced = [...listed.values()].map((a) => pacedOf(a, dayIn(days, a, today))), { perDay, perWeek } = CONFIG.editorial;
  const told = (full: { on: string; pages: string[]; size: number }[], text: (on: string, size: number) => string): [string, string][] =>
    full.filter(({ pages }) => pages.some((path) => fresh.has(path))).map(({ on, pages, size }) => [pages.filter((path) => fresh.has(path)).slice(0, 3).join(", "), text(on, size) + " " + COUNTS + " Set published: queue in the ones that are not live and run node scripts/schedule.ts."]);
  return { days, hits: [
    ...told(fullDays(since("md.pace", paced), perDay), (on, size) => size + " pages would go live on " + on + ", the limit is " + perDay + "."),
    ...told(fullWeeks(since("md.pace-week", paced), perWeek), (on, size) => size + " articles would go live in the week of " + on + ", the limit is " + perWeek + " (translations count as one)."),
  ] };
}
