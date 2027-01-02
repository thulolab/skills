import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { readBook } from "./baseline-files.ts";
import { MANUAL_GROUPS } from "./seo/coverage.ts";
import { readJson, SEO, web } from "./seo/gate-files.ts";

export type Task = { group: string; severity: "error" | "warn"; message: string };
export type Ground = { adopted: string | null; has: (file: string) => boolean };
type Entry = { checked?: unknown; by?: unknown; note?: unknown } | null | undefined;

export const TASKS_FILE = "seo/attestations.json";
export const GRACE_DAYS = 35;
const DAY = 86400000;
const filled = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const realDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const later = (day: string, days: number): string => new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10);

const RECORD = /\.(?:csv|tsv|json|md|pdf|log|xlsx|har)$/i, PICTURE = /^[^/]+\/.*\.(?:png|jpe?g|webp|svg|html?|xml|txt|ya?ml|mp4)$/i, ADDRESS = /^[\w-]+(?:\.[\w-]+)+\//;

export function filesNamed(note: string): string[] {
  const words = note.replace(/\w+:\/\/\S+/g, " ").split(/[\s"'`()[\]<>,;]+/).map((word) => word.replace(/[#:].*$/, "").replace(/[.!?]+$/, ""));
  return [...new Set(words.filter((word) => !ADDRESS.test(word) && (RECORD.test(word) || PICTURE.test(word))))];
}

export function manualTasks(raw: Record<string, unknown>, today: string, { adopted, has }: Ground): Task[] {
  const out: Task[] = [];
  const say = (group: string, message: string, severity: Task["severity"] = "error") => out.push({ group, severity, message });
  const until = raw._graceUntil ?? null, latest = adopted && later(adopted, GRACE_DAYS);
  if (until !== null) {
    if (!realDay(until)) say("grace", `_graceUntil "${until}" is not a real YYYY-MM-DD day, so no task may wait.`);
    else if (!latest) say("grace", `_graceUntil counts from the day the baseline was adopted, and nobody adopted one. Run node scripts/check-seo.ts --write-baseline --by "<name>", or do the tasks.`);
    else if (until > latest) say("grace", `_graceUntil ${until} is more than ${GRACE_DAYS} days after the baseline was adopted on ${adopted}, so no task may wait. The last day it can name is ${latest}.`);
  }
  const waits = realDay(until) && !!latest && until <= latest && today <= until;
  for (const name of Object.keys(raw)) if (!name.startsWith("_") && !Object.hasOwn(MANUAL_GROUPS, name)) say(name, `"${name}" is not a manual group. Groups: ${Object.keys(MANUAL_GROUPS).join(", ")}.`);
  for (const [group, { days, what }] of Object.entries(MANUAL_GROUPS)) {
    const { checked, by, note } = (raw[group] ?? {}) as NonNullable<Entry>;
    const how = `Do it (${what}), then record "${group}": {"checked": "YYYY-MM-DD", "by": "name", "note": "what was done and where the result is"}.`;
    if (!checked) { say(group, `manual task ${group} was never recorded${waits ? ` (allowed until ${until})` : ""}. ${how}`, waits ? "warn" : "error"); continue; }
    if (!realDay(checked)) { say(group, `${group}: checked "${checked}" is not a real YYYY-MM-DD day.`); continue; }
    const age = (Date.parse(today) - Date.parse(checked)) / DAY;
    if (age < -1) say(group, `${group}: checked ${checked} is in the future.`);
    if (age > days) say(group, `${group}: last done ${checked}, ${age} days ago; it repeats every ${days} days. ${how}`);
    if (!filled(by)) say(group, `${group}: has a date but no "by": who did it?`);
    if (!filled(note)) say(group, `${group}: has a date but no "note": what was done, and where is the result?`);
    else for (const file of filesNamed(note)) if (!has(file)) say(group, `${group}: its note names ${file}, which is not in the site folder or the repository. Put the result back or name the file that holds it.`);
  }
  return out;
}

const inSite = (file: string): boolean => existsSync(resolve(web, file)) || existsSync(resolve(web, "..", file));
const tasksIn = () => readJson<Record<string, unknown>>("attestations.json", {});

export function readTasks(today: string): Task[] {
  const [adopted = null] = readBook(SEO("baseline.json"), "seo/baseline.json").adoptions.map((one) => one.on).sort();
  return manualTasks(tasksIn(), today, { adopted, has: inSite });
}

export const recordedGroups = (): string[] => Object.entries(tasksIn()).filter(([group, entry]) => Object.hasOwn(MANUAL_GROUPS, group) && !!(entry as Entry)?.checked).map(([group]) => group);

export const resultFiles = (): [string, boolean][] => Object.values(tasksIn()).flatMap((entry) => filesNamed(String((entry as Entry)?.note ?? ""))).map((file) => [file, inSite(file)]);
