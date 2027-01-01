import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { isDay } from "../site/lib/calendar.ts";
import { CONFIG, HOST } from "../site/lib/site-config.ts";

const SITE_ROOT = join(import.meta.dirname, "..");
const KEY = CONFIG.indexNowKey;
const STATE = "tools/data/sitemap-lastmod.json";
const ENDPOINTS = ["https://api.indexnow.org/indexnow", "https://www.bing.com/indexnow"];
const ACCEPTED = [200, 202];

export type Item = { url: string; version: string };
export type SendRecord = {
  sent: Record<string, { version: string; at: string; endpoint: string; status: number }>;
  waiting: Record<string, { version: string; since: string; reason: string }>;
};
type Receipt = { endpoint: string; status: number } | { reason: string };

type State = Record<string, { hash?: string; lastmod?: string }>;

function readState(ref: string): State {
  const out = execFileSync("git", ["show", ref + ":./" + STATE], { cwd: SITE_ROOT, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
  return JSON.parse(out);
}

function legacyPath(url: string): string {
  const rest = url.slice(1);
  if (url.endsWith(".pdf") || url.endsWith(".xml") || url.endsWith(".txt")) return rest;
  return url.endsWith("/") ? rest + "index.html" : rest + ".html";
}

export function changedItems(before: string, after: string): Item[] {
  if (/^0+$/.test(before)) throw new Error("there is no earlier commit to compare with, so no change can be read. Name the last commit whose pages were sent");
  const read = (ref: string) => {
    try {
      return readState(ref);
    } catch (error) {
      const e = error as { stderr?: string; message: string };
      throw new Error("could not read " + STATE + " at " + ref + ": " + (e.stderr || e.message).trim());
    }
  };
  const old = read(before), now = read(after);
  return Object.keys(now).filter((url) => !old[url] || old[url].hash !== now[url].hash)
    .sort((a, b) => (legacyPath(a) < legacyPath(b) ? -1 : 1))
    .map((url) => ({ url: "https://" + HOST + url, version: now[url].hash ? "content " + now[url].hash : "" }));
}

function readable(name: string, text: string): string {
  if (!/<(?:urlset|sitemapindex)[\s>]/i.test(text)) throw new Error(name + " is not a sitemap");
  return text;
}

function builtSitemaps(): string[] {
  const read = (name: string) => readable(name, readFileSync(join(SITE_ROOT, CONFIG.paths.built, name), "utf8"));
  const index = read("sitemap.xml");
  return /<sitemapindex/i.test(index) ? urlsIn([index]).map((url) => read(new URL(url).pathname)) : [index];
}

async function liveSitemaps(): Promise<string[]> {
  const get = async (url: string) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { "User-Agent": CONFIG.name + "-indexnow" } });
    if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
    return readable(url, await response.text());
  };
  const index = await get("https://" + HOST + "/sitemap.xml");
  return /<sitemapindex/i.test(index) ? Promise.all(urlsIn([index]).map(get)) : [index];
}

export function urlsIn(sitemaps: string[]): string[] {
  return sitemaps.flatMap((xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
}

export function itemsIn(sitemaps: string[]): Item[] {
  const found = new Map<string, Item>();
  for (const [, entry] of sitemaps.flatMap((xml) => [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)])) {
    const url = /<loc>([^<]+)<\/loc>/.exec(entry)?.[1];
    if (url && !found.has(url)) found.set(url, { url, version: /<lastmod>([^<]+)<\/lastmod>/.exec(entry)?.[1] ?? "" });
  }
  return [...found.values()];
}

export const modifiedOn = (items: Item[], day: string): Item[] => items.filter(({ version }) => version.slice(0, 10) === day);

export function dueItems(asked: Item[], record: SendRecord, again = false): Item[] {
  const due = new Map(Object.entries(record.waiting).map(([url, { version }]) => [url, { url, version }]));
  for (const item of asked) if (again || due.has(item.url) || !item.version || record.sent[item.url]?.version !== item.version) due.set(item.url, item);
  return [...due.values()];
}

export const STREAM_SIZE = 20;
const STREAM_PAUSE_MS = 3000;

export async function streamUrls(urls: string[], post: (urlList: string[]) => Promise<boolean>, sleep: (ms: number) => Promise<void>): Promise<boolean> {
  const unique = [...new Set(urls)];
  for (let start = 0; start < unique.length; start += STREAM_SIZE) {
    if (start > 0) await sleep(STREAM_PAUSE_MS);
    if (!(await post(unique.slice(start, start + STREAM_SIZE)))) return false;
  }
  return true;
}

function readRecord(path: string): SendRecord {
  if (!existsSync(path)) return { sent: {}, waiting: {} };
  const record = JSON.parse(readFileSync(path, "utf8"));
  if (typeof record?.sent !== "object" || typeof record?.waiting !== "object") throw new Error(path + " is not a record of sent addresses");
  return record;
}

function writeRecord(path: string, record: SendRecord): void {
  const sorted = <T,>(part: Record<string, T>) => Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1)));
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path + ".draft", JSON.stringify({ sent: sorted(record.sent), waiting: sorted(record.waiting) }, null, 1) + "\n");
  renameSync(path + ".draft", path);
}

async function submit(urlList: string[]): Promise<Receipt> {
  const body = JSON.stringify({ host: HOST, key: KEY, keyLocation: "https://" + HOST + "/" + KEY + ".txt", urlList });
  const refusals: string[] = [];
  for (const endpoint of ENDPOINTS) {
    try {
      const { status } = await fetch(endpoint, {
        method: "POST", body, headers: { "Content-Type": "application/json; charset=utf-8", "User-Agent": CONFIG.name + "-indexnow" }, signal: AbortSignal.timeout(30000),
      });
      if (ACCEPTED.includes(status)) return { endpoint, status };
      refusals.push(endpoint + " answered HTTP " + status);
    } catch (error) {
      refusals.push(endpoint + " failed: " + (error as Error).message);
    }
  }
  return { reason: refusals.join(", ") };
}

async function send(items: Item[], record: SendRecord, path: string): Promise<boolean> {
  const versions = new Map(items.map(({ url, version }) => [url, version]));
  for (const { url, version } of items) record.waiting[url] = { version, since: record.waiting[url]?.since ?? new Date().toISOString(), reason: "not sent yet" };
  writeRecord(path, record);
  return streamUrls([...versions.keys()], async (urlList) => {
    const receipt = await submit(urlList);
    for (const url of urlList) {
      if ("reason" in receipt) record.waiting[url].reason = receipt.reason;
      else {
        record.sent[url] = { version: versions.get(url)!, at: new Date().toISOString(), ...receipt };
        delete record.waiting[url];
      }
    }
    writeRecord(path, record);
    console.log("reason" in receipt ? "  refused: " + receipt.reason : "  sent " + urlList.length + " to " + receipt.endpoint + ", HTTP " + receipt.status);
    return !("reason" in receipt);
  }, (ms) => new Promise((done) => setTimeout(done, ms)));
}

const USAGE = "Usage: node scripts/indexnow.ts --released-today [--date YYYY-MM-DD] | --sitemap [--live] | <before> <after>\n       each with [--dry-run] [--again] [--record seo/indexnow.json]";

class Usage extends Error {}

function options(argv: string[]) {
  try {
    const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { "released-today": { type: "boolean" }, date: { type: "string" }, sitemap: { type: "boolean" }, live: { type: "boolean" }, "dry-run": { type: "boolean" }, again: { type: "boolean" }, record: { type: "string", default: join(SITE_ROOT, "seo/indexnow.json") } } });
    const modes = [values["released-today"], values.sitemap, positionals.length === 2].filter(Boolean).length;
    if (modes !== 1 || ![0, 2].includes(positionals.length) || (values.live && !values.sitemap) || (values.date !== undefined && !(values["released-today"] && isDay(values.date)))) throw new Error("name one thing to send, and a real day for --date");
    return { values, positionals };
  } catch (error) {
    throw new Usage((error as Error).message + "\n" + USAGE);
  }
}

async function main(argv: string[]): Promise<number> {
  const { values, positionals: [before, after] } = options(argv);
  const today = new Date().toISOString().slice(0, 10), path = resolve(values.record);
  const asked = values.sitemap ? itemsIn(values.live ? await liveSitemaps() : builtSitemaps())
    : values["released-today"] ? modifiedOn(itemsIn(await liveSitemaps()), values.date ?? today)
      : changedItems(before, after);
  const foreign = asked.find(({ url }) => !url.startsWith("https://" + HOST + "/"));
  if (foreign) throw new Error(foreign.url + " is not on " + HOST + ", so this site's key cannot send it");
  const record = readRecord(path), due = dueItems(asked, record, values.again);
  const held = due.filter(({ url }) => record.waiting[url]).length, skipped = asked.length - due.filter(({ url }) => asked.some((item) => item.url === url)).length;
  console.log("IndexNow " + HOST + ": " + due.length + " URLs to send, " + held + " of them refused before, " + skipped + " already accepted");
  for (const { url } of due.slice(0, 20)) console.log("  " + url);
  if (due.length > 20) console.log("  ... and " + (due.length - 20) + " more");
  if (!due.length || values["dry-run"]) return 0;
  if (!KEY) throw new Error("indexNowKey is empty in site.config.json, so nothing can be sent");
  if (await send(due, record, path)) return 0;
  console.error("IndexNow: " + Object.keys(record.waiting).length + " URLs were not accepted. They stay in " + path + ", and the next run sends them again.");
  return 1;
}

if (import.meta.main) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    console.error("IndexNow: " + (error as Error).message.slice(0, 600) + (error instanceof Usage ? "" : "\nNothing more was sent."));
    process.exitCode = error instanceof Usage ? 2 : 1;
  }
}
