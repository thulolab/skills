import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { pathLang, SITE, type SiteCtx } from "./context.ts";
import { saysNoindex } from "./applies.ts";
import { isRefused, policyFaults, WELCOME } from "./crawlers.ts";
import type { Hit, SiteRule } from "./rules-site.ts";
import { read } from "./rules-site-helpers.ts";
import { BUILT_PREFIX, CONFIG, siteEnv } from "../../../site/lib/site-config.ts";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.+Z-]+)?$/;

const today = () => new Date((siteEnv("TODAY") ? Date.parse(siteEnv("TODAY") + "T08:00:00Z") : Date.now()) + 86400000).toISOString().slice(0, 10);

export const glob = (g: string) => new RegExp("^" + g.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");

export function headerBlocks(text: string): { pattern: string; lines: string[] }[] {
  const out: { pattern: string; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    if (/^\S/.test(line)) out.push({ pattern: line.trim(), lines: [] });
    else out.at(-1)?.lines.push(line.trim());
  }
  return out;
}

const sitemapFiles = (c: SiteCtx) => {
  const index = resolve(c.root, "sitemap.xml");
  if (!existsSync(index)) return [];
  const text = read(index);

  if (!text.includes("<sitemapindex")) return ["sitemap.xml"];
  return [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE + "/", ""));
};

export const CRAWL_RULES: SiteRule[] = [
  {
    id: "site.robots", severity: "error", summary: "robots.txt exists, allows crawling, declares reachable sitemaps, names no blocked search or AI crawler the owner did not refuse",
    run(c) {
      const path = resolve(c.root, "robots.txt");
      if (!existsSync(path)) return [["/robots.txt", "missing. Add site/pages/robots.txt.ts."]];
      const out: Hit[] = policyFaults.map((fault) => ["site.config.json", fault]);
      const text = read(path);
      const groups: { agents: string[]; rules: [string, string][] }[] = [];
      for (const raw of text.split("\n")) {
        const line = raw.replace(/#.*/, "").trim();
        const m = /^([A-Za-z-]+):\s*(.*)$/.exec(line);
        if (!m) continue;
        const k = m[1].toLowerCase();
        if (k === "user-agent") { if (groups.at(-1) && !groups.at(-1)!.rules.length) groups.at(-1)!.agents.push(m[2]); else groups.push({ agents: [m[2]], rules: [] }); }
        else groups.at(-1)?.rules.push([k, m[2]]);
      }
      if (!groups.some((g) => g.agents.includes("*"))) out.push(["/robots.txt", "no `User-agent: *` group."]);
      for (const g of groups.filter((one) => !one.agents.every(isRefused))) for (const [k, v] of g.rules) {
        if (k === "disallow" && v === "/") out.push(["/robots.txt", `${g.agents.join(", ")} is disallowed from the whole site. Remove "Disallow: /".`]);
        if (k === "disallow" && v && v !== "/") {
          const re = new RegExp("^" + v.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
          const hit = [...c.indexable].find((u) => re.test(u));
          if (hit) out.push(["/robots.txt", `Disallow: ${v} blocks the indexable page ${hit}.`]);
          if (/^\/(_astro|assets)\b|\.(css|js|webp|jpg|png)\b/.test(v)) out.push(["/robots.txt", `Disallow: ${v} blocks rendering resources.`]);
        }
      }
      const sitemaps = [...text.matchAll(/^Sitemap:\s*(\S+)/gim)].map((m) => m[1]);
      if (!sitemaps.length) out.push(["/robots.txt", "no Sitemap: line."]);
      for (const s of sitemaps) {
        if (!s.startsWith(SITE + "/")) out.push(["/robots.txt", `Sitemap ${s} is not an absolute URL on ${SITE}.`]);
        else if (!existsSync(resolve(c.root, s.slice(SITE.length + 1)))) out.push(["/robots.txt", `Sitemap ${s} does not exist in the build.`]);
      }
      for (const bot of WELCOME.filter((name) => !isRefused(name))) {
        const g = groups.find((x) => x.agents.some((a) => a.toLowerCase() === bot.toLowerCase()));
        if (g?.rules.some(([k, v]) => k === "disallow" && v === "/")) out.push(["/robots.txt", `${bot} is blocked. The policy is to allow search and AI crawlers; remove the rule or record the decision.`]);
      }
      return out;
    },
  },
  {
    id: "site.sitemap", severity: "error", summary: "sitemaps are well formed, canonical, unique, in their language file, dated, and not older than the page",
    run(c) {
      const out: Hit[] = [];
      const files = sitemapFiles(c);
      if (!files.length) return [["/sitemap.xml", "missing or lists no sitemaps."]];
      const seen = new Map<string, string>();
      for (const f of files) {
        const p = resolve(c.root, f);
        if (!existsSync(p)) { out.push(["/" + f, "listed in sitemap.xml but missing."]); continue; }
        const xml = read(p);
        if (!/^<\?xml/.test(xml) || !xml.includes("</urlset>")) out.push(["/" + f, "is not a complete <urlset> document."]);
        if (statSync(p).size > 50 * 1024 * 1024) out.push(["/" + f, "is over 50 MB."]);
        const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
        if (entries.length > 50000) out.push(["/" + f, `${entries.length} URLs, the limit is 50,000.`]);
        const langOfFile = /^sitemap-([a-z]{2})\.xml$/.exec(f)?.[1];
        for (const e of entries) {
          const loc = /<loc>([^<]+)<\/loc>/.exec(e)?.[1] ?? "";
          const mod = /<lastmod>([^<]+)<\/lastmod>/.exec(e)?.[1];
          if (!loc.startsWith(SITE + "/")) { out.push(["/" + f, `${loc} is not an absolute https URL on ${SITE}.`]); continue; }
          if (/[?#]|\s/.test(loc)) out.push(["/" + f, `${loc} has a query, fragment or space.`]);
          if (seen.has(loc)) out.push(["/" + f, `${loc} is also in ${seen.get(loc)}.`]);
          seen.set(loc, f);
          const path = loc.slice(SITE.length);
          if (langOfFile && pathLang(path) !== langOfFile) out.push(["/" + f, `${loc} is a ${pathLang(path)} URL in the ${langOfFile} sitemap.`]);
          if (!mod) out.push(["/" + f, `${loc} has no <lastmod>.`]);
          else if (!ISO_DATE.test(mod)) out.push(["/" + f, `${loc} lastmod "${mod}" is not ISO 8601.`]);
          else if (mod.slice(0, 10) > today()) out.push(["/" + f, `${loc} lastmod ${mod} is in the future.`]);
          const doc = c.docs.get(path);
          const modified = doc?.metaContent("property", "article:modified_time");
          if (mod && modified && mod.slice(0, 10) < modified.slice(0, 10)) out.push(["/" + f, `${loc} lastmod ${mod} is older than the article's modified date ${modified}. The build moves it only when the words change, so set updated to ${mod.slice(0, 10)}.`]);
          if (!c.indexable.has(path)) out.push(["/" + f, `${loc} is not an indexable page.`]);
        }
      }
      return out;
    },
  },
  {
    id: "site.headers", severity: "error", summary: "security, cache and robots headers present, not duplicated, not noindexing real pages",
    run(c) {
      const text = c.headersText;
      if (!text) return [["/_headers", "missing. public/_headers sets the security and cache headers."]];
      const out: Hit[] = [];
      const blocks = headerBlocks(text);
      const all = blocks.find((b) => b.pattern === "/*");
      if (!all) return [["/_headers", "no /* block for site-wide headers."]];
      const get = (n: string) => all.lines.filter((l) => l.toLowerCase().startsWith(n.toLowerCase() + ":")).map((l) => l.slice(l.indexOf(":") + 1).trim());
      for (const h of ["X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "Strict-Transport-Security", "Content-Security-Policy", "X-Frame-Options"]) {
        const v = get(h);
        if (!v.length) out.push(["/_headers", `/* has no ${h}.`]);
        if (v.length > 1) out.push(["/_headers", `/* sets ${h} ${v.length} times.`]);
      }
      if (get("X-Content-Type-Options")[0] && get("X-Content-Type-Options")[0] !== "nosniff") out.push(["/_headers", "X-Content-Type-Options must be nosniff."]);
      const hsts = /max-age=(\d+)/.exec(get("Strict-Transport-Security")[0] ?? "");
      if (hsts && Number(hsts[1]) < 31536000) out.push(["/_headers", `HSTS max-age is ${hsts[1]}, the floor is 31536000.`]);
      const csp = get("Content-Security-Policy")[0] ?? "";
      for (const d of ["default-src", "frame-ancestors", "base-uri"]) if (csp && !csp.includes(d)) out.push(["/_headers", `Content-Security-Policy has no ${d}.`]);
      if (/'unsafe-inline'|'unsafe-eval'/.test(csp.replace(/style-src[^;]*/g, ""))) out.push(["/_headers", "Content-Security-Policy allows unsafe-inline or unsafe-eval scripts."]);
      const astro = blocks.find((b) => b.pattern.includes("_astro"));
      if (!astro || !/immutable/.test(astro.lines.join(" "))) out.push(["/_headers", "no immutable Cache-Control for /_astro/* (hashed assets)."]);
      for (const b of blocks) {
        for (const l of b.lines) {
          if (!/^x-robots-tag:.*noindex/i.test(l)) continue;
          const re = glob(b.pattern);
          const hit = [...c.indexable].find((u) => re.test(BUILT_PREFIX + u));
          if (hit) out.push(["/_headers", `${b.pattern} sends noindex and covers the indexable page ${hit}.`]);
        }
        const names = b.lines.map((l) => l.split(":")[0].toLowerCase());
        for (const n of new Set(names)) if (names.filter((x) => x === n).length > 1 && n !== "link") out.push(["/_headers", `${b.pattern} sets ${n} more than once.`]);
      }
      return out;
    },
  },
  {
    id: "site.errors", severity: "error", summary: "custom 404 page that is noindex and useful; Worker 404 handling on in every config; no forced language redirect",
    run(c) {
      const out: Hit[] = [];
      const p = resolve(c.root, "404.html");
      if (!existsSync(p)) out.push(["/404.html", "missing custom 404 page."]);
      else {
        const doc = c.docs.get("/404");
        if (doc && !saysNoindex(doc) && doc.links("canonical").length) out.push(["/404.html", "404 page is indexable (no noindex, has a canonical)."]);
        if (doc && !doc.all("a").some((a) => a.attrs.get("href") === "/")) out.push(["/404.html", "404 page has no link home."]);
      }
      for (const cfg of CONFIG.wrangler) {
        const f = resolve(c.web, cfg);
        if (!existsSync(f)) { out.push([cfg, "missing from the checked tree; the Worker config decides the 404 behaviour."]); continue; }
        if (!/"not_found_handling"\s*:\s*"404-page"/.test(read(f))) out.push([cfg, 'assets.not_found_handling must be "404-page" so missing URLs return a real 404.']);
      }
      const prod = resolve(c.web, "wrangler.jsonc");
      if (existsSync(prod) && !/"ratelimits"\s*:\s*\[[^\]]*"simple"/.test(read(prod))) out.push(["wrangler.jsonc", "no ratelimits binding: the signup endpoint needs a rate limit (spam and abuse protection)."]);
      const worker = resolve(c.web, "src/index.js");
      if (existsSync(worker)) {
        const src = read(worker).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
        if (/preferredLanguage\(/.test(src)) {
          if (!/url\.pathname === "\/" && /.test(src)) out.push(["src/index.js", "a language redirect is not limited to the home page; deep links must never be redirected by Accept-Language."]);
          if (!/status:\s*302[\s\S]{0,200}Vary: "Accept-Language/.test(src)) out.push(["src/index.js", "the language redirect must be a 302 with Vary: Accept-Language."]);
        }

        const wrangler = existsSync(prod) ? read(prod) : "";
        const noPreviewAddress = /"workers_dev"\s*:\s*false/.test(wrangler) && /"preview_urls"\s*:\s*false/.test(wrangler);
        if (!noPreviewAddress) {
          if (!/env\.PREVIEW[\s\S]{0,600}X-Robots-Tag|X-Robots-Tag[\s\S]{0,600}env\.PREVIEW/.test(src) && !/"X-Robots-Tag"/.test(src)) out.push(["src/index.js", "staging (workers.dev PREVIEW) is not kept out of the index with X-Robots-Tag."]);
          if (!/PREVIEW/.test(src)) out.push(["src/index.js", "no PREVIEW switch: the workers.dev address would serve an indexable copy of the site."]);
        }
      }
      return out;
    },
  },
];
