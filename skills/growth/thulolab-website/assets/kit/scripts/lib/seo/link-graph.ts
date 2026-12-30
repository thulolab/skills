import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { sitePath, type SiteCtx } from "./context.ts";
import type { El } from "./doc.ts";
import { show } from "./rules-page-helpers.ts";

export type Edge = { source: string; target: string; element: string; region: string };
export type Redirect = Edge & { to: string | null; hops: number; loop: boolean; via: "slash" | "retired"; countedBy: string | null };
export type LinkGraph = { edges: [source: string, target: string][]; selfLinks: number; broken: Edge[]; redirects: Redirect[]; fragments: (Edge & { fragment: string })[] };

export const cleanPath = (path: string): string => path.split("#")[0].split("?")[0];
const decoded = (text: string): string | null => { try { return decodeURIComponent(text); } catch { return null; } };
const REGIONS = ["nav", "footer", "header", "aside", "main"];
const regionOf = (a: El): string => REGIONS.find((r) => a.path.includes(r)) ?? "body";

export function pageLinks(c: SiteCtx): Map<string, Set<string>> {
  const edges = new Map<string, Set<string>>();
  for (const [u, d] of c.docs) {
    const set = new Set<string>();
    for (const a of d.all("a")) { const p = sitePath(a.attrs.get("href") ?? ""); if (p) { const q = cleanPath(p); if (c.pages.has(q)) set.add(q); } }
    edges.set(u, set);
  }
  return edges;
}

export function hopsFrom(edges: Map<string, Set<string>>, entries: string[]): Map<string, number> {
  const depth = new Map<string, number>(entries.map((u) => [u, 0]));
  const queue = [...entries];
  for (let at = 0; at < queue.length; at++) {
    for (const v of edges.get(queue[at]) ?? []) if (!depth.has(v)) { depth.set(v, depth.get(queue[at])! + 1); queue.push(v); }
  }
  return depth;
}

const REPLACED = /^(?:merged into|moved to|replaced by|redirects? to)\s+(?=\/|https:)/i;

export function retiredTargets(web: string): Record<string, string> {
  const file = resolve(web, "seo/retired-urls.json");
  if (!existsSync(file)) return {};
  const all: Record<string, unknown> = JSON.parse(readFileSync(file, "utf8"));
  return Object.fromEntries(Object.entries(all).flatMap(([from, to]) => {
    const path = typeof to === "string" ? sitePath(to.trim().replace(REPLACED, "").replace(/[.,;]$/, "")) : null;
    return path && !/\s/.test(path) ? [[from, path]] : [];
  }));
}

export function follow(from: string, retired: Record<string, string>): { to: string | null; hops: number; loop: boolean } {
  const seen = new Set([from]);
  let at = from;
  while (retired[at]) {
    at = cleanPath(retired[at]);
    if (seen.has(at)) return { to: null, hops: seen.size, loop: true };
    seen.add(at);
  }
  return { to: at, hops: seen.size - 1, loop: false };
}

export function linkGraph(c: SiteCtx, retired = retiredTargets(c.web)): LinkGraph {
  const out: LinkGraph = { edges: [], selfLinks: 0, broken: [], redirects: [], fragments: [] };
  const pageAt = (path: string): string | null => (c.pages.has(path) ? path : c.pages.has(decoded(path) ?? "") ? decoded(path) : null);
  const ids = new Map<string, Set<string>>();
  const idsOf = (url: string): Set<string> => {
    if (!ids.has(url)) ids.set(url, new Set((c.docs.get(url)?.els ?? []).flatMap((e) => [e.attrs.get("id"), e.name === "a" ? e.attrs.get("name") : undefined]).filter((v): v is string => !!v)));
    return ids.get(url)!;
  };
  for (const [source, d] of c.docs) {
    const linked = new Set<string>();
    for (const a of d.all("a")) {
      const path = sitePath(a.attrs.get("href") ?? "");
      if (!path) continue;
      const written = cleanPath(path), page = pageAt(written), target = page ?? written;
      if (!target) continue;
      const edge: Edge = { source, target, element: show(a), region: regionOf(a) };
      if (page !== null) {
        linked.add(page);
        const raw = path.includes("#") ? path.slice(path.indexOf("#") + 1) : "";
        const fragment = decoded(raw);
        if (raw && !raw.startsWith(":~:") && (fragment === null || !idsOf(target).has(fragment))) out.fragments.push({ ...edge, fragment: raw });
        continue;
      }
      if (retired[target]) { out.redirects.push({ ...edge, ...follow(target, retired), via: "retired", countedBy: null }); continue; }
      if (decoded(target) !== null && c.serves(target)) continue;
      const twin = target.endsWith("/") ? target.slice(0, -1) : target + "/";
      if (pageAt(twin) !== null) out.redirects.push({ ...edge, to: pageAt(twin), hops: 1, loop: false, via: "slash", countedBy: "links.internal" });
      else out.broken.push(edge);
    }
    out.selfLinks += Number(linked.delete(source));
    for (const target of linked) out.edges.push([source, target]);
  }
  return out;
}

