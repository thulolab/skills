import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { ROOT } from "./paths.ts";
import { CONFIG, envName, ORIGIN, OTHER_LANGS, siteEnv } from "./site-config.ts";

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

export interface ArticleFile { file: string; rel: string; slug: string; lang: string | null }

export function articleFiles(root: string = ROOT): ArticleFile[] {
  const { content, article } = CONFIG.paths;
  const folders: [rel: string, lang: string | null][] = article ? [[content, "en"], ...OTHER_LANGS.map((l): [string, string] => [content + "/" + l, l])] : [[content, null]];
  if (!existsSync(resolve(root, content))) throw new Error(content + " does not exist in " + root + ", so no article can be read. Set paths.content in site.config.json to the folder the articles are in.");
  const out: ArticleFile[] = [];
  for (const [folder, lang] of folders) {
    const dir = resolve(root, folder);
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (!entry.name.endsWith(".md")) continue;
      if (entry.isSymbolicLink()) throw new Error(folder + "/" + entry.name + " is a symbolic link. Commit the article itself.");
      out.push({ file: join(dir, entry.name), rel: folder + "/" + entry.name, slug: entry.name.slice(0, -3), lang });
    }
  }
  return out;
}

export function articleMeta(raw: Record<string, string>, slug: string, folderLang: string | null): Record<string, string> {
  const meta = { ...raw };
  for (const [key, from] of Object.entries(CONFIG.frontMatter.fields)) {
    if (raw[from] === undefined) delete meta[key];
    else meta[key] = raw[from];
  }
  if (folderLang !== null) {
    meta.lang = folderLang;
    meta.path = (folderLang === "en" ? "" : "/" + folderLang) + CONFIG.paths.article.replace("{slug}", raw.slug ?? slug);
  }
  return meta;
}

export function listArticles(root: string = ROOT): Listed[] {
  return articleFiles(root).map(({ file, slug, lang }) => {
    const meta = articleMeta(frontMatter(readFileSync(file, "utf8")), slug, lang);
    return {
      lang: meta.lang ?? "en",
      slug,
      path: meta.path ?? "/" + slug + "/",
      published: meta.published ?? "",
      updated: meta.updated ?? meta.published ?? "",
      file,
      meta,
    };
  });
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

export function releasedSince(state: Record<string, { lastmod: string }>, root: string = ROOT, now: string = today()): Map<string, string> {
  const recorded = Object.values(state).reduce((newest, entry) => (entry.lastmod > newest ? entry.lastmod : newest), "");
  if (!recorded || recorded >= now) return new Map();
  return new Map(listArticles(root).filter((a) => isReleased(a.published, now) && a.published > recorded && !state[a.path]).map((a) => [a.path, a.published]));
}

const TARGET = /<a\s[^>]*?href="([^"#?]+)/g;

export function releaseDate(url: string, html: string, released: Map<string, string>): string | undefined {
  if (!released.size) return undefined;
  const own = released.get(url);
  if (own) return own;
  const dates = [...html.matchAll(TARGET)].flatMap(([, href]) => released.get(href.startsWith(ORIGIN + "/") ? href.slice(ORIGIN.length) : href) ?? []);
  return dates.sort().at(-1);
}

const LINK = /<a\s+([^>]*?)href="(\/[^"#?]+)"([^>]*)>([\s\S]*?)<\/a>/g;

export function dropHeldLinks(html: string, held: Set<string>): string {
  if (!held.size) return html;
  return html.replace(LINK, (whole, pre: string, href: string, post: string, text: string) => (held.has(href) ? "<span data-held-link>" + text + "</span>" : whole));
}
