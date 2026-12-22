import type { AstroIntegration } from "astro";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { dropHeldLinks, heldUrls } from "../site/lib/release.ts";
import { CONFIG, ORIGIN, siteEnv } from "../site/lib/site-config.ts";

const STATE = siteEnv("STATE_FILE") ?? join(process.cwd(), "tools/data/sitemap-lastmod.json");
const UNKNOWN_LIMIT = 20;
const IMG = /<img\b[^>]*\bsrc="(\/[^"]+)"/g;
const NOINDEX = /<meta\b(?=[^>]*\bname="robots")(?=[^>]*\bcontent="[^"]*noindex)[^>]*>/i;
const ASSET = /\/_astro\/[^"]+|\?v=[0-9a-f]+/g;
const HIDDEN = /<(script|style)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1>/gi;
const TAG = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const DESCRIPTION = /<meta\b(?=[^>]*\bname="description")[^>]*\bcontent="([^"]*)"/i;
const CONTENT = join(process.cwd(), "content");
const sha16 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex").slice(0, 16);
const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

type Entry = { hash: string; lastmod: string };
type State = Record<string, Entry>;

export function readableDigest(html: string): string {
  const description = DESCRIPTION.exec(html)?.[1] ?? "";
  const text = html.replace(HIDDEN, " ").replace(TAG, " ").replace(/\s+/g, " ").trim();
  return sha16(description + "\n" + text);
}

export function articleDates(dir = CONTENT): Map<string, string> {
  const dates = new Map<string, string>();
  if (!existsSync(dir)) return dates;
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".md"))) {
    const head = readFileSync(join(dir, name), "utf8").split(/^---$/m)[1] ?? "";
    const path = /^path:\s*(\S+)/m.exec(head)?.[1];
    const updated = /^updated:\s*(\d{4}-\d{2}-\d{2})/m.exec(head)?.[1] ?? /^published:\s*(\d{4}-\d{2}-\d{2})/m.exec(head)?.[1];
    if (path && updated) dates.set(path, updated);
  }
  return dates;
}

function* filesUnder(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* filesUnder(p);
    else if (e.isFile()) yield p;
  }
}

function urlFor(root: string, path: string): string {
  const rel = relative(root, path).split("\\").join("/");
  return rel.endsWith("index.html") ? "/" + rel.slice(0, -"index.html".length) : "/" + rel;
}

function sortKey(url: string): string {
  return (url === "/" ? "0" : "1") + url;
}

function pageImages(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(IMG)) {
    const src = m[1];
    if (src.startsWith("/")) out.add(ORIGIN + src);
  }
  return [...out];
}

export function writeSitemap(root: string, { ci = Boolean(process.env.CI || process.env.WORKERS_CI) } = {}) {
  const today = siteEnv("TODAY") ?? new Date().toISOString().slice(0, 10);
  const state: State = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {};
  const fresh: State = {};
  const warnings: string[] = [];
  const found: { url: string; lastmod: string; images: string[] }[] = [];
  const held = heldUrls();
  const dated = articleDates();
  for (const path of [...filesUnder(root)].filter((p) => p.endsWith(".html")).sort()) {
    let text = readFileSync(path, "utf8");
    if (held.size) {
      const next = dropHeldLinks(text, held);
      if (next !== text) { writeFileSync(path, next); text = next; }
    }
    if (NOINDEX.test(text)) continue;
    const url = urlFor(root, path);
    const digest = readableDigest(text.replace(ASSET, ""));
    const known = state[url];
    const same = Boolean(known && known.hash === digest);
    const written = dated.get(url);
    if (ci && !same && !written) warnings.push(url);
    const lastmod = written ?? (same ? known.lastmod : today);
    fresh[url] = { hash: digest, lastmod };
    found.push({ url, lastmod, images: pageImages(text) });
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
      "astro:build:done": ({ dir, logger }) => {
        const { urls, warnings } = writeSitemap(fileURLToPath(dir));
        logger.info("sitemap.xml: " + urls + " URLs");
        if (warnings.length) logger.warn(warnings.length + " pages are not in tools/data/sitemap-lastmod.json and get today's date: " + warnings.slice(0, 5).join(", "));
      },
    },
  };
}
