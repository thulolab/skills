import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { CONTENT, ROOT } from "./paths.ts";
import { envName, OTHER_LANGS, siteEnv } from "./site-config.ts";

export const LANGS = OTHER_LANGS;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function today(): string {
  const pinned = siteEnv("TODAY");
  if (pinned !== undefined) {
    if (!ISO.test(pinned)) throw new Error(envName("TODAY") + ' must be YYYY-MM-DD, got "' + pinned + '"');
    return pinned;
  }
  return new Date().toISOString().slice(0, 10);
}

export function isReleased(published: string, now: string = today()): boolean {
  return Boolean(ISO.test(published)) && published <= now;
}

export interface Listed {
  lang: string;
  slug: string;
  path: string;
  published: string;
  updated: string;
  file: string;
  meta: Record<string, string>;
}

export function frontMatter(text: string): Record<string, string> {
  const clean = text.replace(/\r\n?/g, "\n");
  if (!clean.startsWith("---\n") || !clean.slice(4).includes("\n---\n")) return {};
  const head = clean.slice(4).split("\n---\n", 1)[0];
  const meta: Record<string, string> = {};
  for (const line of head.split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return meta;
}

export function listArticles(root: string = ROOT): Listed[] {
  const dir = resolve(root, "content");
  if (!existsSync(dir)) return [];
  const out: Listed[] = [];
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".md")).sort()) {
    const file = join(dir, name);
    const meta = frontMatter(readFileSync(file, "utf8"));
    const slug = name.slice(0, -3);
    out.push({
      lang: meta.lang ?? "en",
      slug,
      path: meta.path ?? "/" + slug + "/",
      published: meta.published ?? "",
      updated: meta.updated ?? meta.published ?? "",
      file,
      meta,
    });
  }
  return out;
}

export function heldArticles(root: string = ROOT, now: string = today()): Listed[] {
  return listArticles(root).filter((a) => !isReleased(a.published, now));
}

export function urlOf(article: Listed): string {
  return article.path;
}

let heldCache: { key: string; urls: Set<string> } | undefined;

export function heldUrls(root: string = ROOT, now: string = today()): Set<string> {
  const key = root + "|" + now;
  if (heldCache?.key !== key) heldCache = { key, urls: new Set(heldArticles(root, now).map((a) => a.path)) };
  return heldCache.urls;
}

const LINK = /<a\s+([^>]*?)href="(\/[^"#?]+)"([^>]*)>([\s\S]*?)<\/a>/g;

export function dropHeldLinks(html: string, held: Set<string>): string {
  if (!held.size) return html;
  return html.replace(LINK, (whole, pre: string, href: string, post: string, text: string) => (held.has(href) ? "<span data-held-link>" + text + "</span>" : whole));
}
