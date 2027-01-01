import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { isDay } from "./calendar.ts";
import { ROOT } from "./paths.ts";
import { textDigest } from "./text-digest.ts";
import { CONFIG, envName, ORIGIN, OTHER_LANGS, siteEnv } from "./site-config.ts";

export const LANGS = OTHER_LANGS;

export const realDay = (): string => new Date().toISOString().slice(0, 10);

export const certificateDay = (day = realDay()): string => [day, new Date().toLocaleDateString("sv-SE")].sort()[0];

export function today(): string {
  const pinned = siteEnv("TODAY");
  if (pinned !== undefined) {
    if (!isDay(pinned)) throw new Error(envName("TODAY") + ' must be a real day written YYYY-MM-DD, got "' + pinned + '"');
    return pinned;
  }
  return realDay();
}

export function isReleased(published: string, now: string = today()): boolean {
  return isDay(published) && published <= now;
}

export interface Listed {
  lang: string;
  slug: string;
  path: string;
  published: string;
  updated: string;
  file: string;
  meta: Record<string, string>;
  reviewed: boolean;
  text: string;
  readText: string | null;
}

export function mondayOf(day: string): string {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

export const groupOf = (article: { path: string; meta: Record<string, string> }): string =>
  [article.path, ...(article.meta.alternates ?? "").split(/\s+/).map((pair) => pair.split("=")[1]).filter(Boolean)].sort()[0];

export const isOut = (article: Listed, now: string = today()): boolean => article.reviewed && isReleased(article.published, now);

export const reviewNote = (): string => CONFIG.release.reviews
  ? "Articles dated from " + CONFIG.release.reviewedFrom + " on need a review of their text. Older ones need none."
  : "This site asks for no review: release.reviews is empty in site.config.json, so an article goes out on its date with nobody having read it for this check.";

type Review = { reviewed: boolean; readText: string | null };

function reviewGate(root: string): (rel: string, published: string, text: string) => Review {
  const { reviews, reviewedFrom } = CONFIG.release;
  if (!reviews) return () => ({ reviewed: true, readText: null });
  if (!isDay(reviewedFrom)) throw new Error("release.reviewedFrom in site.config.json must be YYYY-MM-DD: the day from which an article needs a review to go live.");
  const file = resolve(root, reviews);
  if (!existsSync(file)) throw new Error(reviews + " does not exist in " + root + ", so no review can be read. Set release.reviews in site.config.json to the file that records them.");
  const passed = JSON.parse(readFileSync(file, "utf8"));
  return (rel, published, text) => {
    const readText = Object.hasOwn(passed, rel) ? passed[rel]?.text : null;
    if (readText !== null && !/^[0-9a-f]{16}$/.test(readText ?? "")) throw new Error(reviews + ": the review of " + rel + ' does not say which text was read. A new review holds "text": "' + text + '" for the text as it is now. For reviews of an older kit run certify.mjs migrate of thulolab-seo with --by "<name>".');
    return { reviewed: (isDay(published) && published < reviewedFrom) || readText === text, readText };
  };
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
  const reviewOf = reviewGate(root);
  return articleFiles(root).map(({ file, rel, slug, lang }) => {
    const raw = readFileSync(file, "utf8"), text = textDigest(raw), meta = articleMeta(frontMatter(raw), slug, lang);
    return {
      lang: meta.lang ?? "en",
      slug,
      path: meta.path ?? "/" + slug + "/",
      published: meta.published ?? "",
      updated: meta.updated ?? meta.published ?? "",
      file,
      meta,
      text,
      ...reviewOf(rel, meta.published ?? "", text),
    };
  });
}

export function lastWaiting(root: string = ROOT, now: string = today()): string | null {
  const articles = listArticles(root).filter((a) => a.meta.draft !== "yes");
  const undated = articles.find((a) => a.published !== "" && a.published !== "queue" && !isDay(a.published));
  if (undated) throw new Error(undated.file + ": published " + undated.published + " is not a real day, so the last release day cannot be read.");
  return articles.filter((a) => isDay(a.published) && a.published > now && a.reviewed).map((a) => a.published).sort().at(-1) ?? null;
}

export function heldArticles(root: string = ROOT, now: string = today()): Listed[] {
  return listArticles(root).filter((a) => !isOut(a, now));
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
  return new Map(listArticles(root).filter((a) => isOut(a, now) && a.published > recorded && !state[a.path]).map((a) => [a.path, a.published]));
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
