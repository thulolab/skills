import { tokens } from "../html-reader.ts";
import { unescapeHtml } from "../../../site/lib/py-text.ts";

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);

export class El {
  name: string;
  attrs: Map<string, string>;
  path: string[];
  index: number;
  end: number;
  private doc: Doc;
  private startOffset: number;
  private endOffset: number;
  private cachedText?: string;
  constructor(doc: Doc, name: string, attrs: Map<string, string>, path: string[], index: number, startOffset: number) {
    this.doc = doc;
    this.name = name;
    this.attrs = attrs;
    this.path = path;
    this.index = index;
    this.end = index + 1;
    this.startOffset = startOffset;
    this.endOffset = startOffset;
  }
  setEnd(end: number, endOffset: number) { this.end = end; this.endOffset = endOffset; }

  get text(): string {
    if (this.cachedText === undefined) this.cachedText = unescapeHtml(this.doc.stream.slice(this.startOffset, this.endOffset)).replace(/\s+/g, " ").trim();
    return this.cachedText;
  }
}

export class Doc {
  els: El[] = [];
  doctype: string | null;
  headChildren: string[] = [];
  private byName = new Map<string, El[]>();
  private pieces: string[] = [];
  stream = "";
  url: string;
  html: string;
  constructor(url: string, html: string) {
    this.url = url;
    this.html = html;
    this.doctype = /^\s*<!doctype\s+([^>]*)>/i.exec(html)?.[1].trim().toLowerCase() ?? null;
    const stack: El[] = [];
    let length = 0;
    let rawOpen = 0;
    const append = (text: string) => { this.pieces.push(text); length += text.length; };
    for (const t of tokens(html)) {
      if ("text" in t) {
        if (rawOpen === 0) append(t.text);
        continue;
      }
      if ("end" in t) {
        let at = -1;
        for (let k = stack.length - 1; k >= 0; k--) if (stack[k].name === t.end) { at = k; break; }
        if (at >= 0) {
          for (let k = at; k < stack.length; k++) {
            if (stack[k].name === "script" || stack[k].name === "style") rawOpen--;
            stack[k].setEnd(this.els.length, length);
          }
          if (at > 0) append(" ");
          stack.length = at;
        }
        continue;
      }
      if (stack.length > 0) append(" ");
      const path: string[] = new Array(stack.length);
      for (let k = 0; k < stack.length; k++) path[k] = stack[k].name;
      const el = new El(this, t.start.name, t.start.attrs, path, this.els.length, length);
      this.els.push(el);
      let bucket = this.byName.get(el.name);
      if (!bucket) this.byName.set(el.name, bucket = []);
      bucket.push(el);
      if (el.path.length > 0 && el.path[el.path.length - 1] === "head") this.headChildren.push(el.name);
      if (!VOID.has(el.name)) {
        if (el.name === "script" || el.name === "style") rawOpen++;
        stack.push(el);
      }
    }
    for (const e of stack) e.setEnd(this.els.length, length);
    this.stream = this.pieces.join("");
  }

  inside(e: El): El[] { return this.els.slice(e.index + 1, e.end); }
  all(name: string): El[] { return this.byName.get(name) ?? []; }
  attr(e: El, k: string): string { return e.attrs.get(k) ?? ""; }
  meta(key: "name" | "property", value: string): El[] { return this.all("meta").filter((e) => e.attrs.get(key) === value); }
  metaContent(key: "name" | "property", value: string): string | undefined { return this.meta(key, value)[0]?.attrs.get("content"); }
  links(rel: string): El[] { return this.all("link").filter((e) => (e.attrs.get("rel") ?? "").split(/\s+/).includes(rel)); }
  inMain(e: El): boolean { return e.path.includes("main"); }
  get lang(): string { return this.all("html")[0]?.attrs.get("lang") ?? ""; }
  get h1(): string { return this.all("h1")[0]?.text ?? ""; }
  get mainText(): string { return this.all("main")[0]?.text ?? ""; }
  get ldBlocks(): unknown[] {
    const out: unknown[] = [];
    for (const m of this.html.matchAll(/<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json\b[^>]*>([\s\S]*?)<\/script>/gi)) {
      try { out.push(JSON.parse(m[1])); } catch { /* jsonLdErrors reports it */ }
    }
    return out;
  }
}

export function ldNodes(doc: Doc): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      out.push(v as Record<string, unknown>);
      for (const x of Object.values(v)) walk(x);
    }
  };
  doc.ldBlocks.forEach(walk);
  return out;
}

export const typesOf = (node: Record<string, unknown>): string[] => [node["@type"]].flat().filter((t): t is string => typeof t === "string");
