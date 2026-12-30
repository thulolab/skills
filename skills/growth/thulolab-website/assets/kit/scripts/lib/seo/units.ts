import { createHash } from "node:crypto";
import { APPLIES, type Applies } from "./applies.ts";
import { MANUAL_GROUPS } from "./coverage.ts";
import { PAGE_RULES } from "./rules-page.ts";
import { PDF_RULES } from "./rules-pdf.ts";
import { SITE_RULES } from "./rules-site.ts";
import { SOURCE_RULES } from "./rules-source.ts";
import type { Severity } from "./types.ts";

export type Category = "technical" | "content";
export type Exclusion = "accessibility" | "operations" | "site" | "pdf" | "source" | "manual";
export type Tier = 0 | 1 | 2;
export type Unit = {
  id: string; rule: string; version: number; condition: string; severity: Severity;
  category: Category | null; exclusion: Exclusion | null; tier: Tier; owner: string;
  applies: Applies | null; claims: RegExp | null; blocks: RegExp | null; verify: string;
};
type Shape = { category?: Category; exclusion?: Exclusion; applies?: Applies; tier?: Tier; owner?: string; condition?: string; claims?: RegExp; blocks?: RegExp; version?: number };
type PageShape = Shape & { applies: Applies };

const A = APPLIES;
const technical = (applies: Applies, more: Shape = {}): PageShape => ({ category: "technical", owner: "site template", ...more, applies });
const content = (applies: Applies, more: Shape = {}): PageShape => ({ category: "content", owner: "page editor", ...more, applies });
const outside = (exclusion: Exclusion, applies: Applies, more: Shape = {}): PageShape => ({ exclusion, owner: "site template", ...more, applies });

export const PAGE_UNITS: Record<string, PageShape | Record<string, PageShape>> = {
  "html.structure": technical(A.every, { tier: 1 }),
  "html.lang": technical(A.every),
  "meta.title": content(A.canonical),
  "meta.description": content(A.canonical),
  "meta.canonical": technical(A.needsCanonical, { tier: 1 }),
  "meta.robots": technical(A.every, { tier: 1, blocks: /stops link discovery|on a page that robots allows/ }),
  "meta.robots-limits": technical(A.indexed),
  "meta.hreflang": technical(A.languages),
  "meta.icons": technical(A.canonical),
  "meta.svg-ico-icon": technical(A.canonical),
  "meta.manifest": technical(A.canonical),
  "meta.feed-links": technical(A.canonical),
  "meta.hints": technical(A.canonical),
  "meta.no-duplicates": technical(A.every),
  "social.open-graph": {
    page: technical(A.indexed, { condition: "complete Open Graph set with a real absolute image", claims: /^(missing og:|og:)/ }),
    article: technical(A.indexedArticle, { condition: "article pages carry the article tags", claims: /^(article:|article page lacks )/ }),
  },
  "social.twitter": technical(A.indexed),
  "jsonld.syntax": technical(A.jsonLd, { tier: 1 }),
  "jsonld.entities": {
    page: technical(A.indexed, { condition: "page and publisher schema are present", claims: /^(no page-level schema|no Organization schema|Organization )/ }),
    home: technical(A.indexedHome, { condition: "home pages carry WebSite schema", claims: /^home page has no WebSite schema/ }),
  },
  "jsonld.article": technical(A.article),
  "jsonld.honest": {
    ratings: technical(A.ratings, { tier: 1, condition: "ratings and reviews in schema are visible on the page", claims: /^(AggregateRating|Review) schema/ }),
    breadcrumbs: technical(A.breadcrumbs, { condition: "breadcrumb schema ends at the page itself", claims: /^breadcrumb ends/ }),
  },
  "a11y.landmarks": outside("accessibility", A.every),
  "a11y.headings": content(A.every),
  "a11y.images": {
    alt: content(A.images, { condition: "every image has alt text that says what it shows", claims: /^(has no alt attribute|alt )/ }),
    size: technical(A.images, { condition: "every image has a source, width and height", claims: /^(has no width and height|without src)/ }),
  },
  "a11y.links": {
    target: technical(A.links, { tier: 1, condition: "every link has a real target", claims: /^(without href|link )/ }),
    text: content(A.links, { condition: "link text says where the link goes", claims: /^text "/ }),
    name: outside("accessibility", A.links, { condition: "every link has an accessible name", claims: /^has no accessible name/ }),
    rel: outside("operations", A.links, { condition: "links to a new tab carry rel=noopener", claims: /^opens a new tab/ }),
  },
  "a11y.controls": {
    jumps: technical(A.jumpLinks, { tier: 1, condition: "every jump link lands on an element", claims: /^jump link / }),
    controls: outside("accessibility", A.every, { condition: "controls, regions, tables and media are labelled and in order", claims: /^(?!jump link )/ }),
  },
  "a11y.article-meta": content(A.article),
  "a11y.toc": technical(A.longArticle),
  "links.internal": technical(A.internalLinks, { tier: 1 }),
  "links.external": technical(A.outsideLinks),
  "links.articles": technical(A.article, { owner: "page editor" }),
  "perf.html": technical(A.every),
  "perf.image-loading": technical(A.contentImages),
  "perf.image-format": technical(A.contentImages),
  "perf.image-ratio": technical(A.contentImages),
  "media.names": technical(A.localImages),
  "media.video": technical(A.videos),
  "content.structure": {
    h1: content(A.every, { condition: "exactly one H1, inside main", claims: /^(has \d+ <h1> elements|the <h1> is outside)/ }),
    article: content(A.article, { condition: "articles have an introduction and distinct H2 sections", claims: /^(\d+ H2 sections|no introduction paragraph|H2 ")/ }),
  },
  "content.keywords": {
    article: content(A.indexedArticle, { condition: "the title's keyword is in the opening and a heading", claims: /^(none of the title's keywords|no H2 or H3 contains)/ }),
    density: content(A.longText, { condition: "no word dominates the page", claims: /^"/ }),
  },
  "content.readability": content(A.article),
  "i18n.pages": content(A.translated),
  "analytics.tags": outside("operations", A.canonical),
  "security.policy": outside("operations", A.every),
  "trust.footer": technical(A.canonical),
};

const SITE_BLOCKS: Record<string, RegExp> = {
  "site.noindex": /is noindex but not on NOINDEX_OK/,
  "site.robots": /is disallowed from the whole site|blocks the indexable page|is blocked\. The policy/,
  "site.headers": /sends noindex and covers the indexable page/,
};
const BROKEN_JOURNEYS = new Set(["site.noindex", "site.robots", "site.architecture", "site.sitemap"]);

const isSplit = (shape: PageShape | Record<string, PageShape>): shape is Record<string, PageShape> => typeof (shape as PageShape).applies?.test !== "function";

type RuleInfo = { id: string; severity: Severity; summary: string };
const complete = (rule: RuleInfo, id: string, shape: Shape): Unit => ({
  id, rule: rule.id, version: shape.version ?? 1, condition: shape.condition ?? rule.summary, severity: rule.severity,
  category: shape.category ?? null, exclusion: shape.exclusion ?? null, tier: shape.tier ?? 2, owner: shape.owner ?? "site owner",
  applies: shape.applies ?? null, claims: shape.claims ?? null, blocks: shape.blocks ?? null,
  verify: `node scripts/check-seo.ts --rule ${rule.id}`,
});

export function pageUnits(rules: RuleInfo[] = PAGE_RULES, shapes = PAGE_UNITS): Unit[] {
  return rules.flatMap((rule) => {
    const shape = shapes[rule.id];
    if (!shape) return [];
    return isSplit(shape) ? Object.entries(shape).map(([part, s]) => complete(rule, `${rule.id}.${part}`, s)) : [complete(rule, rule.id, shape)];
  });
}

const native = (rules: RuleInfo[], exclusion: Exclusion): Unit[] =>
  rules.map((rule) => complete(rule, rule.id, { exclusion, tier: BROKEN_JOURNEYS.has(rule.id) ? 1 : 2, blocks: SITE_BLOCKS[rule.id] }));

export function registry(): Unit[] {
  const manual = Object.entries(MANUAL_GROUPS).map(([group, { what }]): Unit => ({
    ...complete({ id: "manual." + group, severity: "error", summary: what }, "manual." + group, { exclusion: "manual" }),
    verify: `do the task, then record it in seo/attestations.json under "${group}"`,
  }));
  return [...pageUnits(), ...native(SITE_RULES, "site"), ...native(PDF_RULES, "pdf"), ...native(SOURCE_RULES, "source"), ...manual];
}

export function registryProblems(units: Unit[] = registry(), rules: RuleInfo[] = PAGE_RULES, shapes = PAGE_UNITS): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const u of units) {
    if (seen.has(u.id)) out.push(`unit ${u.id} is registered twice, so it would count twice.`);
    seen.add(u.id);
    if (!u.category === !u.exclusion) out.push(`unit ${u.id} needs a category or an exclusion, and only one.`);
    if (u.category && !u.applies) out.push(`unit ${u.id} is scored but says nothing about the pages it applies to.`);
  }
  for (const rule of rules) {
    const own = units.filter((u) => u.rule === rule.id);
    if (!own.length) out.push(`page rule ${rule.id} has no unit in scripts/lib/seo/units.ts. Give it a category, or an exclusion with its reason.`);
    if (own.length > 1) for (const u of own) if (!u.claims) out.push(`unit ${u.id} shares its rule and claims no messages, so its findings could count twice.`);
  }
  for (const id of Object.keys(shapes)) if (!rules.some((r) => r.id === id)) out.push(`units.ts registers ${id}, which is not a page rule.`);
  return out;
}

export const registryDigest = (units: Unit[] = registry()): string =>
  createHash("sha256").update(JSON.stringify(units.map((u) => [u.id, u.version, u.rule, u.severity, u.category, u.exclusion, u.applies?.name ?? null, u.claims?.source ?? null]).sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1)))).digest("hex").slice(0, 16);

export const LEADING_TAG = /^<(?:"[^"]*"|[^>"])*>\s*/;
const bare = (message: string): string => message.replace(LEADING_TAG, "");
export const unitOf = (units: Unit[], message: string): Unit | null => {
  if (units.length === 1) return units[0];
  const text = bare(message);
  const hits = units.filter((u) => u.claims?.test(text));
  return hits.length === 1 ? hits[0] : null;
};
