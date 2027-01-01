import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { unescapeHtml } from "../../site/lib/py-text.ts";

export function unescape(text: string): string {
  return unescapeHtml(text);
}

export type Tag = { name: string; attrs: Map<string, string> };
type Token = { start: Tag } | { end: string } | { text: string };

const ATTR = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

function tagEnd(html: string, lt: number): number {
  let i = lt + 1;
  while (i < html.length) {
    const c = html.charCodeAt(i);
    if (c === 62) return i;
    if (c === 34 || c === 39) { // " or ': a quoted attribute value may hold ">"
      const close = html.indexOf(c === 34 ? '"' : "'", i + 1);
      if (close < 0) return html.indexOf(">", lt);
      i = close + 1;
      continue;
    }
    i++;
  }
  return html.length;
}

function closeTag(html: string, name: string, from: number): number {
  for (let at = html.indexOf("</", from); at >= 0; at = html.indexOf("</", at + 2)) {
    if (html.slice(at + 2, at + 2 + name.length).toLowerCase() === name) return at;
  }
  return -1;
}

export function* tokens(html: string): Generator<Token> {
  let i = 0;
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf("<", i);
    if (lt < 0) { yield { text: html.slice(i) }; return; }
    if (lt > i) yield { text: html.slice(i, lt) };
    if (html.startsWith("<!--", lt)) { const e = html.indexOf("-->", lt); i = e < 0 ? n : e + 3; continue; }
    if (html.startsWith("<!", lt)) { i = html.indexOf(">", lt) + 1; continue; }
    const gt = tagEnd(html, lt);
    i = gt + 1;
    let at = lt + 1;
    if (html.charCodeAt(at) === 47) { // '/'
      let end = gt;
      while (end > at + 1 && html.charCodeAt(end - 1) <= 32) end--;
      yield { end: html.slice(at + 1, end).toLowerCase() };
      continue;
    }
    const nameStart = at;
    while (at < gt) {
      const c = html.charCodeAt(at);
      if (c <= 32 || c === 47 || c === 62) break;
      at++;
    }
    if (at === nameStart) {

      yield { text: "<" };
      i = lt + 1;
      continue;
    }
    const name = html.slice(nameStart, at).toLowerCase();
    const attrs = new Map<string, string>();
    while (at < gt) {
      let c = html.charCodeAt(at);
      if (c <= 32 || c === 47) { at++; continue; }
      const keyStart = at;
      while (at < gt) {
        c = html.charCodeAt(at);
        if (c <= 32 || c === 61 || c === 47 || c === 62 || c === 34 || c === 39) break;
        at++;
      }
      if (at === keyStart) { at++; continue; }
      const key = html.slice(keyStart, at).toLowerCase();
      while (at < gt && html.charCodeAt(at) <= 32) at++;
      let value = "";
      if (at < gt && html.charCodeAt(at) === 61) {
        at++;
        while (at < gt && html.charCodeAt(at) <= 32) at++;
        c = html.charCodeAt(at);
        if (c === 34 || c === 39) {
          const quote = c === 34 ? "\"" : "'";
          const valueStart = at + 1;
          const close = html.indexOf(quote, valueStart);
          const valueEnd = close < 0 || close > gt ? gt : close;
          value = html.slice(valueStart, valueEnd);
          at = valueEnd + 1;
        } else {
          const valueStart = at;
          while (at < gt) {
            c = html.charCodeAt(at);
            if (c <= 32 || c === 62) break;
            at++;
          }
          value = html.slice(valueStart, at);
        }
        if (value.includes("&")) value = unescape(value);
      }
      attrs.set(key, value);
    }
    yield { start: { name, attrs } };
    if (name === "script" || name === "style") {
      const close = closeTag(html, name, i);
      const end = close < 0 ? n : close;
      if (end > i) yield { text: html.slice(i, end) };
      i = end;
    }
  }
}

const MAY_HIDE = /<meta\b[^>]*\b(?:noindex|none)\b/i;

export const closes = (rules: string): boolean => /(?:^|[\s,:])(?:noindex|none)(?=$|[\s,])/i.test(rules.replace(/max-image-preview\s*:\s*\w+/gi, ""));

export const hides = (name: string, content: string): boolean => /^(?:robots|googlebot)$/i.test(name.trim()) && closes(content);

export function hiddenFromSearch(html: string): boolean {
  if (!MAY_HIDE.test(html)) return false;
  for (const t of tokens(html)) if ("start" in t && t.start.name === "meta" && hides(t.start.attrs.get("name") ?? "", t.start.attrs.get("content") ?? "")) return true;
  return false;
}

export function urlFor(rel: string): string {
  if (rel.endsWith("index.html")) return "/" + rel.slice(0, -"index.html".length);
  return "/" + rel.slice(0, -".html".length);
}

export class Page {
  url: string;
  text: string;
  path: string;
  private parsed = false;
  private _title: string | null = null;
  private _description: string | null = null;
  private _canonical: string | null = null;
  private _noindex = false;
  private _alternates = new Map<string, string>();
  private _links: [kind: string, value: string][] = [];
  private _srcsets: string[] = [];
  private _printableCards: string[] = [];
  private _printablePreviews: string[] = [];
  private _jsonLd: string[] = [];

  constructor(path: string, root: string) {
    this.path = path;
    this.url = urlFor(relative(root, path).split(sep).join("/"));

    const raw = readFileSync(path, "utf8");
    this.text = raw.includes("\r") ? raw.replace(/\r\n?/g, "\n") : raw;
  }

  private parse(): void {
    if (this.parsed) return;
    this.parsed = true;
    let inside: "title" | "ld" | null = null;
    let buffer: string[] = [];
    const links = this._links;
    const srcsets = this._srcsets;
    for (const t of tokens(this.text)) {
      if ("text" in t) { if (inside) buffer.push(inside === "title" ? unescape(t.text) : t.text); continue; }
      if ("end" in t) {
        if (inside === "title" && t.end === "title") { this._title = buffer.join("").trim(); inside = null; }
        else if (inside === "ld" && t.end === "script") { this._jsonLd.push(buffer.join("")); inside = null; }
        continue;
      }
      const { name, attrs: a } = t.start;
      const get = (k: string) => a.get(k) ?? "";
      if (name === "title") { inside = "title"; buffer = []; }
      else if (name === "script" && a.get("type") === "application/ld+json") { inside = "ld"; buffer = []; }
      else if (name === "meta") {
        if (a.get("name") === "description") this._description = get("content");
        else if (hides(get("name"), get("content"))) this._noindex = true;
        else if (a.get("property") === "og:image") links.push(["og:image", get("content")]);
      } else if (name === "link") {
        const rel = get("rel");
        if (rel === "canonical") this._canonical = a.get("href") ?? null;
        else if (rel === "alternate" && a.get("hreflang")) this._alternates.set(get("hreflang"), get("href"));
        else if (a.get("href")) links.push(["href", get("href")]);
      }
      if (name === "img" && a.has("data-printable-card") && a.get("src")) this._printableCards.push(get("src"));
      if (name === "img" && a.has("data-printable-preview") && a.get("src")) this._printablePreviews.push(get("src"));
      if ((name === "img" || name === "source") && a.get("srcset")) srcsets.push(get("srcset"));
      if (name === "link" && a.get("rel") === "preload" && a.get("as") === "image" && a.get("imagesrcset")) srcsets.push(get("imagesrcset"));
      if (name !== "link") for (const k of ["href", "src", "data-pin-media"]) if (a.get(k)) links.push([k, get(k)]);
    }
  }

  get title() { this.parse(); return this._title; }
  get description() { this.parse(); return this._description; }
  get canonical() { this.parse(); return this._canonical; }
  get noindex() { this.parse(); return this._noindex; }
  get alternates() { this.parse(); return this._alternates; }
  get links() { this.parse(); return this._links; }
  get srcsets() { this.parse(); return this._srcsets; }
  get printableCards() { this.parse(); return this._printableCards; }
  get printablePreviews() { this.parse(); return this._printablePreviews; }
  get jsonLd() { this.parse(); return this._jsonLd; }
  get indexable() { return !this.noindex; }
}

const filesCache = new Map<string, string[]>();

function allFiles(root: string): string[] {
  let cached = filesCache.get(root);
  if (cached) return cached;
  let out: string[] = [];
  let fast = false;
  try {
    const entries = readdirSync(root, { recursive: true, withFileTypes: true });
    const found: string[] = [];
    let link = false;
    for (const entry of entries) {
      if (entry.isSymbolicLink()) { link = true; break; }
      if (entry.isFile()) found.push(join(entry.parentPath, entry.name));
    }
    if (!link) { out = found; fast = true; }
  } catch { /* fall back to the symlink-aware walk */ }
  const seen = new Set<string>();
  const walk = (dir: string, real: string | null) => {
    if (real !== null) {
      if (seen.has(real)) return;
      seen.add(real);
    }
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      let directory = e.isDirectory();
      let file = e.isFile();
      let targetReal: string | null = null;
      if (e.isSymbolicLink()) {
        try {
          const target = statSync(p);
          directory = target.isDirectory();
          file = target.isFile();
          if (directory) targetReal = realpathSync(p);
        } catch {
          continue;
        }
      }
      if (directory) walk(p, targetReal);
      else if (file) out.push(p);
    }
  };
  if (!fast) {
    let rootReal: string;
    try { rootReal = realpathSync(root); } catch { return []; }
    walk(root, rootReal);
  }
  const parts = new Map<string, string[]>();
  const partsOf = (p: string) => {
    let value = parts.get(p);
    if (!value) parts.set(p, value = relative(root, p).split(sep));
    return value;
  };
  out.sort((x, y) => {
    const a = partsOf(x), b = partsOf(y);
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
    return a.length - b.length;
  });
  filesCache.set(root, out);
  return out;
}

export function files(root: string, ext: string): string[] {
  return allFiles(root).filter((p) => p.endsWith(ext));
}

export function pages(root: string): Page[] {
  return files(root, ".html").map((p) => new Page(p, root));
}
