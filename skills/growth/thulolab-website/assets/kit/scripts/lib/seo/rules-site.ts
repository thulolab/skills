import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ldNodes, typesOf } from "./doc.ts";
import { files as filesUnder } from "../html-reader.ts";
import { diskPath } from "./assets.ts";
import { type SiteCtx } from "./context.ts";
import type { Severity } from "./types.ts";
import { CONFIG } from "../../../site/lib/site-config.ts";
import { heldUrls } from "../../../site/lib/release.ts";
import { misplaced } from "./article-days.ts";
import { read } from "./rules-site-helpers.ts";
import { CRAWL_RULES } from "./rules-site-crawl.ts";
import { DISCOVERY_RULES } from "./rules-site-discovery.ts";
import { MOVE_RULES } from "./rules-site-moves.ts";
import { GROUP_RULES } from "./rules-site-groups.ts";
import { PUBLIC_RULES } from "./rules-site-public.ts";
import { NOINDEX_OK } from "./applies.ts";

export type Hit = [where: string, message: string];
export type SiteRule = { id: string; severity: Severity; summary: string; run(c: SiteCtx): Hit[] | Promise<Hit[]> };

export const SITE_RULES: SiteRule[] = [
  ...CRAWL_RULES,
  ...DISCOVERY_RULES,
  ...MOVE_RULES,
  ...GROUP_RULES,
  ...PUBLIC_RULES,
];

const more: SiteRule[] = [
  {
    id: "site.config", severity: "error", summary: "astro.config sets site, trailingSlash and build.format on purpose and the build has one URL per page; no static redirects, no meta-refresh pages",
    run(c) {
      const out: Hit[] = [];
      const f = resolve(c.web, "astro.config.mjs");
      const cfg = existsSync(f) ? read(f) : "";
      if (!/\bsite:\s*"https:\/\//.test(cfg)) out.push(["astro.config.mjs", "site is not an absolute https URL; canonicals and sitemaps need it."]);

      const ts = /trailingSlash:\s*"(\w+)"/.exec(cfg)?.[1];
      if (!ts) out.push(["astro.config.mjs", 'trailingSlash is not set. Set "always", "never" or "ignore" on purpose; Astro\'s default depends on the host.']);
      if (!/format:\s*"(directory|file|preserve)"/.test(cfg)) out.push(["astro.config.mjs", 'build.format is not set. Set "directory", "file" or "preserve" on purpose.']);
      if (ts === "ignore") {

        for (const cfgName of CONFIG.wrangler) {
          const f2 = resolve(c.web, cfgName);
          if (existsSync(f2) && !/"html_handling"\s*:\s*"(auto-trailing-slash|drop-trailing-slash|force-trailing-slash)"/.test(read(f2))) out.push([cfgName, 'assets.html_handling is not set. Set "auto-trailing-slash": with trailingSlash "ignore" the host decides how /page and /page/ are served, so say it.']);
        }
      }
      for (const url of c.pages.keys()) {
        const twin = url.endsWith("/") ? url.slice(0, -1) : url + "/";
        if (url !== "/" && c.pages.has(twin) && url < twin) out.push([url, `exists as both ${url} and ${twin}: one page, two URLs. Keep one.`]);
      }
      if (ts === "always") for (const [url] of c.pages) if (!url.endsWith("/") && !url.includes(".")) out.push([url, 'trailingSlash is "always" but this page has no trailing slash.']);
      if (ts === "never") for (const [url] of c.pages) if (url.endsWith("/") && url !== "/") out.push([url, 'trailingSlash is "never" but this page ends in a slash.']);
      if (/\bredirects:\s*\{/.test(cfg)) out.push(["astro.config.mjs", "static redirects: write meta-refresh pages, not HTTP 301s. Configure redirects in the Worker (src/index.js) instead."]);
      for (const [url, p] of c.pages) if (/<meta[^>]+http-equiv="refresh"/i.test(p.text)) out.push([url, "is a meta-refresh redirect, not an HTTP 301. Redirect in the Worker."]);
      return out;
    },
  },
  {
    id: "site.noindex", severity: "error", summary: "only pages on the noindex allow-list are noindex; indexable pages have a canonical",
    run(c) {
      const out: Hit[] = [];
      for (const [url, p] of c.pages) {
        if (!p.indexable && !NOINDEX_OK[url]) out.push([url, "is noindex but not on NOINDEX_OK: noindexPages in site.config.json. Remove the noindex or add the page there with the reason."]);
        if (p.indexable && !c.docs.get(url)?.links("canonical").length && c.docs.has(url)) out.push([url, "is indexable but has no canonical link."]);
      }
      return out;
    },
  },
  {
    id: "site.unique-meta", severity: "error", summary: "no two indexable pages share a title or a meta description",
    run(c) {
      const out: Hit[] = [];
      for (const [label, get] of [["title", (d: any) => d.all("title")[0]?.text], ["meta description", (d: any) => d.metaContent("name", "description")]] as const) {
        const seen = new Map<string, string[]>();
        for (const u of c.indexable) { const v = get(c.docs.get(u)); if (v) seen.set(v, [...(seen.get(v) ?? []), u]); }
        for (const [v, urls] of seen) if (urls.length > 1) out.push([urls[0], `same ${label} on ${urls.join(", ")}: "${String(v).slice(0, 60)}".`]);
      }
      return out;
    },
  },
  {
    id: "site.urls", severity: "error", summary: "URLs are lowercase, short, hyphenated words with no file extensions or double separators",
    run(c) {
      const out: Hit[] = [];
      for (const u of c.indexable) {
        const bare = u.replace(/\/$/, "");
        if (/[A-Z]/.test(u)) out.push([u, "has capital letters."]);
        if (/_|--|%20|\.html$|\/\//.test(u)) out.push([u, "has an underscore, double hyphen, space, .html or double slash."]);
        if (u.length > 110) out.push([u, `is ${u.length} characters, the ceiling is 110.`]);
        if (bare.split("/").length > 6) out.push([u, "is more than 5 levels deep."]);
        if (/[^\x00-\x7f]/.test(u)) out.push([u, "has non-ASCII characters."]);
      }
      return out;
    },
  },
  {
    id: "site.assets", severity: "error", summary: "stylesheets and scripts are minified, within budget, and fonts set font-display",
    run(c) {
      const out: Hit[] = [];
      for (const f of filesUnder(c.root, ".css")) {
        const url = f.slice(c.root.length).replace(/\.[A-Za-z0-9_-]{8}\.(css|js)$/, ".$1"), t = readFileSync(f, "utf8");
        if (Buffer.byteLength(t) > 150_000) out.push([url, `${Math.round(Buffer.byteLength(t) / 1000)} KB of CSS, the budget is 150 KB.`]);
        if (t.split("\n").length > 60 && t.length / t.split("\n").length < 200) out.push([url, "is not minified."]);

        for (const m of t.matchAll(/@font-face\s*\{[^}]*\}/g)) if (/url\(/.test(m[0]) && !/font-display/.test(m[0])) out.push([url, "an @font-face rule has no font-display."]);
      }
      for (const f of filesUnder(c.root, ".js")) {
        const url = f.slice(c.root.length), t = readFileSync(f, "utf8");
        if (Buffer.byteLength(t) > 80_000) out.push([url, `${Math.round(Buffer.byteLength(t) / 1000)} KB of JavaScript, the budget is 80 KB.`]);
        const ls = t.split("\n");
        if (Buffer.byteLength(t) > 20_000 && ls.length > 80 && t.length / ls.length < 60 && !url.startsWith("/_astro/")) out.push([url, "is over 20 KB and not minified. Minify it in the build."]);
      }
      return out;
    },
  },
  {
    id: "site.entities", severity: "error", summary: "one Organization identity (id, name, url) across every page",
    run(c) {
      const seen = new Map<string, string>();
      for (const [u, d] of c.docs) for (const n of ldNodes(d)) if (typesOf(n).includes("Organization") && n.name) {
        const key = `${n["@id"] ?? ""}|${n.name}|${n.url ?? ""}`;
        if (!seen.has(key)) seen.set(key, u);
      }
      if (seen.size <= 1) return [];
      return [["/", `${seen.size} different Organization identities across pages: ${[...seen].map(([k, u]) => `${k} (${u})`).join("; ")}.`]];
    },
  },
  {
    id: "site.urls-stable", severity: "error", summary: "no published URL disappears without a redirect or a recorded retirement",
    run(c) {
      const list = resolve(c.web, "seo/published-urls.txt");
      if (!existsSync(list)) return [["seo/published-urls.txt", "missing. Run node scripts/check-seo.ts --write-urls to record the published URLs."]];
      const retired = resolve(c.web, "seo/retired-urls.json");
      const gone: Record<string, string> = existsSync(retired) ? JSON.parse(read(retired)) : {};
      const out: Hit[] = [];
      const known = new Set(read(list).split("\n").filter(Boolean));
      for (const u of c.indexable) if (!known.has(u)) out.push([u, "is a new URL not yet recorded. Run node scripts/check-seo.ts --write-urls and commit seo/published-urls.txt: from then on it may not disappear."]);
      const waiting = heldUrls(c.web), { back, stale } = misplaced(c.web, gone);
      out.push(...back, ...stale);
      for (const u of known) {
        if (c.pages.has(u) && c.indexable.has(u)) continue;
        if (waiting.has(u)) continue;
        if (c.pages.has(u) && NOINDEX_OK[u]) continue;
        if (u.endsWith(".pdf") && existsSync(diskPath(c.root, u))) continue;
        if (!gone[u]) out.push([u, "was published and is gone. Restore it, or add it to seo/retired-urls.json with its replacement (and a redirect) or a reason for the 410."]);
      }
      return out;
    },
  },
];
SITE_RULES.push(...more);
