import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { files, pages } from "../scripts/lib/html-reader.ts";
import { releaseDate, releasedSince } from "../site/lib/release.ts";
import { CONFIG, ORIGIN, OTHER_LANGS, siteEnv } from "../site/lib/site-config.ts";
import { sitemapImages } from "../site/lib/sitemap-images.ts";

const UNKNOWN_LIMIT = 20;
const ASSET_URLS = /(\/_astro\/[^"]+|\?v=[0-9a-f]+)/g;
const ISO_LASTMOD = /<lastmod>([^<]+)<\/lastmod>/g;

type Entry = { hash: string; lastmod: string; published?: string; at?: string };
type State = Record<string, Entry>;
type SortKey = (string | number)[];
export interface PageModule {
  sortKey(url: string): SortKey;
  stripDates(html: string): string;
  addDates(html: string, published: string, modified: string): string;
}

const PLAIN: PageModule = { sortKey: (url) => [url === "/" ? 0 : 1, url], stripDates: (html) => html, addDates: (html) => html };
const sha16 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex").slice(0, 16);
const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const languageOf = (url: string) => OTHER_LANGS.find((l) => url.split("/")[1] === l) ?? "en";

function compare(a: SortKey, b: SortKey): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}

function stateJson(state: State): string {
  const sorted = Object.fromEntries(Object.keys(state).sort().map((url) => [url, Object.fromEntries(Object.entries(state[url]).sort(([a], [b]) => (a < b ? -1 : 1)))]));
  return JSON.stringify(sorted, null, 1).replace(/[^\x00-\x7e]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")) + "\n";
}

function clock(): Date {
  const pinned = siteEnv("TODAY");
  return pinned ? new Date(pinned + "T08:00:00Z") : new Date();
}

async function pageModule(): Promise<PageModule> {
  if (!CONFIG.sitemap.pageModule) return PLAIN;
  return { ...PLAIN, ...(await import(pathToFileURL(resolve(process.cwd(), CONFIG.sitemap.pageModule)).href)) };
}

export async function writeSitemapsByLanguage(root: string, { ci = Boolean(process.env.CI || process.env.WORKERS_CI), now = clock(), module = undefined as PageModule | undefined, site = process.cwd() } = {}) {
  const { sortKey, stripDates, addDates } = module ?? (await pageModule());
  const stateFile = siteEnv("STATE_FILE") ?? join(process.cwd(), "tools/data/sitemap-lastmod.json");
  const state: State = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, "utf8")) : {};
  const nowIso = now.toISOString().replace(/\.\d{3}Z$/, "Z");
  const today = nowIso.slice(0, 10);
  const released = ci ? releasedSince(state, site, today) : new Map<string, string>();
  const fresh: State = {};
  const warnings: string[] = [];
  const groups = new Map<string, string[]>();
  const add = (name: string, entry: string) => groups.set(name, [...(groups.get(name) ?? []), entry]);
  const listed = pages(root).filter((p) => p.indexable).sort((a, b) => compare(sortKey(a.url), sortKey(b.url)));
  for (const page of listed) {
    const hash = sha16(stripDates(page.text).replace(ASSET_URLS, ""));
    const known = state[page.url];
    const same = known?.hash === hash;
    const release = same ? undefined : releaseDate(page.url, page.text, released);
    if (ci && !same && !release) warnings.push(page.url);
    const lastmod = same ? known.lastmod : release ?? today;
    const published = known?.published || lastmod;
    const at = same && (known.at ?? "").startsWith(lastmod) ? known.at! : lastmod === today ? nowIso : lastmod;
    fresh[page.url] = { hash, lastmod, published: published < lastmod ? published : lastmod, at };
    const dated = addDates(page.text, fresh[page.url].published!, at);
    if (dated !== page.text) writeFileSync(page.path, dated);
    const alternates = [...page.alternates].map(([lang, href]) => '\n    <xhtml:link rel="alternate" hreflang="' + lang + '" href="' + href + '"/>').join("");
    const images = sitemapImages(dated).map((url) => "\n    <image:image><image:loc>" + escapeXml(url) + "</image:loc></image:image>").join("");
    add(languageOf(page.url), "  <url>\n    <loc>" + ORIGIN + page.url + "</loc>" + alternates + "\n    <lastmod>" + lastmod + "</lastmod>" + images + "\n  </url>");
  }
  for (const pdf of files(root, ".pdf")) {
    const url = "/" + relative(root, pdf).split(sep).join("/");
    const hash = sha16(readFileSync(pdf));
    const known = state[url];
    const same = known?.hash === hash && Boolean(known.lastmod);
    if (ci && !same) warnings.push(url);
    fresh[url] = { hash, lastmod: same ? known.lastmod : today };
    add(languageOf(url) + "-pdf", "  <url>\n    <loc>" + ORIGIN + url + "</loc>\n    <lastmod>" + fresh[url].lastmod + "</lastmod>\n  </url>");
  }
  if (warnings.length > UNKNOWN_LIMIT) {
    throw new Error(warnings.length + " pages are not in tools/data/sitemap-lastmod.json (limit " + UNKNOWN_LIMIT + "), for example "
      + warnings.slice(0, 5).join(", ") + ". Run bun run build in website/ and commit tools/data/sitemap-lastmod.json.");
  }
  for (const old of readdirSync(root)) if (/^sitemap-.*\.xml$/.test(old)) unlinkSync(join(root, old));
  const index: string[] = [];
  let urls = 0;
  for (const group of Object.keys(CONFIG.languages).flatMap((lang) => [lang, lang + "-pdf"])) {
    const entries = groups.get(group);
    if (!entries) continue;
    const name = "sitemap-" + group + ".xml";
    writeFileSync(join(root, name), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + entries.join("\n") + "\n</urlset>\n");
    const newest = [...entries.join("").matchAll(ISO_LASTMOD)].map((m) => m[1]).sort().at(-1);
    index.push("  <sitemap>\n    <loc>" + ORIGIN + "/" + name + "</loc>\n    <lastmod>" + newest + "</lastmod>\n  </sitemap>");
    urls += entries.length;
  }
  writeFileSync(join(root, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + index.join("\n") + "\n</sitemapindex>\n");
  if (!ci && !siteEnv("STATE_READONLY")) writeFileSync(stateFile, stateJson(fresh));
  return { urls, warnings };
}
