import type { AstroIntegration } from "astro";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isDay } from "../site/lib/calendar.ts";
import { dropHeldLinks, heldUrls, listArticles, releaseDate, releasedSince } from "../site/lib/release.ts";
import { sitemapImages } from "../site/lib/sitemap-images.ts";
import { hiddenFromSearch, urlFor } from "../scripts/lib/html-reader.ts";
import { recordBundle } from "./build-inputs.ts";
import { writeSitemapsByLanguage } from "./sitemap-by-language.ts";
import { CONFIG, ORIGIN, siteEnv } from "../site/lib/site-config.ts";

const STATE = siteEnv("STATE_FILE") ?? join(process.cwd(), "tools/data/sitemap-lastmod.json");
const UNKNOWN_LIMIT = 20;
const ASSET = /\/_astro\/[^"]+|\?v=[0-9a-f]+/g;
const HIDDEN = /<(script|style)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1>/gi;
const TAG = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const DESCRIPTION = /<meta\b(?=[^>]*\bname="description")[^>]*\bcontent="([^"]*)"/i;
const sha16 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex").slice(0, 16);
const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

type Entry = { hash: string; lastmod: string };
type State = Record<string, Entry>;

const OWN_DATE = /<time\b[^>]*\bdatetime="(\d{4}-\d{2}-\d{2})[^"]*"[^>]*>[^<]*<\/time>/gi;

export function readableDigest(html: string, ownDates: string[] = []): string {
  const description = DESCRIPTION.exec(html)?.[1] ?? "";
  const text = html.replace(HIDDEN, " ").replace(OWN_DATE, (shown, day: string) => (ownDates.includes(day) ? " " : shown)).replace(TAG, " ").replace(/\s+/g, " ").trim();
  return sha16(description + "\n" + text);
}

type ArticleDates = { published: string; updated: string };
export function articleDates(root = process.cwd()): Map<string, ArticleDates> {
  return new Map(listArticles(root).filter((a) => isDay(a.updated.slice(0, 10))).map((a) => [a.path, { published: a.published, updated: a.updated.slice(0, 10) }]));
}

export function lastmodOf(known: Entry | undefined, same: boolean, written: string | undefined, release: string | undefined, today: string): { lastmod: string; guessed: boolean } {
  if (known && same) return { lastmod: known.lastmod, guessed: false };
  const typed = written !== undefined && written <= today && (!known || written > known.lastmod) ? written : undefined;
  return { lastmod: typed ?? release ?? today, guessed: !typed && !release };
}

function* filesUnder(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* filesUnder(p);
    else if (e.isFile()) yield p;
  }
}

function sortKey(url: string): string {
  return (url === "/" ? "0" : "1") + url;
}

export function writeSitemap(root: string, { ci = Boolean(process.env.CI || process.env.WORKERS_CI), site = process.cwd() } = {}) {
  const today = siteEnv("TODAY") ?? new Date().toISOString().slice(0, 10);
  const state: State = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {};
  const released = ci ? releasedSince(state, site, today) : new Map<string, string>();
  const fresh: State = {};
  const warnings: string[] = [];
  const found: { url: string; lastmod: string; images: string[] }[] = [];
  const held = heldUrls(site, today);
  const dated = articleDates(site);
  for (const path of [...filesUnder(root)].filter((p) => p.endsWith(".html")).sort()) {
    let text = readFileSync(path, "utf8");
    if (held.size) {
      const next = dropHeldLinks(text, held);
      if (next !== text) { writeFileSync(path, next); text = next; }
    }
    if (hiddenFromSearch(text)) continue;
    const url = urlFor(relative(root, path).split(sep).join("/"));
    const written = dated.get(url), readable = text.replace(ASSET, "");
    const digest = readableDigest(readable, written ? [written.published, written.updated] : []);
    const known = state[url] ?? state[url + ".html"];
    const same = Boolean(known && [digest, readableDigest(readable)].includes(known.hash));
    const release = same ? undefined : releaseDate(url, text, released);
    const { lastmod, guessed } = lastmodOf(known, same, written?.updated, release, today);
    if (ci && guessed) warnings.push(url);
    fresh[url] = { hash: digest, lastmod };
    found.push({ url, lastmod, images: sitemapImages(text) });
  }
  if (warnings.length > UNKNOWN_LIMIT) {
    throw new Error(warnings.length + " pages are not in tools/data/sitemap-lastmod.json (limit " + UNKNOWN_LIMIT + "), for example "
      + warnings.slice(0, 5).join(", ") + ". Run bun run build in website/ and commit tools/data/sitemap-lastmod.json.");
  }
  found.sort((a, b) => sortKey(a.url).localeCompare(sortKey(b.url)));
  const urls = found.map((p) => "  <url><loc>" + escapeXml(ORIGIN + p.url) + "</loc><lastmod>" + p.lastmod + "</lastmod>"
    + p.images.map((img) => "<image:image><image:loc>" + escapeXml(img) + "</image:loc></image:image>").join("") + "</url>").join("\n");
  writeFileSync(join(root, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
    + urls + "\n</urlset>\n");
  const sortedFresh: State = {};
  for (const key of Object.keys(fresh).sort()) sortedFresh[key] = { hash: fresh[key].hash, lastmod: fresh[key].lastmod };
  if (!siteEnv("STATE_READONLY")) {
    mkdirSync(dirname(STATE), { recursive: true });
    writeFileSync(STATE, JSON.stringify(sortedFresh, null, 1) + "\n");
  }
  return { urls: found.length, warnings };
}

export default function sitemap(): AstroIntegration {
  return {
    name: CONFIG.name + "-sitemap",
    hooks: {
      "astro:config:setup": recordBundle,
      "astro:build:done": async ({ dir, logger }) => {
        const write = CONFIG.sitemap.layout === "by-language" ? writeSitemapsByLanguage : writeSitemap;
        const { urls, warnings } = await write(fileURLToPath(dir));
        logger.info("sitemap.xml: " + urls + " URLs");
        if (warnings.length) logger.warn(warnings.length + " pages are not in tools/data/sitemap-lastmod.json and get today's date: " + warnings.slice(0, 5).join(", "));
      },
    },
  };
}
