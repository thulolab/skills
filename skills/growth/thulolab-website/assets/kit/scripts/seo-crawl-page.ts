import { tokens, unescape } from "./lib/html-reader.ts";

export class CrawlPage {
  canon: (string | null)[] = [];
  robots: string[] = [];
  links: string[] = [];
  imgs: Map<string, string>[] = [];
  jsonld: string[] = [];
  title = "";
  h1 = 0;
  text: string[] = [];
  hreflang: [string, string | null][] = [];
  lang: string | null = null;
  metaDesc: string[] = [];

  constructor(html: string) {
    let inTitle = false, inLd = false, skip = 0;
    let buffer = "";
    for (const t of tokens(html)) {
      if ("text" in t) {
        if (inTitle) this.title += unescape(t.text);
        if (inLd) buffer += t.text;
        else if (!skip) this.text.push(unescape(t.text));
        continue;
      }
      if ("end" in t) {
        if (t.end === "title") inTitle = false;
        if (t.end === "script") {
          skip--;
          if (inLd) { this.jsonld.push(buffer); inLd = false; }
        }
        if (t.end === "style" || t.end === "noscript") skip--;
        continue;
      }
      const { name: tag, attrs: a } = t.start;
      if (tag === "html") this.lang = a.get("lang") ?? null;
      if (tag === "link" && (a.get("rel") ?? "").toLowerCase().split(/\s+/).includes("canonical")) this.canon.push(a.get("href") ?? null);
      if (tag === "link" && a.get("rel") === "alternate" && a.get("hreflang")) this.hreflang.push([a.get("hreflang")!, a.get("href") ?? null]);
      if (tag === "meta" && ["robots", "googlebot"].includes((a.get("name") ?? "").toLowerCase())) this.robots.push(a.get("content") ?? "");
      if (tag === "meta" && (a.get("name") ?? "").toLowerCase() === "description") this.metaDesc.push(a.get("content") ?? "");
      if (tag === "a" && a.get("href")) this.links.push(a.get("href")!);
      if (tag === "img") this.imgs.push(a);
      if (tag === "h1") this.h1++;
      if (tag === "title") inTitle = true;
      if (tag === "script") {
        skip++;
        if ((a.get("type") ?? "").toLowerCase() === "application/ld+json") { inLd = true; buffer = ""; }
      }
      if (tag === "style" || tag === "noscript") skip++;
    }
  }
}

export const flat = (text: string[]) => text.join(" ").replace(/\s+/g, " ").trim();

type Node = Record<string, any>;

function* ldNodes(obj: unknown): Generator<Node> {
  if (Array.isArray(obj)) { for (const x of obj) yield* ldNodes(x); }
  else if (obj !== null && typeof obj === "object") {
    yield obj as Node;
    for (const v of Object.values(obj)) if (v !== null && typeof v === "object") yield* ldNodes(v);
  }
}

export function jsonldProblems(page: CrawlPage, visible: string): string[] {
  const out: string[] = [];
  const low = visible.toLowerCase();
  const title = flat([page.title]).toLowerCase();
  for (const raw of page.jsonld) {
    let data: unknown;
    try { data = JSON.parse(raw); } catch (e) { out.push("JSON-LD does not parse: " + (e as Error).message); continue; }
    for (const n of ldNodes(data)) {
      const t = n["@type"];
      const ts = Array.isArray(t) ? t : [t];
      if (ts.includes("Question") && n.name && !low.includes(flat([n.name]).toLowerCase())) out.push("FAQ question not visible: " + String(n.name).slice(0, 60));
      if (ts.includes("Article") || ts.includes("BlogPosting")) {
        const h = n.headline;
        if (h && !low.includes(flat([h]).toLowerCase()) && !title.includes(flat([h]).toLowerCase())) out.push("headline not on page: " + String(h).slice(0, 60));
      }
      if (ts.includes("WebPage") && n.name && "@context" in n) {
        const nm = flat([n.name]).toLowerCase();
        if (!low.includes(nm) && !title.includes(nm)) out.push("WebPage name is neither the title nor on the page: " + String(n.name).slice(0, 60));
      }
      if (ts.includes("BreadcrumbList")) {
        for (const it of n.itemListElement ?? []) {
          const item = it.item;
          const nm = item !== null && typeof item === "object" && !Array.isArray(item) ? (it.name || item.name) : it.name;
          if (nm && !low.includes(flat([String(nm)]).toLowerCase())) out.push("breadcrumb name not visible: " + String(nm).slice(0, 40));
        }
      }
    }
  }
  return out;
}
