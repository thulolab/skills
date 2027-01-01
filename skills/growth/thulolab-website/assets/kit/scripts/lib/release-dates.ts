import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { dayNumber, dayText, isDay } from "../../site/lib/calendar.ts";
import { listArticles, realDay, today, type Listed } from "../../site/lib/release.ts";
import { CONFIG, envName } from "../../site/lib/site-config.ts";
import { judge, propose, type Article, type Entry, type Move, type Refusal, type Request, type Slot } from "./release-plan.ts";
import { BACK } from "./public-pages.ts";
import { dayIn, recordedDays } from "./seo/article-days.ts";
import { LEDGER_FILE, pageKey } from "./seo/page-groups-record.ts";
import type { Recorded } from "./release-pace.ts";
import { refuseUnfinished, writeTogether, type Change } from "./release-write.ts";

export type Limits = { perDay: number; perWeek: number };
export type Planned = { request: Request; move: Move; entries: Entry[]; changes: Change[] };
export type Accept = (planned: Planned) => (() => void) | void;

const field = (key: string): string => CONFIG.frontMatter.fields[key] ?? key;
const byDay = (a: Entry, b: Entry): number => a.day - b.day;
export const calendarOf = (entries: Entry[]): [path: string, day: string][] => [...entries].sort(byDay).map(({ path, day }) => [path, dayText(day)]);

export function updatedText(day: string, lang: string): string {
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(day + "T00:00:00Z"));
}

function inFrontMatter(text: string, edit: (head: string) => string): string {
  const close = text.search(/\r?\n---\r?\n/);
  return close < 0 ? text : edit(text.slice(0, close)) + text.slice(close);
}

export function withDate(text: string, day: string, lang: string): string {
  const set = (head: string, key: string, value: string, after: string) => {
    const line = new RegExp("^" + field(key) + ":.*$", "m");
    return line.test(head) ? head.replace(line, () => field(key) + ": " + value) : head.replace(new RegExp("^" + field(after) + ":.*$", "m"), (prev) => prev + "\n" + field(key) + ": " + value);
  };
  return inFrontMatter(text, (head) => set(set(set(head, "published", day, "path"), "updated", day, "published"), "updated_text", updatedText(day, lang), "updated"));
}

function withShift(text: string, from: number, days: number, lang: string): string {
  return inFrontMatter(text, (head) => {
    let updated = "";
    const next = [field("published"), field("updated")].reduce((src, key) => src.replace(new RegExp("^" + key + ": (\\S+)[ \\t]*$", "m"), (line, day: string) => {
      if (dayNumber(day) < from) return line;
      const moved = dayText(dayNumber(day) + days);
      if (key === field("updated")) updated = moved;
      return key + ": " + moved;
    }), head);
    return updated ? next.replace(new RegExp("^" + field("updated_text") + ": .*$", "m"), () => field("updated_text") + ": " + updatedText(updated, lang)) : next;
  });
}

export function planningDay(): string {
  const now = today(), real = realDay();
  if (now < real) throw new Error(envName("TODAY") + " is " + now + ", and that day has passed. Dates planned from it would put pages out at once. Run this again without " + envName("TODAY") + ".");
  return now;
}

function slotOf(a: Listed, file: string, recorded: Recorded | null): Slot {
  if (a.published === "queue") return "queue";
  if (a.published === "") return null;
  if (!isDay(a.published)) throw new Error(file + ": published " + a.published + " is not a real day. Correct it first, because every dated article counts toward the limits.");
  return dayNumber(dayIn(recorded, a) ?? a.published);
}

const sources = (root: string): Listed[] => listArticles(root).sort((a, b) => a.slug.localeCompare(b.slug));

function refuseLive(listed: Listed[], recorded: Recorded | null): void {
  const live = listed.flatMap((a) => {
    const day = a.published === "queue" ? recorded?.get(pageKey(a.path)) : undefined;
    return day !== undefined && day <= realDay() ? [a.path + " is live since " + day + " in " + LEDGER_FILE + ", and its article says queue."] : [];
  });
  if (live.length) throw new Error([...live, "A page that is live gets no new date. Nothing was planned. " + BACK + " Then delete its article."].join("\n"));
}

function articlesOf(root: string, listed: Listed[]): Article[] {
  const recorded = recordedDays(root);
  refuseLive(listed, recorded);
  return listed.map((a) => {
    const file = relative(root, a.file);
    const others = (a.meta.alternates ?? "").split(/\s+/).filter(Boolean).map((pair) => pair.slice(pair.indexOf("=") + 1));
    return { file, path: a.path, others, slot: slotOf(a, file, recorded) };
  });
}

export function explain({ rule, pages, day }: Refusal, { perDay, perWeek, today }: Request): string {
  const named = [...new Set(pages)].join(", "), on = day === undefined ? "" : dayText(day);
  switch (rule) {
    case "LimitsPositive": return "editorial.perDay is " + perDay + " and editorial.perWeek is " + perWeek + " in site.config.json. Both must be whole numbers of 1 or more.";
    case "PagesDistinct": return named + " belongs to two articles. Each article needs its own address.";
    case "MoveValid": return "No date may be set before " + dayText(today + 1) + ", and a move must be at least one day and at most ten years. The first day asked for is " + on + ".";
    case "AlternatesAgree": return named + " do not list the same translations. Give both articles the same alternates line.";
    case "AlternatesKnown": return pages[0] + " names " + (pages[1] || "an empty address") + " in alternates, and no page has that address.";
    case "EachOnce": return named + " is missing from the plan, or is in it without waiting for a date.";
    case "DaysRight": return named + " would get " + on + ", which is not the day the plan asks for.";
    case "Together": return named + " are translations of one article and would go out on different days, one of them on " + on + ".";
    case "OrderKept": return pages[0] + " would go out before " + pages[1] + ", which stays on " + on + ". Move fewer days, or start from an earlier date.";
    case "DayLimit": return on + " would hold " + pages.length + " pages, and the limit is " + perDay + ": " + named + ".";
    case "WeekLimit": return "The week of " + on + " would hold " + pages.length + " articles, and the limit is " + perWeek + ": " + named + ".";
    case "GroupTooLarge": return named + " are translations of one article, and " + pages.length + " pages are more than the daily limit of " + perDay + ".";
    case "NoRoom": return on ? named + " must go out with its translation on " + on + ", and that day is full." : "No day in the next ten years has room for " + named + ".";
  }
}

export function planDates(root: string, move: Move, { perDay, perWeek }: Limits, now: string): Planned {
  refuseUnfinished(root);
  const listed = sources(root);
  const request: Request = { articles: articlesOf(root, listed), routes: CONFIG.knownRoutes, perDay, perWeek, today: dayNumber(now) };
  let entries: Entry[], refusal: Refusal | null;
  if (move.action === "schedule") {
    const found = propose(request, move.from);
    if ("refusal" in found) throw new Error(explain(found.refusal, request));
    entries = found.entries;
    refusal = null;
  } else {
    entries = request.articles.flatMap(({ file, path, slot }) => (typeof slot === "number" && slot >= move.from ? [{ file, path, day: slot + move.days }] : []));
    refusal = judge(request, move, entries);
  }
  if (refusal) throw new Error(explain(refusal, request));
  const lang = new Map(listed.map((a) => [relative(root, a.file), a.lang]));
  const changes = entries.map(({ file, day }) => {
    const before = readFileSync(join(root, file), "utf8");
    return { file, before, after: move.action === "schedule" ? withDate(before, dayText(day), lang.get(file)!) : withShift(before, move.from, move.days, lang.get(file)!) };
  });
  return { request, move, entries, changes };
}

export function writeDates(root: string, planned: Planned, accept: Accept): void {
  if (!planned.entries.length) return;
  const discard = accept(planned);
  const wanted = new Map(planned.entries.map(({ file, day }) => [file, day]));
  const expected = JSON.stringify(planned.request.articles.map((a) => ({ ...a, slot: wanted.get(a.file) ?? a.slot })));
  const standing = () => JSON.stringify(articlesOf(root, sources(root)));
  try {
    if (standing() !== JSON.stringify(planned.request.articles)) throw new Error("The articles changed after the dates were planned. Nothing was written. Plan again.");
    writeTogether(root, planned.changes, () => (standing() === expected ? null : "The dates in the articles are not the planned ones after writing."));
  } catch (error) {
    discard?.();
    throw error;
  }
}
