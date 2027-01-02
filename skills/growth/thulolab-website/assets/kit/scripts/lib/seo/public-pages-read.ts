import { existsSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { Robots } from "../../seo-crawl-robots.ts";
import { files, unescape } from "../html-reader.ts";
import { ownPath, listings, sitemapFiles } from "../published-lists.ts";
import type { Alternate, Article, Claim, Data, Policy, PublicPage, Release } from "../public-pages.ts";
import { REQUIRED } from "../schema-checks.ts";
import { isEmpty, pathOf } from "../schema-helpers.ts";
import { isFile } from "../site-checks.ts";
import { CONFIG, ORIGIN, ORIGIN_PATTERN, BUILT_PREFIX, WORKER_PATHS } from "../../../site/lib/site-config.ts";
import { isOut, listArticles, today } from "../../../site/lib/release.ts";
import { languageLinks, NOINDEX_OK } from "./applies.ts";
import { diskPath } from "./assets.ts";
import { recordedDays } from "./article-days.ts";
import { pageKey } from "./page-groups-record.ts";
import { builtFiles, deployedRoot, digestOf } from "./build-identity.ts";
import { pathLang, type SiteCtx } from "./context.ts";
import { isRefused, WELCOME } from "./crawlers.ts";
import { ldNodes, typesOf, type Doc } from "./doc.ts";
import { git, readJson, SEO } from "./gate-files.ts";
import { cleanPath, hopsFrom, linkGraph, retiredTargets } from "./link-graph.ts";
import { glob, headerBlocks } from "./rules-site-crawl.ts";

const HOME = "/";
const FEED = /<(rss|feed)\b/;
const NAMED_FIELDS = ["url", "item", "mainEntityOfPage", "logo", "image", "thumbnailUrl", "contentUrl"];
const RATED = ["ratingValue", "ratingCount", "reviewCount"];
const sorted = (values: Iterable<string>): string[] => [...values].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const unique = (values: Iterable<string>): string[] => sorted(new Set(values));
const attempt = <T,>(fn: () => T): T | null => { try { return fn(); } catch { return null; } };
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);
const words = (text: string): string => " " + (unescape(text.replace(/<[^>]*>/g, " ")).normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(" ") + " ";
const numbers = (text: string): Set<string> => new Set((text.match(/\d[\d.,\u00a0\u202f']*/g) ?? []).map((n) => n.replace(/\D/g, "")));
const isPage = (html: string): boolean => /<(?:!doctype|html|head|body)\b/i.test(html);

const known = (c: SiteCtx, path: string): string => {
  if (c.pages.has(path)) return path;
  const plain = attempt(() => decodeURIComponent(path)) ?? path;
  return c.pages.has(plain) || isFile(diskPath(c.root, plain)) ? plain : path;
};
const full = (c: SiteCtx, address: string): string => {
  const own = ownPath(address);
  return own === null ? (address.startsWith("/") ? "(no host) " : "") + address : known(c, own);
};

function claimsOf(c: SiteCtx, d: Doc, nodes: Record<string, unknown>[]): Claim[] {
  const out: Claim[] = [], body = d.all("body")[0]?.text ?? "", seen = words(body), digits = numbers(body);
  const meta = (key: string) => d.metaContent("property", key) ?? "";
  const shown = (field: string, says: unknown, also: string[] = []) => {
    if (typeof says !== "string" || !says.trim()) return;
    const said = words(says), held = seen.includes(said) || also.some((text) => words(text) === said);
    out.push({ field, says, shows: held ? [says] : also.filter(Boolean) });
  };
  const counted = (field: string, says: unknown) => {
    if ((typeof says === "number" || typeof says === "string") && Number(says) !== 0) out.push({ field, says: String(says), shows: digits.has(String(says).replace(/\D/g, "")) ? [String(says)] : [] });
  };
  const days = (key: string) => unique([meta(key), ...d.all("time").map((t) => t.attrs.get("datetime") ?? "")].filter(Boolean).map((text) => text.slice(0, 10)));
  for (const n of nodes) {
    const types = typesOf(n);
    const main = list(n.mainEntityOfPage ?? n.url)[0] as { "@id"?: unknown; url?: unknown } | string | undefined;
    const about = String((typeof main === "object" ? main["@id"] ?? main.url : main) ?? "");
    if (types.some((type) => CONFIG.schema.article.includes(type)) && known(c, pathOf(about) ?? "") === d.url) {
      shown("headline", n.headline, [d.h1, d.all("title")[0]?.text ?? "", meta("og:title")]);
      for (const [field, key] of [["datePublished", "article:published_time"], ["dateModified", "article:modified_time"]]) if (typeof n[field] === "string") out.push({ field, says: (n[field] as string).slice(0, 10), shows: days(key) });
      for (const who of list(n.author)) shown("author", typeof who === "string" ? who : (who as { name?: unknown }).name, [d.metaContent("name", "author") ?? "", meta("article:author")]);
    }
    if (types.includes("AggregateRating") || types.includes("Rating")) for (const field of RATED) counted(field, n[field]);
    if (types.includes("Offer")) counted("price", n.price);
    if (types.includes("Question")) { shown("question", n.name); for (const a of list(n.acceptedAnswer)) shown("answer", (a as { text?: unknown }).text); }
  }
  return out;
}

function dataOf(c: SiteCtx, d: Doc): Data {
  const nodes = ldNodes(d);
  const refs = nodes.flatMap((n) => NAMED_FIELDS.flatMap((field) => list(n[field]).flatMap((value) => {
    const said = typeof value === "string" ? value : (value as { url?: unknown; "@id"?: unknown }).url ?? (value as { "@id"?: unknown })["@id"];
    const path = typeof said === "string" && /^(?:https?:|\/)/.test(said) ? pathOf(said) : null;
    return path === null ? [] : [known(c, path)];
  })));
  return {
    unread: d.all("script").filter((s) => /^application\/ld\+json\b/i.test(s.attrs.get("type") ?? "")).length - d.ldBlocks.length,
    nodes: nodes.flatMap((n) => typesOf(n).filter((type) => Object.hasOwn(REQUIRED, type)).map((type) => ({ type, fields: sorted(Object.keys(n).filter((key) => !isEmpty(n[key]))) }))),
    claims: claimsOf(c, d, nodes), refs: unique(refs),
  };
}

function blockers(c: SiteCtx): (url: string) => string[] {
  const path = join(c.root, "robots.txt"), robots = new Robots(existsSync(path) ? readFileSync(path, "utf8").split("\n") : []);
  const shut = headerBlocks(c.headersText).filter((b) => b.lines.some((line) => /^x-robots-tag:.*\b(?:noindex|none)\b/i.test(line))).map((b) => ({ pattern: b.pattern, test: glob(b.pattern) }));
  return (url) => [
    ...["*", ...WELCOME.filter((name) => !isRefused(name))].filter((bot) => !robots.canFetch(bot, ORIGIN + url)).map((bot) => "robots.txt for " + bot),
    ...shut.filter((b) => b.test.test(BUILT_PREFIX + url)).map((b) => "X-Robots-Tag on " + b.pattern),
  ];
}

function linksOf(c: SiteCtx, retired: Record<string, string>): Map<string, string[]> {
  const graph = linkGraph(c, retired), out = new Map<string, Set<string>>([...c.pages.keys()].map((url) => [url, new Set<string>()]));
  for (const [source, target] of graph.edges) out.get(source)!.add(target);
  for (const { source, target } of graph.broken) out.get(source)!.add(target);
  for (const { source, target, to, via } of graph.redirects) out.get(source)!.add(via === "slash" ? to! : target);
  return new Map([...out].map(([url, targets]) => [url, sorted(targets)]));
}

function pagesOf(c: SiteCtx, links: Map<string, string[]>, built: string): PublicPage[] {
  const open = new Map([...links].filter(([url]) => c.indexable.has(url)).map(([url, targets]) => [url, new Set(targets.filter((to) => c.indexable.has(to)))]));
  const depth = hopsFrom(open, [HOME]), via = new Map<string, string>(), blocked = blockers(c);
  for (const [url, targets] of open) for (const to of targets) if (!via.has(to) && depth.has(url) && depth.get(to) === depth.get(url)! + 1) via.set(to, url);
  return sorted(links.keys()).map((url) => {
    const d = c.docs.get(url)!, language = pathLang(url);
    const alternates: Alternate[] = languageLinks(d).map((l) => ({ language: l.attrs.get("hreflang")!, url: full(c, l.attrs.get("href") ?? "") }));
    return {
      url, file: relative(built, c.pages.get(url)!.path).split(sep).join("/"), hidden: !c.indexable.has(url), language: CONFIG.languages[language] ?? language,
      canonicals: d.links("canonical").map((l) => full(c, l.attrs.get("href") ?? "")),
      alternates: alternates.sort((a, b) => (a.language < b.language ? -1 : a.language > b.language ? 1 : 0)),
      links: links.get(url)!, via: via.get(url) ?? null, depth: depth.get(url) ?? null, blocked: blocked(url), data: dataOf(c, d),
    };
  });
}

function articlesOf(web: string): Article[] {
  const day = today(), days = recordedDays(web);
  return listArticles(web).flatMap((a) => {
    const released = isOut(a, day);
    if (released && a.meta.draft === "yes") return [];
    const declared = a.meta.alternates?.split(/\s+/).map((pair) => pair.split("=")[1]).filter(Boolean);
    return [{ url: a.path, lang: a.lang, released, recorded: days?.get(pageKey(a.path)) ?? null, translations: declared ? unique(declared).filter((url) => url !== a.path) : null }];
  }).sort((a, b) => (a.url < b.url ? -1 : 1));
}

function namedIn(c: SiteCtx, file: string, closed: Set<string>): string[] {
  if (!existsSync(join(c.root, file))) return [];
  const text = readFileSync(join(c.root, file), "utf8"), address = ORIGIN_PATTERN + "(/[^)\\s<>\"'`]*)?";
  const linked = [...text.matchAll(new RegExp("\\]\\(" + address + "\\)", "g"))].map((m) => known(c, cleanPath(m[1] ?? HOME)));
  const bare = [...text.matchAll(new RegExp(address, "g"))].map((m) => known(c, cleanPath(m[1] ?? HOME).replace(/[.,;:!?]+$/, "")));
  return [...linked, ...bare.filter((url) => c.pages.has(url) || closed.has(url))];
}

export function readPublic(loaded: SiteCtx): { policy: Policy; release: Release; counted: string } {
  const pages = new Map([...loaded.pages].filter(([, page]) => isPage(page.text)));
  const c: SiteCtx = { ...loaded, pages, docs: new Map([...loaded.docs].filter(([url]) => pages.has(url))) };
  const built = deployedRoot(c.root), all = builtFiles(built), counted = digestOf(all);
  const gone = readJson<Record<string, unknown>>("retired-urls.json", {}), to = retiredTargets(c.web), articles = articlesOf(c.web);
  const plans = CONFIG.feeds.flatMap((lang) => ["rss.xml", "atom.xml"].map((name) => ({ path: (lang === "en" ? "/" : "/" + lang + "/") + name, lang })));
  const extra = files(c.root, ".xml").map((path) => "/" + relative(c.root, path).split(sep).join("/")).filter((path) => !plans.some((p) => p.path === path) && FEED.test(readFileSync(join(c.root, path), "utf8").slice(0, 2000)));
  const feeds = [...plans.map((p) => p.path), ...extra].filter((path) => existsSync(join(c.root, path)))
    .map((path) => ({ path, entries: sorted(listings(readFileSync(join(c.root, path), "utf8")).filter((e) => e.kind === "item" || e.kind === "entry").map((e) => full(c, e.address.split(/[?#]/)[0]))) }));
  const maps = sitemapFiles(c.root), lost = maps.filter((name) => !existsSync(join(c.root, name)));
  const sitemap = maps.filter((name) => !lost.includes(name)).flatMap((name) => listings(readFileSync(join(c.root, name), "utf8")).filter((e) => e.kind === "url")
    .map((e) => ({ url: full(c, e.address), date: /^\d{4}-\d{2}-\d{2}T/.test(e.date) ? e.date.slice(0, 10) : e.date })));
  const closed = new Set([...articles.filter((a) => !a.released).map((a) => a.url), ...Object.keys(gone)]);
  const llms = unique(["llms.txt", "llms-full.txt"].flatMap((name) => namedIn(c, name, closed)));
  const retired = sorted(Object.keys(gone)).map((from) => ({ from, to: to[from] === undefined ? null : known(c, cleanPath(to[from])) }));
  const list = pagesOf(c, linksOf(c, to), built);
  const named = [...llms, ...retired.flatMap((m) => m.to ?? []), ...list.flatMap((page) => page.data.refs)];
  const published = existsSync(SEO("published-urls.txt")) ? readFileSync(SEO("published-urls.txt"), "utf8").split("\n").filter(Boolean) : [];
  return {
    counted,
    policy: {
      origin: ORIGIN, home: HOME, day: today(), hidden: NOINDEX_OK, services: unique(named.filter((url) => !c.pages.has(url) && WORKER_PATHS.test(url))),
      published: unique([...published, ...articles.filter((a) => a.recorded !== null).map((a) => a.url)]), retired, articles, feeds: plans, required: REQUIRED,
    },
    release: {
      build: {
        commit: attempt(() => git("rev-parse", "HEAD").trim()), dirty: (attempt(() => git("status", "--porcelain", "--", ".").trim()) ?? "") !== "",
        output: counted, prefix: c.root === built ? "" : relative(built, c.root).split(sep).join("/") + "/", files: all,
      },
      unread: maps.length ? lost : ["sitemap.xml"], pages: list, sitemap: sitemap.sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0)), feeds, llms,
    },
  };
}
