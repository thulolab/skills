import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { websiteRoot } from "../data-files.ts";
import { readChecklist } from "./checklist.ts";
import { type Ref, X, M, C } from "./coverage-refs.ts";
import { PAGES_MAP } from "./coverage-pages.ts";
import { SITE_MAP } from "./coverage-site.ts";

export type Item = { id: string; section: number; position: number; text: string };

export function checklistItems(path?: string): Item[] {
  const out: Item[] = [];
  let section = 0, position = 0;
  for (const line of readChecklist(path).split("\n")) {
    const h = /^## (\d+)\./.exec(line);
    if (h) { section = Number(h[1]); position = 0; continue; }
    const b = /^\* (.*)$/.exec(line);
    if (b && section) { position++; out.push({ id: `${section}.${position}`, section, position, text: b[1] }); }
  }
  return out;
}

export const MANUAL_GROUPS: Record<string, { days: number; what: string }> = {
  "keyword-research": { days: 35, what: "keyword, intent, SERP, competitor and question research for the site (marketing/PLAYBOOK-monthly.md, OpenSEO)" },
  "backlinks": { days: 35, what: "backlink and referring-domain monitoring, outreach, lost links, anchor mix, spam links (OpenSEO backlinks, Search Console links)" },
  "search-console": { days: 35, what: "Search Console and Bing Webmaster: sitemap submitted, coverage, crawled/discovered-not-indexed, canonicals, crawl errors, manual actions, security issues, rich results, URL inspection of new pages" },
  "field-performance": { days: 35, what: "Core Web Vitals field data, PageSpeed Insights and Lighthouse on one page per template, server response" },
  "live-crawl": { days: 35, what: "node scripts/seo-crawl.ts against production: redirects, status codes, soft 404s, SSL, compression, HTTP version, headers, raw vs rendered HTML" },
  "social-preview": { days: 90, what: "share one page per template to X, Facebook and LinkedIn debuggers and read the card" },
  "schema-validators": { days: 90, what: "Schema.org Validator and Google Rich Results Test on one page per template" },
  "accessibility-audit": { days: 90, what: "contrast, keyboard path and a screen reader pass (VoiceOver) on one page per template; typography check" },
  "content-review": { days: 90, what: "facts, statistics, screenshots, freshness, originality, grammar, consolidation and pruning across the content inventory" },
  "editorial-review": { days: 180, what: "author pages, credentials, first-hand experience, citation practice and the editorial policy still match how the site is run" },
  "architecture-review": { days: 90, what: "hubs, topic clusters, pillar and supporting pages, link distribution, sitewide links, category and tag use, retired URLs" },
  "analytics-reporting": { days: 35, what: "monthly report: organic traffic, conversions, impressions, clicks, CTR, position, landing pages, devices, countries, rankings" },
  "ai-visibility": { days: 35, what: "brand mentions, AI referral traffic and citations in AI answers (marketing/PLAYBOOK-monthly.md)" },
  "security-ops": { days: 90, what: "dependency updates, account protection and 2FA on GitHub and Cloudflare, backups and restore of the repository, uptime, certificate and error monitoring, injected content scan" },
};

const MAP: [string, string, Ref[]][] = [
  ...PAGES_MAP,
  ...SITE_MAP,

  ["23.1", "23.1", [C("md.depth")]], ["23.2", "23.2", [C("content.length")]], ["23.3", "23.3", [C("md.frontmatter"), C("md.article-body")]], ["23.4", "23.4", [C("md.article-body"), C("content.keywords")]],
  ["23.5", "23.5", [C("md.boilerplate")]], ["23.6", "23.6", [C("md.duplicate-text")]], ["23.7", "23.7", [C("md.overlap")]], ["23.8", "23.8", [C("md.readiness"), C("content.readability")]],
  ["23.9", "23.9", [C("md.freshness")]], ["23.10", "23.10", [C("md.pace"), C("md.pace-week")]], ["23.11", "23.11", [C("md.readiness"), C("content.markdown-leak")]],

  ["24.1", "24.1", [C("md.editorial")]], ["24.2", "24.3", [X("check-site")]], ["24.4", "24.4", [C("md.editorial"), C("links.external")]], ["24.5", "24.5", [M("content-review")]],

  ["25.1", "25.1", [C("md.faq"), C("jsonld.faq")]], ["25.2", "25.2", [C("jsonld.honest")]], ["25.3", "25.3", [C("site.architecture")]], ["25.4", "25.4", [C("links.articles"), C("md.editorial")]], ["25.5", "25.5", [C("md.language")]],

  ["26.1", "26.1", [C("site.release"), X("check-site")]], ["26.2", "26.7", [X("check-site")]], ["26.8", "26.9", [X("check-schema")]],
];

const num = (s: string) => Number(s.split(".")[1]);

const OVERRIDES = resolve(websiteRoot(), "seo/coverage-overrides.json");

const ids = (from: string, to: string): string[] => {
  const section = from.split(".")[0];
  if (to.split(".")[0] !== section) throw new Error(`coverage range ${from}-${to} crosses sections`);
  const out: string[] = [];
  for (let n = num(from); n <= num(to); n++) out.push(`${section}.${n}`);
  return out;
};

export function coverage(): Map<string, Ref[]> {
  const out = new Map<string, Ref[]>();
  for (const [from, to, refs] of MAP) for (const id of ids(from, to)) out.set(id, [...(out.get(id) ?? []), ...refs]);
  const overrides: [string, string, Ref[]][] = existsSync(OVERRIDES) ? JSON.parse(readFileSync(OVERRIDES, "utf8")) : [];
  for (const [from, to, refs] of overrides) for (const id of ids(from, to)) out.set(id, refs);
  return out;
}
