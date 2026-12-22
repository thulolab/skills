import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { CONFIG } from "../../site/lib/site-config.ts";
import { ROOT, todayIso } from "./content-text.ts";

function isoOf(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

export class Context {
  sources: any[];
  root: string;
  today: string;
  docs: Record<string, any> = {};
  articles: Record<string, any> = {};
  stored: Record<string, any> = {};
  reviewedPairs = new Set<string>();

  constructor(sources: any[], opts: { root?: string; today?: unknown; docs?: Record<string, any> } = {}) {
    this.sources = sources;
    this.root = opts.root ?? ROOT;
    this.today = opts.today === undefined ? todayIso() : isoOf(opts.today);
    this.docs = opts.docs ?? {};
    for (const s of sources) if (s.url) this.articles[s.url] = s;
    const file = resolve(this.root, "seo", "overlap-reviewed.json");
    if (existsSync(file)) {
      const pairs = JSON.parse(readFileSync(file, "utf8")) as string[][];
      for (const pair of pairs) this.reviewedPairs.add([pair[0], pair[1]].sort().join("|"));
    }
  }

  cache(key: string, build: () => any): any {
    if (!(key in this.stored)) this.stored[key] = build();
    return this.stored[key];
  }

  from(date: string, current: (src: any) => boolean): Context {
    return this.cache("from " + date, () => {
      const scoped = new Context(this.sources.filter(current), { root: this.root, today: this.today, docs: this.docs });
      scoped.reviewedPairs = this.reviewedPairs;
      return scoped;
    });
  }

  served(href: string): boolean {
    const path = href.split("#")[0].split("?")[0].replace(/^\/+/, "");
    for (const base of [resolve(this.root, CONFIG.paths.public), resolve(this.root, CONFIG.paths.built)]) {
      const target = resolve(base, path);
      for (const file of [target, resolve(target, "index.html"), target + ".html"]) if (existsSync(file) && statSync(file).isFile()) return true;
    }
    return false;
  }
}
