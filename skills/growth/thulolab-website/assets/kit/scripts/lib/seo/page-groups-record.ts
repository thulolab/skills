import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { OTHER_LANGS } from "../../../site/lib/site-config.ts";
import { certificateDay, listArticles, realDay } from "../../../site/lib/release.ts";
import { filesAt, Refusal } from "../baseline-files.ts";
import { sitePath, type SiteCtx } from "./context.ts";
import { follow, retiredTargets } from "./link-graph.ts";
import type { Recorded } from "../release-pace.ts";
import { candidates, lineOf, MIGRATION, type Approval, type Entry, type Group, type Page, type PageRecord, type Request, type Scope, type State } from "./page-groups.ts";

export const GROUPS_FILE = "seo/page-groups.json";
export const LEDGER_FILE = "seo/released-pages.txt";
export const PUBLISHED_FILE = "seo/published-urls.txt";
export const ARTICLES = "articles";
export const MIGRATE = "node scripts/page-groups.ts migrate";

export type ApprovalRecord = { group: string; scope: string[]; approvedSize: number; previousSize: number; approvedAt: string; approvedBy: string; evidence: { indexed: number; withImpressions: number; from: string; to: string; source: string; sha256: string }; policyVersion: number };
export type GroupsFile = { policyVersion: number; started: { date: string; from: string[]; earlier?: unknown }; groups: Record<string, { scope: string[]; frozen: number; openedBy?: string; openedAt?: string }>; approvals: ApprovalRecord[] };
export type Loaded = { record: PageRecord; problem: string; file: GroupsFile | null };

export function pageKey(path: string): string {
  const bare = path.split("#")[0].split("?")[0];
  let text = bare;
  try { text = decodeURIComponent(bare); } catch { text = bare; }
  return ("/" + text.normalize("NFC").replace(/(^|\/)index\.html$|\.html$/, "$1") + "/").replace(/\/{2,}/g, "/");
}

export const stripLanguage = (key: string): string => {
  const lang = OTHER_LANGS.find((l) => key.startsWith("/" + l + "/"));
  return lang ? key.slice(lang.length + 1) : key;
};

export const scopeOf = (folder: string): Scope => {
  const path = pageKey(folder), key = stripLanguage(path);
  return { path, key, deep: key !== "/" };
};

export { certificateDay, realDay };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export function dayNumber(day: unknown, name: string): number {
  if (typeof day !== "string" || !DAY.test(day)) throw new Error(name + " must be a date like 2027-01-31");
  const time = Date.parse(day + "T00:00:00Z");
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day) throw new Error(name + " names a day that does not exist: " + day);
  return time / 86_400_000;
}

const need = (held: unknown, message: string): void => { if (!held) throw new Error(message); };
const whole = (value: unknown, name: string): number => { need(Number.isSafeInteger(value), name + " must be a whole number"); return value as number; };
const words = (value: unknown, name: string): string => { need(typeof value === "string", name + " must be text"); return (value as string).trim(); };
const folders = (value: unknown, name: string): string[] => {
  need(Array.isArray(value) && value.length && value.every((v) => typeof v === "string" && v.startsWith("/") && v.endsWith("/")), name + " must list folders such as /guides/");
  return value as string[];
};

export const isSource = (web: string, source: string): boolean => {
  const path = resolve(web, source);
  return source !== "" && path.startsWith(resolve(web) + sep) && existsSync(path) && statSync(path).isFile() && statSync(path).size > 0;
};

export const digestOf = (web: string, source: string): string => createHash("sha256").update(readFileSync(resolve(web, source))).digest("hex");

export function approvalOf(a: ApprovalRecord, at: number, web: string): Approval {
  const name = "approval " + (at + 1);
  need(a && typeof a === "object" && a.evidence && typeof a.evidence === "object", name + " needs its evidence");
  const source = words(a.evidence.source, name + " source"), digest = words(a.evidence.sha256, name + " sha256");
  return {
    group: words(a.group, name + " group"), scopes: folders(a.scope, name + " scope").map(pageKey), size: whole(a.approvedSize, name + " approvedSize"), previous: whole(a.previousSize, name + " previousSize"),
    day: dayNumber(a.approvedAt, name + " approvedAt"), named: words(a.approvedBy, name + " approvedBy") !== "", version: whole(a.policyVersion, name + " policyVersion"),
    evidence: {
      indexed: whole(a.evidence.indexed, name + " indexed"), seen: whole(a.evidence.withImpressions, name + " withImpressions"),
      start: dayNumber(a.evidence.from, name + " from"), end: dayNumber(a.evidence.to, name + " to"), captured: isSource(web, source) && digestOf(web, source) === digest,
    },
  };
}

export function parseLedger(text: string): { entries: Entry[]; articles: string[] } {
  const entries: Entry[] = [], articles: string[] = [];
  text.split("\n").forEach((line, i) => {
    if (!line) return;
    const [group, url, on, identity = url, ...rest] = line.split("\t"), name = LEDGER_FILE + " line " + (i + 1);
    need(group && url && DAY.test(on ?? "") && !rest.length && [url, identity].every((u) => pageKey(u) === u), name + " is not a group, an address and the day it was recorded");
    const day = dayNumber(on, name);
    if (group === ARTICLES) {
      need(!articles.includes(url), name + " names " + url + " a second time. An article has one day");
      articles.push(url);
    } else entries.push({ group, identity, url, day });
  });
  return { entries, articles };
}

export const ledgerText = (held: string, entries: Entry[], articles: Recorded, day: string): string => {
  const lines = new Set([...held.split("\n").filter((line) => line && !line.startsWith(ARTICLES + "\t")), ...[...articles].map(([url, on]) => [ARTICLES, url, on].join("\t")), ...entries.map((e) => [e.group, e.url, day, ...(e.identity === e.url ? [] : [e.identity])].join("\t"))]);
  return [...lines].sort().map((line) => line + "\n").join("");
};

export function parseGroups(text: string): GroupsFile {
  const file = JSON.parse(text);
  need(file && typeof file === "object" && file.groups && typeof file.groups === "object" && !Array.isArray(file.groups) && Array.isArray(file.approvals), "it needs groups and approvals");
  need(file.policyVersion === 1, "policyVersion " + file.policyVersion + " is not one this kit reads");
  return file;
}

export const isOldFormat = (text: string): boolean => {
  try {
    const file = JSON.parse(text);
    return !!file && typeof file === "object" && !Array.isArray(file) && !("policyVersion" in file) && Object.entries(file).every(([folder, why]) => folder.startsWith("/") && typeof why === "string");
  } catch { return false; }
};

export function groupsOf(file: Pick<GroupsFile, "groups">): Group[] {
  return Object.entries(file.groups).map(([id, g]) => {
    need(/^[a-z0-9][a-z0-9-]*$/.test(id) && id !== ARTICLES, "the group name " + JSON.stringify(id) + " must be lower-case words with hyphens, and not " + ARTICLES);
    const scopes = folders(g?.scope, id + " scope").map(scopeOf), named = words(g.openedBy ?? "", id + " openedBy"), opener = named.toLowerCase() === MIGRATION ? MIGRATION : named;
    return { id, scopes, frozen: whole(g.frozen, id + " frozen"), opener, day: opener ? dayNumber(g.openedAt, id + " openedAt") : 0 };
  });
}

export function stateOf(file: GroupsFile, ledger: string, web: string): State {
  return { groups: groupsOf(file), ...parseLedger(ledger), approvals: file.approvals.map((a, i) => approvalOf(a, i, web)) };
}

export function loadRecord(web: string): Loaded {
  const groups = resolve(web, GROUPS_FILE), ledger = resolve(web, LEDGER_FILE);
  const text = existsSync(groups) ? readFileSync(groups, "utf8") : null;
  if (!existsSync(ledger) && (text === null || isOldFormat(text))) return { record: { kind: "missing" }, problem: text === null ? "missing" : "old", file: null };
  try {
    need(text !== null, GROUPS_FILE + " is missing");
    need(existsSync(ledger), LEDGER_FILE + " is missing");
    const file = parseGroups(text!);
    return { record: { kind: "present", state: stateOf(file, readFileSync(ledger, "utf8"), web) }, problem: "", file };
  } catch (error) {
    return { record: { kind: "corrupt" }, problem: (error as Error).message, file: null };
  }
}

type Commit = (file: string) => string | null;
export function lastCommit(): Commit | null {
  try { return filesAt("HEAD"); } catch (error) { if (error instanceof Refusal) return null; throw error; }
}

export function groupsText(then: Commit | null): GroupsFile["groups"] | null {
  const text = then?.(GROUPS_FILE) ?? null;
  return text === null || isOldFormat(text) ? null : parseGroups(text).groups;
}

export function groupsAt(then: Commit | null): Group[] | null {
  try {
    const groups = groupsText(then);
    return groups && groupsOf({ groups });
  } catch (error) { throw new Refusal(GROUPS_FILE + " cannot be read in the earlier commit, so nobody can tell which groups are new: " + (error as Error).message); }
}

export const publishedKeys = (web: string): string[] => {
  const path = resolve(web, PUBLISHED_FILE);
  return existsSync(path) ? [...new Set(readFileSync(path, "utf8").split(/\r?\n/).filter((u) => u && !u.endsWith(".pdf")).map(pageKey))] : [];
};

export const articleKeys = (web: string): Set<string> => new Set(listArticles(web).map((a) => pageKey(a.path)));

export function twinsOf(c: SiteCtx): [string, string][] {
  return [...c.docs].flatMap(([url, doc]) => doc.links("alternate").flatMap((link): [string, string][] => {
    const lang = link.attrs.get("hreflang"), path = sitePath(link.attrs.get("href") ?? "");
    return lang && lang !== "x-default" && path && pageKey(path) !== pageKey(url) ? [[pageKey(url), pageKey(path)]] : [];
  }));
}

export function requestOf(c: SiteCtx, recording: boolean): Request {
  const retired = retiredTargets(c.web), articles = articleKeys(c.web), sources = new Map<string, string[]>();
  for (const from of Object.keys(retired).sort()) {
    const { to } = follow(from, retired);
    if (to !== null) sources.set(pageKey(to), [...(sources.get(pageKey(to)) ?? []), pageKey(from)]);
  }
  const pages: Page[] = [...c.indexable].map(pageKey).filter((url) => !articles.has(url)).sort().map((url) => ({ url, sources: sources.get(url) ?? [] }));
  return { today: dayNumber(realDay(), "today"), published: publishedKeys(c.web), pages, twins: twinsOf(c), recording, earlier: groupsAt(lastCommit()) };
}

export function replaceFile(path: string, text: string): void {
  const next = path + ".next-" + process.pid;
  writeFileSync(next, text);
  renameSync(next, path);
}

export function recordRelease(c: SiteCtx, state: State, request: Request, articles: Recorded): void {
  const path = resolve(c.web, LEDGER_FILE);
  const had = new Set(state.entries.map(lineOf)), fresh = candidates(state, request).filter((e) => !had.has(lineOf(e)));
  replaceFile(path, ledgerText(readFileSync(path, "utf8"), fresh, articles, certificateDay()));
}
