import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isOut, listArticles, realDay, today, type Listed } from "../../../site/lib/release.ts";
import { CONFIG, ruleOff } from "../../../site/lib/site-config.ts";
import { BACK } from "../public-pages.ts";
import { fullDays, fullWeeks, liveDay, nextLine, pacedOf, type Paced, type Recorded } from "../release-pace.ts";
import { ARTICLES, LEDGER_FILE, pageKey } from "./page-groups-record.ts";

export const articleDays = (ledger: string): Recorded =>
  new Map(ledger.split("\n").map((line) => line.split("\t")).filter(([group]) => group === ARTICLES).map(([, url, day]) => [url, day]));

export function recordedDays(web: string): Recorded | null {
  const path = resolve(web, LEDGER_FILE);
  return existsSync(path) ? articleDays(readFileSync(path, "utf8")) : null;
}

export const dayIn = (recorded: Recorded | null, a: Listed, today = realDay()): string | null => liveDay(a, recorded?.get(pageKey(a.path)), recorded !== null, today);

export function misplaced(web: string, retired: Record<string, unknown>, day = today()): { back: Map<string, string>; stale: Map<string, string> } {
  const days = recordedDays(web) ?? new Map(), back = new Map<string, string>(), stale = new Map<string, string>();
  for (const a of listArticles(web).filter((one) => !isOut(one, day) && !Object.hasOwn(retired, one.path))) {
    const line = days.get(pageKey(a.path)), says = a.reviewed ? "its article says " + (a.published || "no date") : "its text has no review";
    if (line === undefined) continue;
    if (line <= day) back.set(a.path, "is live since " + line + " in " + LEDGER_FILE + ", and " + says + ", so the build leaves it out. " + BACK);
    else if (nextLine(a, line, false, realDay()) !== line) stale.set(a.path, "is planned for " + line + " in " + LEDGER_FILE + ", and " + says + ". Run node scripts/check-seo.ts --write-urls and commit what it writes.");
  }
  return { back, stale };
}

export const COUNTS = "A page counts on the day it really goes live, and an earlier typed date changes nothing. Record a plan before its first day with node scripts/verify-release.mjs --record.";

const since = (rule: string, paced: Paced[]): Paced[] => (ruleOff(rule) ? [] : paced.filter(({ day }) => day !== null && day >= (CONFIG.editorial.from[rule] ?? "")));

export type Recording = { days: Recorded; dropped: Set<string>; hits: [where: string, message: string][] };

export function recordArticles(web: string, built: Set<string>, retired: Record<string, unknown>, today = realDay()): Recording {
  const held = recordedDays(web) ?? new Map(), listed = new Map(listArticles(web).map((a) => [pageKey(a.path), a])), days: Recorded = new Map();
  for (const key of [...new Set([...held.keys(), ...listed.keys()])].sort()) {
    const day = nextLine(listed.get(key), held.get(key), built.has(key), today);
    if (day !== undefined) days.set(key, day);
  }
  const fresh = new Set([...days].filter(([key, day]) => held.get(key) !== day).map(([key]) => listed.get(key)!.path));
  const paced = [...listed.values()].map((a) => pacedOf(a, dayIn(days, a, today))), { perDay, perWeek } = CONFIG.editorial;
  const told = (full: { on: string; pages: string[]; size: number }[], text: (on: string, size: number) => string): [string, string][] =>
    full.filter(({ pages }) => pages.some((path) => fresh.has(path))).map(({ on, pages, size }) => [pages.filter((path) => fresh.has(path)).slice(0, 3).join(", "), text(on, size) + " " + COUNTS + " Set published: queue in the ones that are not live and run node scripts/schedule.ts."]);
  return { days, dropped: new Set([...held.keys()].filter((key) => !days.has(key))), hits: [
    ...misplaced(web, retired).back,
    ...told(fullDays(since("md.pace", paced), perDay), (on, size) => size + " pages would go live on " + on + ", the limit is " + perDay + "."),
    ...told(fullWeeks(since("md.pace-week", paced), perWeek), (on, size) => size + " articles would go live in the week of " + on + ", the limit is " + perWeek + " (translations count as one)."),
  ] };
}
