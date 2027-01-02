import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tokens, unescape } from "./html-reader.ts";
import { ORIGIN } from "../../site/lib/site-config.ts";

export type Listing = { kind: string; address: string; date: string };
export type Feed = { paths: string[]; faults: string[] };

const KINDS = new Set(["url", "sitemap", "item", "entry"]);
const ADDRESS: Record<string, string[]> = { url: ["loc"], sitemap: ["loc"], item: ["link"], entry: ["link", "id"] };
const DATE: Record<string, string[]> = { url: ["lastmod"], sitemap: ["lastmod"], item: ["pubdate"], entry: ["published", "updated"] };
const CDATA = /<!\[CDATA\[([\s\S]*?)\]\]>/g;
const plain = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export function listings(xml: string): Listing[] {
  const out: Listing[] = [];
  let open: { kind: string; said: Map<string, string> } | null = null, field = "";
  for (const t of tokens(xml.replace(CDATA, (_, text) => plain(text)))) {
    if ("start" in t) {
      const { name, attrs } = t.start;
      if (KINDS.has(name)) { open = { kind: name, said: new Map() }; field = ""; }
      else if (open) {
        const href = name === "link" ? attrs.get("href") : undefined;
        if (href === undefined) field = name;
        else if ((attrs.get("rel") ?? "alternate") === "alternate" && !open.said.has("link")) open.said.set("link", href);
      }
    } else if ("end" in t) {
      if (open && t.end === open.kind) {
        const first = (names: string[]) => names.map((name) => open!.said.get(name)?.trim()).find(Boolean) ?? "";
        out.push({ kind: open.kind, address: first(ADDRESS[open.kind]), date: first(DATE[open.kind]) });
        open = null;
      }
      field = "";
    } else if (open && field) open.said.set(field, (open.said.get(field) ?? "") + unescape(t.text));
  }
  return out;
}

export function ownPath(address: string): string | null {
  try {
    const url = new URL(address);
    return url.origin === ORIGIN ? url.pathname + url.search + url.hash : null;
  } catch { return null; }
}

export function feedEntries(path: string, xml: string): Feed {
  const paths: string[] = [], faults: string[] = [];
  listings(xml).filter((e) => e.kind === "item" || e.kind === "entry").forEach(({ address }, i) => {
    const own = ownPath(address)?.split(/[?#]/)[0] ?? null;
    if (!address) faults.push(path + ": entry " + (i + 1) + " has no address.");
    else if (own === null) faults.push(path + ": lists " + address + ", which is on another host or is not a full address.");
    else if (paths.includes(own)) faults.push(path + ": lists " + own + " more than once.");
    else paths.push(own);
  });
  return { paths, faults };
}

export function sitemapFiles(root: string): string[] {
  const index = join(root, "sitemap.xml");
  if (!existsSync(index)) return [];
  const parts = listings(readFileSync(index, "utf8")).filter((e) => e.kind === "sitemap");
  return ["sitemap.xml", ...parts.map((e) => (ownPath(e.address) ?? e.address).replace(/^\//, ""))];
}
