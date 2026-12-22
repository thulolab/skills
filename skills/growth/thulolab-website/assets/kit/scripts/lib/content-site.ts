import { indexable, type Doc } from "./content-doc.ts";
import { MAX_CLICK_DEPTH } from "./content-pages.ts";
import { fold } from "./content-text.ts";
import { heldUrls } from "../../site/lib/release.ts";
import type { Ctx, Pair, SiteRule } from "./content-types.ts";
import { ORIGIN } from "../../site/lib/site-config.ts";

export function uniqueMeta(ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  const pages = Object.values(ctx.docs as Record<string, Doc>).filter(indexable);
  const checks: [string, (d: Doc) => string][] = [
    ["title", (d) => d.title.trim()],
    ["meta description", (d) => d.meta.description ?? ""],
  ];
  for (const [key, read] of checks) {
    const counts = new Map<string, number>();
    for (const d of pages) if (read(d)) counts.set(fold(read(d)), (counts.get(fold(read(d))) ?? 0) + 1);
    for (const d of pages) {
      const value = read(d);
      if (value && (counts.get(fold(value)) ?? 0) > 1) out.push([d.url, d.url + ": " + key + " is shared with " + ((counts.get(fold(value)) ?? 0) - 1) + " other page(s). Each indexable page needs its own."]);
    }
  }
  return out;
}

export function architecture(ctx: Ctx): Pair[] {
  const docs = ctx.docs as Record<string, Doc>;
  const graph: Record<string, Set<string>> = {};
  for (const [url, d] of Object.entries(docs)) {
    graph[url] = new Set(d.links.filter((l) => l.href.startsWith("/") && !l.href.startsWith("//"))
      .map((l) => { try { return new URL(l.href, ORIGIN).pathname; } catch { return l.href; } })
      .filter((p) => Object.hasOwn(docs, p)));
  }
  const depth: Record<string, number> = { "/": 0 };
  const queue = ["/"];
  while (queue.length) {
    const url = queue.shift()!;
    for (const target of [...(graph[url] ?? new Set<string>())].sort()) {
      if (!(target in depth)) { depth[target] = depth[url] + 1; queue.push(target); }
    }
  }
  const inbound: Record<string, number> = {};
  for (const [url, targets] of Object.entries(graph)) {
    if (!indexable(docs[url])) continue;
    for (const t of targets) if (t !== url) inbound[t] = (inbound[t] ?? 0) + 1;
  }
  const out: Pair[] = [];
  for (const [url, doc] of Object.entries(docs).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) {
    if (!indexable(doc)) continue;
    if (!(url in depth)) out.push([url, url + ": no path of links reaches this page from the home page."]);
    else if (depth[url] > MAX_CLICK_DEPTH) out.push([url, url + ": " + depth[url] + " clicks from the home page, the limit is " + MAX_CLICK_DEPTH + "."]);
    if (url !== "/" && !inbound[url]) out.push([url, url + ": no other page links to it."]);
  }
  return out;
}

export function release(ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  for (const url of heldUrls(ctx.root)) {
    if (Object.hasOwn(ctx.docs as Record<string, Doc>, url)) out.push([url, url + ": is built although its publish date has not come. The release gate (site/lib/release.ts) must keep it out of the build, and with it the sitemap and every link."]);
  }
  return out;
}

export const SITE_RULES: SiteRule[] = [
  { id: "site.unique-meta", summary: "no two indexable pages share a title or a meta description", check: uniqueMeta },
  { id: "site.architecture", summary: "every indexable page is within 3 clicks of home and has an inbound link", check: architecture },
  { id: "site.release", summary: "a page waiting for its publish date is not built", check: release },
];
