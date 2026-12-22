import { ORIGIN } from "../../site/lib/paths.ts";
import { CONFIG } from "../../site/lib/site-config.ts";
import { unescapeHtml } from "../../site/lib/py-text.ts";
import type { Doc } from "./content-doc.ts";

export const HOME = /^\/(?:[a-z]{2}\/)?$/;

export function metaMap(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of raw.matchAll(/<meta\b[^>]*>/g)) {
    const tag = m[0];
    const key = /\b(?:property|name)="([^"]+)"/.exec(tag)?.[1];
    const content = /\bcontent="([^"]*)"/.exec(tag)?.[1];
    if (key && content !== undefined && !(key in out)) out[key] = content;
  }
  return out;
}

export function duplicateMetaErrors(url: string, raw: string): string[] {
  const counts = new Map<string, number>();
  for (const m of raw.matchAll(/<meta\b[^>]*>/g)) {
    const key = /\b(?:property|name)="([^"]+)"/.exec(m[0])?.[1];
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const out: string[] = [];
  for (const [key, n] of counts) if (n > 1 && !CONFIG.schema.repeatedMeta.includes(key)) out.push(url + ": has " + n + " " + key + " meta tags, needs one.");
  return out;
}

export function norm(text: string): string {
  return unescapeHtml(text).replace(/\s+/g, " ").trim();
}

export function kinds(node: any): string[] {
  const kind = node["@type"];
  return (Array.isArray(kind) ? kind : [kind]).filter((k) => typeof k === "string");
}

export function* nodes(value: any): Generator<any> {
  if (Array.isArray(value)) { for (const item of value) yield* nodes(item); }
  else if (value && typeof value === "object") {
    yield value;
    for (const item of Object.values(value)) yield* nodes(item);
  }
}

export function isEmpty(value: any): boolean {
  return value === null || value === undefined || value === ""
    || (Array.isArray(value) && value.length === 0)
    || (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0);
}

export const refOf = (value: any): string => String((value && typeof value === "object" ? value["@id"] ?? value.url : value) ?? "");

export function pathOf(url: string): string | null {
  try {
    const parsed = new URL(url, ORIGIN);
    if (parsed.origin !== ORIGIN) return null;
    return parsed.pathname;
  } catch { return null; }
}

export function jsonLdOf(doc: Doc): { nodes: any[]; errors: string[] } {
  const out: any[] = [];
  const errors: string[] = [];
  for (const raw of doc.jsonLd) {
    let parsed: any;
    try { parsed = JSON.parse(raw); } catch { errors.push(doc.url + ": a JSON-LD block does not parse."); continue; }
    for (const top of Array.isArray(parsed) ? parsed : [parsed]) {
      if (top && typeof top === "object" && !Array.isArray(top) && !String(top["@context"] ?? "").includes("schema.org")) {
        errors.push(doc.url + ": a JSON-LD block has no schema.org @context.");
      }
    }
    for (const node of nodes(parsed)) out.push(node);
  }
  return { nodes: out, errors };
}

export function breadcrumbErrors(url: string, parsedNodes: any[], raw: string, docs: Record<string, Doc>): string[] {
  const out: string[] = [];
  for (const node of parsedNodes) {
    const nested = node.breadcrumb;
    if (nested && typeof nested === "object" && "itemListElement" in nested) out.push(url + ": BreadcrumbList is nested in a " + String(node["@type"] ?? "node") + ".");
  }
  const lists = parsedNodes.filter((node) => kinds(node).includes("BreadcrumbList"));
  if (!HOME.test(url) && lists.length !== 1) out.push(url + ": has " + lists.length + " BreadcrumbList nodes, expected 1.");
  for (const node of lists) {
    const items = Array.isArray(node.itemListElement) ? node.itemListElement : [];
    if (!items.length) { out.push(url + ": BreadcrumbList has no items."); continue; }
    if (items.length < 2) out.push(url + ": BreadcrumbList has " + items.length + " item, expected " + CONFIG.homeName + " and the page.");
    const paths = new Set<string>();
    items.forEach((item: any, k: number) => {
      const i = k + 1;
      if (Number(item.position) !== i) out.push(url + ": breadcrumb positions are not 1..n.");
      if (!String(item.name ?? "").trim()) out.push(url + ": BreadcrumbList item " + i + " has no name.");
      const ref = refOf(item.item);
      const p = ref ? pathOf(String(ref)) : null;
      if (!ref || !p || !docs[p]) out.push(url + ": breadcrumb item " + (refOf(item.item) || item.name) + " is not a built page.");
      if (p) paths.add(p);
      if (item.item && typeof item.item === "object" && !String(item.item.name ?? "").trim()) out.push(url + ": BreadcrumbList item " + i + " needs an item with @id and name.");
    });
    const last = items[items.length - 1];
    const lastRef = refOf(last?.item);
    if (lastRef) {
      const p = pathOf(String(lastRef));
      if (p !== url) out.push(url + ": last BreadcrumbList item is not the page itself.");
    }
    const crumb = /<p\b(?=[^>]*\bdata-crumbs)[^>]*>([\s\S]*?)<\/p>/i.exec(raw);
    if (crumb) {
      for (const m of crumb[1].matchAll(/href="([^"]+)"/g)) {
        const p = pathOf(m[1]);
        if (!p || !paths.has(p)) out.push(url + ": visible crumb " + m[1] + " is not in the BreadcrumbList.");
      }
    }
  }
  return out;
}
