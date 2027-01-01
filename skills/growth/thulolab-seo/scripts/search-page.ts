#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { pagesNamed, type Forums } from "./search-page-forums.ts";
import { ageProblems, headingsOf, researchProblems, searchFor, type Listing, type Ranking, type Research, type Search } from "./search-page-lib.ts";
import { fold, words } from "./search-page-words.ts";

const today = () => new Date().toISOString().slice(0, 10);
const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#(?:x([0-9a-f]+)|(\d+));/gi, (_, hex, dec) => String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec))).replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&nbsp;/g, " ").replace(/&(?:apos|rsquo|lsquo);/g, "'").replace(/&[rl]dquo;/g, "\"").replace(/\s+/g, " ").trim();

async function ranked(url: string, query: string): Promise<Ranking> {
  const page = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36" }, signal: AbortSignal.timeout(20000) });
  if (!page.ok) throw new Error(`${url} answered ${page.status}. Read another page that ranks`);
  const html = (await page.text()).replace(/<(script|style|nav|footer|header)\b[\s\S]*?<\/\1>/gi, "");
  const found = [...html.matchAll(/<h([123])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => [m[1], plain(m[2])]).filter(([, text]) => text && text.length < 160);
  const title = found.find(([level]) => level === "1")?.[1] ?? plain(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "");
  const headings = [...new Set(found.filter(([level]) => level !== "1").map(([, text]) => text))].slice(0, 40);
  if (!headings.length) throw new Error(`${url} shows no headings to read. Read another page that ranks`);
  if (!words(query).some((word) => fold([title, ...headings].join(" ")).includes(word))) throw new Error(`${url} is about "${title}", not "${query}"`);
  return { url: page.url, title, headings, read: today() };
}

async function suggested(seed: string, lang: string, country: string): Promise<Search[]> {
  const answer = await fetch(`https://suggestqueries.google.com/complete/search?${new URLSearchParams({ client: "firefox", ie: "utf8", oe: "utf8", hl: lang, gl: country, q: seed })}`, { signal: AbortSignal.timeout(10000) });
  if (!answer.ok) throw new Error(`Google's suggestions answered ${answer.status} for "${seed}"`);
  return ((JSON.parse(await answer.text())[1] ?? []) as string[]).map((text) => ({ text, kind: "autocomplete", read: today() }));
}

async function impressions(url: string, property: string): Promise<Search[]> {
  const token = execFileSync("gcloud", ["auth", "application-default", "print-access-token"], { encoding: "utf8" }).trim();
  const answer = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`, {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ startDate: new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10), endDate: today(), dimensions: ["query"], dataState: "all", rowLimit: 200, dimensionFilterGroups: [{ filters: [{ dimension: "page", expression: url }] }] }),
  });
  if (!answer.ok) throw new Error(`Search Console answered ${answer.status} for ${property}`);
  return ((await answer.json()).rows ?? []).map((row: { keys: string[]; impressions: number }) => ({ text: row.keys[0], kind: "search-console", count: row.impressions, read: today() }));
}

const pair = (text: string): [string, string] => {
  const at = text.lastIndexOf("=");
  if (at < 1) throw new Error(`"${text}" must be written as words=value`);
  return [text.slice(0, at).trim(), text.slice(at + 1).trim()];
};
const many = { type: "string", multiple: true, default: [] as string[] } as const, one = { type: "string" } as const;
const { values, positionals } = parseArgs({ allowPositionals: true, options: { record: one, check: { type: "boolean" }, lang: one, country: one, query: one, site: one, url: one, property: one, results: one, forums: one, learned: one, seed: many, page: many, volume: many, covered: many, skipped: many, own: many, pages: one } });
const [file] = positionals;
if (!file) {
  console.error('usage: search-page.ts article.md --record search-page.json --lang en [--country us --query "words" --results results.json --forums forums.json --page URL] [--covered "search=exact words"] [--skipped "search=reason"] [--own "heading=reason"] [--learned "what it changed"] | article.md --record search-page.json --check [--pages pages.tsv]');
  process.exit(2);
}

async function collect(old: Research | null, text: string): Promise<Research> {
  const country = values.country ?? old?.country, query = values.query ?? old?.query;
  if (!country || !query || !values.lang) throw new Error("name --lang, and the first time --country and --query");
  const volumes = values.volume.map(pair).map(([name, count]): Search => {
    if (!/^\d+$/.test(count)) throw new Error(`--volume takes "words=count" with the count in plain digits, not "${count}"`);
    return { text: name, kind: "volume", count: Number(count), read: today() };
  });
  const [seeds, pages, shown] = await Promise.all([Promise.all([query, ...values.seed].map((seed) => suggested(seed, values.lang!, country))), Promise.all(values.page.map((url) => ranked(url, query))), values.url && values.property ? impressions(values.url, values.property) : []]);
  const page: { listings?: Listing[]; questions?: string[]; related?: string[]; answer?: string[] } = values.results ? JSON.parse(readFileSync(values.results, "utf8")) : {};
  const all = new Map<string, Search>();
  const seen: Search[] = [...(page.questions ?? []).map((text): Search => ({ text, kind: "people-also-ask", read: today() })), ...(page.related ?? []).map((text): Search => ({ text, kind: "related", read: today() }))];
  for (const search of [...(old?.searches ?? []), ...seeds.flat(), ...seen, ...shown, ...volumes]) all.set(search.kind + " " + search.text, search);
  const headings = headingsOf(text), added = (list: string[]) => Object.fromEntries(list.map(pair));
  return {
    path: file, site: values.site ?? old?.site, on: !old || page.listings?.length ? today() : old.on, country, query,
    searches: [...all.values()].sort((a, b) => (b.count ?? 0) - (a.count ?? 0) || (a.text < b.text ? -1 : 1)),
    ranking: [...new Map([...(old?.ranking ?? []), ...pages].map((row) => [row.url, row])).values()],
    learned: values.learned ?? old?.learned ?? "", own: Object.fromEntries(Object.entries({ ...old?.own, ...added(values.own) }).filter(([heading]) => headings.includes(heading))),
    listings: page.listings?.map(({ title, url, text: said }) => ({ title, url: url.replace(/[?#].*$/, ""), text: said.slice(0, 160).trim(), read: today() })) ?? old?.listings ?? [],
    forums: values.forums ? (JSON.parse(readFileSync(values.forums, "utf8")) as Forums) : old?.forums,
    answer: page.answer ?? (old?.answer as string[]), covered: { ...old?.covered, ...added(values.covered) }, skipped: { ...old?.skipped, ...added(values.skipped) },
  };
}

try {
  if (!file || !values.record) throw new Error('usage: search-page.ts article.md --record search-page.json [--check] | --lang en --country us --query "main search" --results results.json --page URL... --forums forums.json [--seed "words"]... [--volume "words=6600"]... [--url PAGE --property sc-domain:SITE] [--site https://own.site] [--covered "item=exact words"]... [--skipped "item=why"]... [--own "heading=why"]... [--learned "..."]');
  const text = readFileSync(file, "utf8"), old = existsSync(values.record) ? (JSON.parse(readFileSync(values.record, "utf8")) as Research) : null;
  if (values.check && !old) throw new Error("nobody researched this article");
  if (!values.check && old && resolve(String(old.path ?? "")) !== resolve(file)) throw new Error(`${values.record} is about ${old.path}. Give ${file} a record of its own`);
  const research = values.check ? old! : await collect(old, text);
  if (!values.check) writeFileSync(values.record, JSON.stringify(research, null, 1) + "\n");
  for (const heading of headingsOf(text)) {
    const match = searchFor(heading, research.searches, research.query);
    console.log(`${match ? "ok " : "-- "} ${heading}${match ? `   <- ${match.text}${match.count ? ` (${match.count})` : ""}` : ""}`);
  }
  const pages = values.pages ? new Set(readFileSync(values.pages, "utf8").split("\n").map((line) => line.split("\t")[0].trim())) : undefined;
  const wrong = [...researchProblems(research, file, text, pages), ...ageProblems(research, today())];
  console.log(wrong.length ? "\nSTILL MISSING\n  - " + wrong.join("\n  - ") : "\nsearch page: complete");
  if (!pages && Object.values(research.skipped ?? {}).some((why) => pagesNamed(why).length)) console.log("not checked: whether our pages named in skipped exist, --pages is missing");
  process.exitCode = wrong.length ? 1 : 0;
} catch (error) {
  console.error("error: " + (error as Error).message);
  process.exitCode = 1;
}
