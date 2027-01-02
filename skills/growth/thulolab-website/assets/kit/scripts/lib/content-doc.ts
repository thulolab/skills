import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fold } from "./content-text.ts";
import { hides } from "./html-reader.ts";

const VOID = new Set(["meta", "link", "img", "br", "hr", "input", "source", "area", "base", "col", "embed", "wbr"]);
const SKIP = new Set(["script", "style", "svg", "noscript"]);
const INLINE = new Set(["a", "em", "strong", "q", "span", "cite", "time", "code", "b", "i", "small", "abbr", "mark", "sup", "sub", "u"]);
const WORD = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;
const ATTR = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

type Attrs = Record<string, string | null>;
type Entry = { tag: string; attrs: Attrs; text: string[]; hidden: boolean; clean?: string };
type Token = { type: "start"; name: string; attrs: Attrs; selfClose: boolean } | { type: "end"; name: string } | { type: "text"; text: string };

function tagEnd(html: string, lt: number): number {
  let i = lt + 1;
  while (i < html.length) {
    const c = html.charCodeAt(i);
    if (c === 62) return i;
    if (c === 34 || c === 39) {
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

function* tokens(html: string): Generator<Token> {
  let i = 0;
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf("<", i);
    if (lt < 0) { yield { type: "text", text: html.slice(i) }; return; }
    if (lt > i) yield { type: "text", text: html.slice(i, lt) };
    if (html.startsWith("<!--", lt)) { const e = html.indexOf("-->", lt); i = e < 0 ? n : e + 3; continue; }
    if (html.startsWith("<!", lt)) { const e = html.indexOf(">", lt); i = e < 0 ? n : e + 1; continue; }
    const gt = tagEnd(html, lt);
    i = gt + 1;
    let at = lt + 1;
    if (html.charCodeAt(at) === 47) {
      let end = gt;
      while (end > at + 1 && html.charCodeAt(end - 1) <= 32) end--;
      yield { type: "end", name: html.slice(at + 1, end).toLowerCase() };
      continue;
    }
    const nameStart = at;
    while (at < gt) {
      const c = html.charCodeAt(at);
      if (c <= 32 || c === 47 || c === 62) break;
      at++;
    }
    if (at === nameStart) { yield { type: "text", text: "<" }; i = lt + 1; continue; }
    const name = html.slice(nameStart, at).toLowerCase();
    const attrs: Attrs = {};
    let selfClose = false;
    while (at < gt) {
      let c = html.charCodeAt(at);
      if (c <= 32) { at++; continue; }
      if (c === 47) { selfClose = true; at++; continue; }
      const keyStart = at;
      while (at < gt) {
        c = html.charCodeAt(at);
        if (c <= 32 || c === 61 || c === 47 || c === 62 || c === 34 || c === 39) break;
        at++;
      }
      if (at === keyStart) { at++; continue; }
      const key = html.slice(keyStart, at).toLowerCase();
      while (at < gt && html.charCodeAt(at) <= 32) at++;
      let value: string | null = null;
      if (at < gt && html.charCodeAt(at) === 61) {
        at++;
        while (at < gt && html.charCodeAt(at) <= 32) at++;
        c = html.charCodeAt(at);
        if (c === 34 || c === 39) {
          const quote = c === 34 ? '"' : "'";
          const valueStart = at + 1;
          const close = html.indexOf(quote, valueStart);
          const valueEnd = close < 0 || close > gt ? gt : close;
          value = html.slice(valueStart, valueEnd);
          at = valueEnd + 1;
        } else {
          const valueStart = at;
          while (at < gt) { c = html.charCodeAt(at); if (c <= 32 || c === 62) break; at++; }
          value = html.slice(valueStart, at);
        }
      }
      attrs[key] = value;
    }
    yield { type: "start", name, attrs, selfClose };
    if (name === "script" || name === "style") {
      const close = closeTag(html, name, i);
      const end = close < 0 ? n : close;
      if (end > i) yield { type: "text", text: html.slice(i, end) };
      i = end;
    }
  }
}

export interface DocLink { href: string; entry: Entry; hidden: boolean; main: boolean }

export class Doc {
  url: string;
  lang = "";
  title = "";
  meta: Record<string, string> = {};
  canonical = "";
  hiddenFromSearch = false;
  headings: { level: number; text: string; main: boolean; aside: boolean }[] = [];
  paragraphs: string[] = [];
  links: DocLink[] = [];
  images: Attrs[] = [];
  jsonLd: string[] = [];
  mainText: string[] = [];
  stack: Entry[] = [];
  script: string[] | null = null;
  inTitle = false;

  constructor(url: string, source: string) {
    this.url = url;
    for (const token of tokens(source)) {
      if (token.type === "text") this.handleData(token.text);
      else if (token.type === "start") this.handleStart(token.name, token.attrs, token.selfClose);
      else this.handleEnd(token.name);
    }
    while (this.stack.length) this.finish(this.stack.pop()!);
  }

  get mainChunks(): string { return this.mainText.join(""); }
  hidden(): boolean { return this.stack.some((e) => e.hidden); }
  inMain(): boolean { return this.stack.some((e) => e.tag === "main"); }
  skipping(): boolean { return this.stack.some((e) => SKIP.has(e.tag)); }

  handleStart(tag: string, a: Attrs, selfClose: boolean): void {
    const val = (k: string) => (a[k] ?? "") as string;
    if (tag === "html") this.lang = val("lang");
    if (tag === "meta") {
      if (hides(val("name"), val("content"))) this.hiddenFromSearch = true;
      const key = val("name") || val("property");
      if (key) this.meta[key] = val("content");
    }
    if (tag === "link" && val("rel") === "canonical") this.canonical = val("href");
    if (tag === "img") this.images.push(a);
    if (tag === "title") this.inTitle = true;
    if (tag === "script" && val("type") === "application/ld+json") this.script = [];
    if (!INLINE.has(tag) && this.inMain()) this.mainText.push("\n");
    if (VOID.has(tag) || selfClose) return;
    const entry: Entry = { tag, attrs: a, text: [], hidden: val("aria-hidden") === "true" };
    this.stack.push(entry);
    if (tag === "a" && val("href")) this.links.push({ href: val("href"), entry, hidden: this.hidden(), main: this.inMain() });
  }

  handleEnd(tag: string): void {
    if (!INLINE.has(tag) && this.inMain()) this.mainText.push("\n");
    if (tag === "title") this.inTitle = false;
    if (tag === "script" && this.script !== null) {
      this.jsonLd.push(this.script.join(""));
      this.script = null;
    }
    for (let i = this.stack.length - 1; i >= 0; i--) {
      if (this.stack[i].tag === tag) {
        const entry = this.stack[i];
        this.stack.splice(i);
        this.finish(entry);
        return;
      }
    }
  }

  finish(entry: Entry): void {
    const clean = entry.text.join("").replace(/\s+/g, " ").trim();
    entry.clean = clean;
    if (/^h[1-6]$/.test(entry.tag)) {
      this.headings.push({
        level: Number(entry.tag[1]),
        text: clean,
        main: this.inMain() || entry.tag === "main",
        aside: this.stack.some((e) => e.tag === "aside" || e.tag === "nav" || e.tag === "header"),
      });
    }
    if (entry.tag === "p" && this.inMain()) this.paragraphs.push(clean);
  }

  handleData(data: string): void {
    if (this.script !== null) { this.script.push(data); return; }
    if (this.inTitle) this.title += data;
    if (this.skipping()) return;
    for (const entry of this.stack) entry.text.push(data);
    if (this.inMain()) this.mainText.push(data);
  }
}

function htmlFiles(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) htmlFiles(p, out);
    else if (e.isFile() && e.name.endsWith(".html")) out.push(p);
  }
  return out;
}

export function loadDocs(builtRoot: string): Record<string, Doc> {
  const docs: Record<string, Doc> = {};
  for (const file of htmlFiles(builtRoot).sort()) {
    const name = "/" + relative(builtRoot, file).split(sep).join("/");
    const rel = name === "/404.html" ? name : name.endsWith("/index.html") ? name.slice(0, -"index.html".length) : name.slice(0, -".html".length);
    docs[rel] = new Doc(rel, readFileSync(file, "utf8"));
  }
  return docs;
}

export function htmlFile(builtRoot: string, url: string): string {
  const path = join(builtRoot, url.replace(/^\/+/, ""));
  return url.endsWith("/") ? join(path, "index.html") : url.endsWith(".html") ? path : path + ".html";
}

export function indexable(doc: Doc): boolean {
  return !doc.hiddenFromSearch && doc.url !== "/404.html";
}

export function countWords(text: string): number {
  return [...text.matchAll(WORD)].length;
}
