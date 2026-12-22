import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { ROOT as WEBSITE_ROOT } from "../../site/lib/paths.ts";
import { articleFiles, articleMeta } from "../../site/lib/release.ts";
import type { Pair } from "./content-types.ts";
import { CONFIG, siteEnv } from "../../site/lib/site-config.ts";

export const ROOT = WEBSITE_ROOT;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const WORD_RE = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;
const SHORTCODE = /\{\{[^}]*\}\}/g;
export const LINK_RE = /(?<!!)\[([^\]]*)\]\(([^)\s]*)(?:\s+"[^"]*")?\)(\{[^}]*\})?/g;
export const FAQ_HEADINGS = CONFIG.editorial.faqHeadings;
export const LANGUAGES = Object.keys(CONFIG.languages);
export const TEXT_FIELDS = ["title", "h1", "short", "kicker", "lede", "description", "blurb"];
export const KNOWN_ROUTES = new Set(CONFIG.knownRoutes);

export class Source {
  path: string;
  text: string;
  meta: Record<string, string>;
  body: string;
  bodyStart: number;
  lang: string;

  constructor(path: string, text: string, meta: Record<string, string>, body: string, bodyStart: number, lang: string) {
    this.path = path;
    this.text = text;
    this.meta = meta;
    this.body = body;
    this.bodyStart = bodyStart;
    this.lang = lang;
  }

  get url(): string {
    return this.meta.path ?? "";
  }

  get slug(): string {
    const base = this.path.split("/").pop() ?? this.path;
    return base.replace(/\.[^.]+$/, "");
  }
}

export function parse(path: string, text: string, folderLang: string | null = null): Source {
  let meta: Record<string, string> = {};
  let body = text;
  let start = 0;
  if (text.startsWith("---\n") && text.slice(4).includes("\n---\n")) {
    const rest = text.slice(4);
    const at = rest.indexOf("\n---\n");
    const head = rest.slice(0, at);
    body = rest.slice(at + 5);
    start = (head.match(/\n/g) ?? []).length + 3;
    for (const line of head.split("\n")) {
      const sep = line.indexOf(":");
      const key = sep >= 0 ? line.slice(0, sep).trim() : line.trim();
      const value = sep >= 0 ? line.slice(sep + 1).trim() : "";
      meta[key] = value;
    }
  }
  meta = articleMeta(meta, (path.split("/").pop() ?? path).replace(/\.[^.]+$/, ""), folderLang);
  return new Source(path, text, meta, body, start, meta.lang ?? "en");
}

export function loadSources(root = ROOT, staged: Record<string, string> = {}): Source[] {
  return articleFiles(root).map(({ file, rel, lang }) => parse(rel, staged[rel] ?? readFileSync(file, "utf8").replace(/\r\n?/g, "\n"), lang));
}

export function stagedTexts(repo: string): Record<string, string> {
  const names = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=AM", "-z", "--", "website/" + CONFIG.paths.content], { cwd: repo, encoding: "utf8" }).split("\0");
  const texts: Record<string, string> = {};
  for (const name of names.filter(Boolean)) {
    if (!name.endsWith(".md")) continue;
    const shown = execFileSync("git", ["show", ":" + name], { cwd: repo, encoding: "utf8" });
    texts[name.replace(/^website\//, "")] = shown;
  }
  return texts;
}

export function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function words(text: string): string[] {
  return [...text.matchAll(WORD_RE)].map((m) => m[0]);
}

export function* bodyLines(src: Source): Generator<[number, string]> {
  let fenced = false;
  const lines = src.body.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("```")) fenced = !fenced;
    else if (!fenced) yield [src.bodyStart + i + 1, line];
  }
}

export function prose(text: string): string {
  let out = text.replace(SHORTCODE, " ");
  out = out.replace(LINK_RE, (_m, label: string) => label);
  return out.replace(/[*_`>#|]/g, " ");
}

export function ownWords(src: Source): number {
  return words(prose((src.meta.lede ?? "") + "\n" + src.body)).length;
}

export function headings(src: Source): [number, number, string][] {
  const found: [number, number, string][] = [];
  for (const [number, line] of bodyLines(src)) {
    const m = /^(#{1,6})\s+(.*?)\s*#*$/.exec(line);
    if (m) found.push([number, m[1].length, m[2]]);
    for (const [, level, text] of line.matchAll(/<h([1-6])\b[^>]*>(.*?)<\/h\1>/gi)) found.push([number, Number(level), text.replace(/<[^>]+>/g, "")]);
  }
  return found;
}

export function links(src: Source): Generator<[number, string, string]> {
  function* gen() {
    for (const [number, line] of bodyLines(src)) {
      for (const m of line.matchAll(LINK_RE)) yield [number, m[1], m[2]] as [number, string, string];
    }
  }
  return gen();
}

export function knownPaths(sources: Source[]): Set<string> {
  const out = new Set<string>(KNOWN_ROUTES);
  for (const s of sources) if (s.url) out.add(s.url);
  return out;
}

export interface FaqEntry { line: number; question: string; answer: [number, string][] }

export function faqEntries(src: Source): FaqEntry[] {
  const entries: FaqEntry[] = [];
  let section = false;
  let current: FaqEntry | null = null;
  for (const [number, line] of bodyLines(src)) {
    const h = /^(#{2,3})\s+(.*?)\s*$/.exec(line);
    if (h && h[1].length === 2) {
      section = FAQ_HEADINGS.includes(fold(h[2]));
      current = null;
      continue;
    }
    if (!section) continue;
    if (h) {
      current = { line: number, question: h[2], answer: [] };
      entries.push(current);
    } else if (current !== null) {
      current.answer.push([number, line]);
    }
  }
  return entries;
}

export function parseIso(value: string): { y: number; m: number; d: number } | null {
  if (!ISO.test(value)) return null;
  const y = Number(value.slice(0, 4)), m = Number(value.slice(5, 7)), d = Number(value.slice(8, 10));
  const probe = new Date(0);
  probe.setUTCFullYear(y, m - 1, d);
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null;
  return { y, m, d };
}

export function isoDate(value: string): Date {
  const parts = parseIso(value);
  if (!parts) throw new Error("not a date: " + value);
  const date = new Date(0);
  date.setUTCFullYear(parts.y, parts.m - 1, parts.d);
  return date;
}

export function addDays(value: string, days: number): string {
  const date = isoDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function todayIso(): string {
  const pinned = siteEnv("TODAY");
  if (pinned) return pinned;
  return new Date().toISOString().slice(0, 10);
}

export type { Pair };
