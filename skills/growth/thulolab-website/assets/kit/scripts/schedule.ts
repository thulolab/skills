import { readFileSync, writeFileSync } from "node:fs";
import { listArticles, type Listed } from "../site/lib/release.ts";
import { groupOf, mondayOf } from "../site/lib/release.ts";
import { MAX_PER_DAY, MAX_PER_WEEK } from "./lib/content-editorial.ts";
import { addDays, updatedText } from "./shift-release.ts";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const QUEUE = "queue";

const alternatesOf = (a: Listed) => (a.meta.alternates ?? "").split(/\s+/).map((pair) => pair.split("=")[1]).filter(Boolean);

export function queueGroups(articles: Listed[]): Listed[][] {
  const queued = articles.filter((a) => a.published === QUEUE).sort((x, y) => x.slug.localeCompare(y.slug));
  const byPath = new Map(queued.map((a) => [a.path, a]));
  const placed = new Set<string>();
  const groups: Listed[][] = [];
  for (const a of queued) {
    if (placed.has(a.path)) continue;
    const group = [a, ...alternatesOf(a).map((p) => byPath.get(p)).filter((b): b is Listed => Boolean(b) && b!.path !== a.path && !placed.has(b!.path))];
    for (const g of group) placed.add(g.path);
    groups.push(group);
  }
  return groups;
}

export function plan(articles: Listed[], from: string, perDay: number = MAX_PER_DAY, perWeek: number = MAX_PER_WEEK): [Listed, string][] {
  if (!ISO.test(from)) throw new Error("not a date: " + from);
  const used = new Map<string, number>();
  const weeks = new Map<string, Set<string>>();
  const inWeek = (day: string) => weeks.get(mondayOf(day)) ?? weeks.set(mondayOf(day), new Set()).get(mondayOf(day))!;
  for (const a of articles) if (ISO.test(a.published)) { used.set(a.published, (used.get(a.published) ?? 0) + 1); inWeek(a.published).add(groupOf(a)); }
  const out: [Listed, string][] = [];
  let day = from;
  for (const group of queueGroups(articles)) {
    if (group.length > perDay) throw new Error(group.map((g) => g.path).join(", ") + " are alternates of one page but more than " + perDay + " pages, the daily limit.");
    const name = groupOf(group[0]);
    const weekFull = () => !inWeek(day).has(name) && inWeek(day).size >= perWeek;
    while (weekFull() || (used.get(day) ?? 0) + group.length > perDay) day = weekFull() ? addDays(mondayOf(day), 7) : addDays(day, 1);
    inWeek(day).add(name);
    used.set(day, (used.get(day) ?? 0) + group.length);
    for (const a of group) out.push([a, day]);
  }
  return out;
}

export function withDate(text: string, day: string, lang: string): string {
  const set = (src: string, key: string, value: string, after: string) => {
    const line = new RegExp("^" + key + ":.*$", "m");
    return line.test(src) ? src.replace(line, () => key + ": " + value) : src.replace(new RegExp("^" + after + ":.*$", "m"), (prev) => prev + "\n" + key + ": " + value);
  };
  return set(set(set(text, "published", day, "path"), "updated", day, "published"), "updated_text", updatedText(day, lang), "updated");
}

export function schedule(root: string, from: string, dry = false, perDay: number = MAX_PER_DAY): [string, string][] {
  const planned = plan(listArticles(root), from, perDay);
  for (const [a, day] of planned) {
    if (dry) continue;
    writeFileSync(a.file, withDate(readFileSync(a.file, "utf8"), day, a.lang));
  }
  return planned.map(([a, day]) => [a.path, day]);
}

if (import.meta.main) {
  const arg = (name: string) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; };
  const from = arg("--from") ?? addDays(new Date().toISOString().slice(0, 10), 1);
  const dry = process.argv.includes("--dry-run");
  if (!ISO.test(from)) {
    console.error("Usage: node scripts/schedule.ts [--from YYYY-MM-DD] [--dry-run]");
    process.exit(2);
  }
  const planned = schedule(process.cwd(), from, dry);
  for (const [path, day] of planned) console.log(day + "  " + path);
  const last = planned.at(-1)?.[1];
  console.log((dry ? "Would date " : "Dated ") + planned.length + " queued articles, at most " + MAX_PER_DAY + " pages a day and " + MAX_PER_WEEK + " articles a week" + (last ? ", the last on " + last : "") + ".");
}
