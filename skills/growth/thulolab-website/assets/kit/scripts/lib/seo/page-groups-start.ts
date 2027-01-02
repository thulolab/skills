import { readFileSync } from "node:fs";
import { isDay } from "../../../site/lib/calendar.ts";
import { isOut, listArticles, realDay } from "../../../site/lib/release.ts";
import type { Recorded } from "../release-pace.ts";
import { LANG_PREFIXES, sitePath, type SiteCtx } from "./context.ts";
import { HOUSE_LIMIT, MIGRATION, type Entry } from "./page-groups.ts";
import { ARTICLES, ledgerText, pageKey, publishedKeys, PUBLISHED_FILE, requestOf, scopeOf, stateOf, stripLanguage, twinsOf, type GroupsFile } from "./page-groups-record.ts";
import { judgeWith, type Hit } from "./page-groups-verdict.ts";

const SITE_GROUP = "site";

export function liveKeys(path: string): string[] {
  const text = readFileSync(path, "utf8");
  const listed = text.includes("<loc>") ? [...text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]) : text.split(/\r?\n/).filter(Boolean);
  const paths = listed.map((url) => sitePath(url.trim()));
  if (!listed.length || paths.some((p) => p === null)) throw new Error(path + " must list addresses of this site, one a line or as a sitemap with its pages. A sitemap index only names other files: save those.");
  return paths.filter((p) => !p!.endsWith(".pdf")).map((p) => pageKey(p!));
}

const sectionOf = (url: string, all: Set<string>): string => {
  const bare = stripLanguage(url), lang = url.slice(0, url.length - bare.length);
  const parts = bare.split("/").filter(Boolean);
  const folder = lang + "/" + (parts[0] ?? "") + "/";
  const isHub = parts.length === 1 && [...all].some((other) => other !== folder && other.startsWith(folder));
  return parts.length > 1 || isHub ? folder : lang + "/";
};

function sections(urls: string[], twins: [string, string][]): Map<string, string[]> {
  const all = new Set(urls), parent = new Map<string, string>();
  const root = (at: string): string => (parent.get(at) === at ? at : root(parent.get(at)!));
  const join = (a: string, b: string) => { const [one, other] = [root(a), root(b)].sort(); parent.set(other, one); };
  const own = new Map(urls.map((url) => [url, sectionOf(url, all)]));
  for (const folder of ["/", ...LANG_PREFIXES.map((l) => "/" + l + "/"), ...own.values()]) parent.set(folder, folder);
  const held = [...parent.keys()].sort();
  for (const folder of held) {
    const bare = stripLanguage(folder);
    if (!parent.has(bare)) parent.set(bare, bare);
    join(folder, bare);
  }
  for (const [one, other] of twins) if (own.has(one) && own.has(other)) join(own.get(one)!, own.get(other)!);
  const groups = new Map<string, string[]>();
  for (const folder of held) groups.set(root(folder), [...(groups.get(root(folder)) ?? []), folder]);
  return groups;
}

function named(groups: Map<string, string[]>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const folders of groups.values()) {
    const root = folders.find((f) => stripLanguage(f) === f) ?? folders[0];
    const word = stripLanguage(root).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const base = root === "/" ? SITE_GROUP : [SITE_GROUP, ARTICLES].includes(word) || !word ? (word || "group") + "-pages" : word;
    let id = base;
    for (let n = 2; id in out; n++) id = base + "-" + n;
    out[id] = folders;
  }
  return out;
}

export type Start = { file: GroupsFile; ledger: string; published: string[]; articles: Recorded; unlisted: string[]; hits: Hit[] };

export function startRecord(c: SiteCtx, date: string, live: { keys: string[]; from: string } | null, earlier: unknown): Start {
  const articles = new Map(listArticles(c.web).map((a) => [pageKey(a.path), a])), request = requestOf(c, true);
  const released = [...new Set([...publishedKeys(c.web), ...(live?.keys ?? [])])].sort();
  const counted = released.filter((url) => !articles.has(url));
  const scopes = named(sections([...new Set([...counted, ...request.pages.map((p) => p.url)])], twinsOf(c)));
  const owner = (url: string): string => {
    const fits = Object.entries(scopes).flatMap(([id, folders]) => folders.map(scopeOf).filter((s) => url.startsWith(s.path)).map((s): [string, number] => [id, s.path.length]));
    return fits.sort((a, b) => b[1] - a[1])[0][0];
  };
  const entries: Entry[] = counted.map((url) => ({ group: owner(url), identity: url, url, day: request.today }));
  const groups = Object.fromEntries(Object.entries(scopes).map(([id, scope]) => [id, { scope, frozen: entries.filter((e) => e.group === id).length, openedBy: MIGRATION, openedAt: date }]));
  const file: GroupsFile = { policyVersion: 1, started: { date, from: [PUBLISHED_FILE, ...(live ? [live.from] : [])], ...(earlier === undefined ? {} : { earlier }) }, groups, approvals: [] };
  const served = new Set(live?.keys ?? []), days: Recorded = new Map(released.flatMap((url): [string, string][] => {
    const typed = articles.get(url)?.published;
    if (typed === undefined) return [];
    if (isDay(typed) && (typed <= realDay() || !served.has(url))) return [[url, typed]];
    return served.has(url) ? [[url, realDay()]] : [];
  }));
  const unlisted = [...articles].filter(([url, a]) => !days.has(url) && a.meta.draft !== "yes" && isOut(a, realDay())).map(([url]) => url).sort();
  const ledger = ledgerText("", entries, days, date);
  const undated: Hit[] = released.filter((url) => articles.has(url) && !days.has(url)).map((url) => [url, "is in " + PUBLISHED_FILE + ", and its article has no date. If it was live, save the live sitemap and add --live <file>. If it never was, take its line out of " + PUBLISHED_FILE + "."]);
  const hits = undated.length ? undated : judgeWith({ record: { kind: "present", state: stateOf(file, ledger, c.web) }, problem: "", file }, { ...request, published: released });
  return { file, ledger, published: released, articles: days, unlisted, hits };
}

export const startSummary = (file: GroupsFile): string[] =>
  Object.entries(file.groups).map(([id, g]) => "  " + id + ": " + g.frozen + " pages released, may have " + Math.max(g.frozen, HOUSE_LIMIT) + ", folders " + g.scope.join(" "));

export const articleSummary = ({ articles, unlisted }: Start): string[] => [
  ...(articles.size ? ["  articles: " + articles.size + " taken as live on the day typed in each, which nobody can check:", ...[...articles].map(([url, day]) => "    " + day + "  " + url)] : []),
  ...(unlisted.length ? ["  new articles: " + unlisted.length + " are out and in no list, so they count from today. If they were live before, save the live sitemap and add --live <file>:", ...unlisted.map((url) => "    " + url)] : []),
];
