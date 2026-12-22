import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CONFIG, HOST } from "../site/lib/site-config.ts";

const SITE_ROOT = join(import.meta.dirname, "..");
const KEY = CONFIG.indexNowKey;
const STATE = "tools/data/sitemap-lastmod.json";
const ENDPOINTS = ["https://api.indexnow.org/indexnow", "https://www.bing.com/indexnow"];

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

export function changedUrls(before: string, after: string): string[] {
  if (!before || /^0+$/.test(before)) return [];
  const old = readState(before);
  const now = readState(after);
  return Object.keys(now).filter((url) => !old[url] || old[url].hash !== now[url].hash)
    .sort((a, b) => (legacyPath(a) < legacyPath(b) ? -1 : 1));
}

export function sitemapUrls(): string[] {
  const read = (name: string) => readFileSync(join(SITE_ROOT, CONFIG.paths.built, name), "utf8");
  if (!existsSync(join(SITE_ROOT, CONFIG.paths.built, "sitemap.xml"))) return [];
  const index = read("sitemap.xml");
  return urlsIn(/<sitemapindex/i.test(index) ? urlsIn([index]).map((url) => read(new URL(url).pathname)) : [index]);
}

export function urlsIn(sitemaps: string[]): string[] {
  return sitemaps.flatMap((xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
}

export function urlsModifiedOn(sitemaps: string[], day: string): string[] {
  const out: string[] = [];
  for (const xml of sitemaps) {
    for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
      const loc = /<loc>([^<]+)<\/loc>/.exec(m[1])?.[1];
      const mod = /<lastmod>([^<]+)<\/lastmod>/.exec(m[1])?.[1];
      if (loc && mod && mod.slice(0, 10) === day && !out.includes(loc)) out.push(loc);
    }
  }
  return out;
}

async function liveSitemaps(): Promise<string[]> {
  const get = async (url: string) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { "User-Agent": CONFIG.name + "-indexnow" } });
    if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
    return response.text();
  };
  const index = await get("https://" + HOST + "/sitemap.xml");
  if (!/<sitemapindex/i.test(index)) return [index];
  const maps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  return Promise.all(maps.map(get));
}

export const STREAM_SIZE = 20;
const STREAM_PAUSE_MS = 3000;

export async function streamUrls(urls: string[], post: (urlList: string[]) => Promise<void>, sleep: (ms: number) => Promise<void>): Promise<void> {
  const unique = [...new Set(urls)];
  for (let start = 0; start < unique.length; start += STREAM_SIZE) {
    if (start > 0) await sleep(STREAM_PAUSE_MS);
    await post(unique.slice(start, start + STREAM_SIZE));
  }
}

async function send(name: string, urls: string[], dry: boolean): Promise<void> {
  console.log("IndexNow " + name + ": " + urls.length + " URLs");
  for (const url of urls.slice(0, 20)) console.log("  " + url);
  if (urls.length > 20) console.log("  ... and " + (urls.length - 20) + " more");
  if (dry) return;
  await streamUrls(urls, async (urlList) => {
    const body = JSON.stringify({ host: name, key: KEY, keyLocation: "https://" + name + "/" + KEY + ".txt", urlList });
    for (const endpoint of ENDPOINTS) {
      try {
        const response = await fetch(endpoint, {
          method: "POST", body, headers: { "Content-Type": "application/json; charset=utf-8", "User-Agent": CONFIG.name + "-indexnow" }, signal: AbortSignal.timeout(30000),
        });
        if (response.status < 400) { console.log("  sent " + urlList.length + " to " + endpoint + ", HTTP " + response.status); return; }
        console.log("  " + endpoint + " returned HTTP " + response.status + ": " + response.statusText);
      } catch (error) {
        console.log("  " + endpoint + " failed: " + (error as Error).message);
      }
    }
  }, (ms) => new Promise((resolve) => setTimeout(resolve, ms)));
}

async function main(argv: string[]): Promise<void> {
  const dry = argv.includes("--dry-run");
  let urls: string[] = [];
  if (argv.includes("--sitemap")) {
    try {
      urls = argv.includes("--live") ? urlsIn(await liveSitemaps()) : sitemapUrls();
    } catch (error) {
      console.log("IndexNow: could not read the live sitemap: " + (error as Error).message);
      return;
    }
  } else if (argv.includes("--released-today")) {
    const at = argv.indexOf("--date");
    const day = at >= 0 ? argv[at + 1] : new Date().toISOString().slice(0, 10);
    try {
      urls = urlsModifiedOn(await liveSitemaps(), day);
    } catch (error) {
      console.log("IndexNow: could not read the live sitemap: " + (error as Error).message);
      return;
    }
  } else {
    const positional = argv.filter((a) => !a.startsWith("--") && (argv[argv.indexOf(a) - 1] !== "--date"));
    const [before, after] = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1] === "--date"));
    void positional;
    try {
      urls = changedUrls(before ?? "", after ?? "").map((p) => "https://" + HOST + p);
    } catch (error) {
      const e = error as { stderr?: string; message: string };
      console.log("IndexNow: could not diff " + before + ".." + after + ": " + (e.stderr || e.message).trim().slice(0, 200));
      return;
    }
  }
  if (!urls.length) { console.log("IndexNow: no changed pages."); return; }
  await send(HOST, urls, dry);
}

if (import.meta.main) {
  try { await main(process.argv.slice(2)); }
  catch (error) { console.log("IndexNow: " + (error as Error).message); }
}
