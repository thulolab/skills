import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ORIGIN } from "../../site/lib/paths.ts";
import { ALLOWED_HOSTS_LIST, CONFIG } from "../../site/lib/site-config.ts";

const LANGS = CONFIG.languages;
const SHARE_SIZES = CONFIG.share;
import { htmlFile, type Doc } from "./content-doc.ts";
import { HOME, metaMap, duplicateMetaErrors, norm, kinds, isEmpty, pathOf, refOf, jsonLdOf, breadcrumbErrors } from "./schema-helpers.ts";

export const REQUIRED: Record<string, string[]> = {
  Article: ["headline", "image", "author", "publisher", "datePublished", "dateModified", "mainEntityOfPage"],
  BreadcrumbList: ["itemListElement"],
  ListItem: ["position", "name"],
  FAQPage: ["mainEntity"],
  Question: ["name", "acceptedAnswer"],
  Answer: ["text"],
  WebSite: ["name", "url"],
  Organization: ["name", "url", "logo"],
  ItemList: ["itemListElement"],
  ImageObject: ["url"],
  WebPage: ["name", "url", "description"],
  ...CONFIG.schema.required,
};
const DAY = CONFIG.schema.dateTimes ? /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}Z)?$/ : /^\d{4}-\d{2}-\d{2}$/;
const HOME_TYPES: Record<string, string[]> = CONFIG.homeTypes;
const LOGO_HOSTS = new Set([ORIGIN, ...ALLOWED_HOSTS_LIST.map((h) => "https://" + h)]);

export function checkPage(doc: Doc, raw: string, root: string, docs: Record<string, Doc>, todayIso: string, articlePages: Set<string>): string[] {
  const out: string[] = [];
  const meta = metaMap(raw);
  const url = doc.url;
  out.push(...duplicateMetaErrors(url, raw));

  if (doc.canonical !== ORIGIN + url) out.push(url + ": canonical is " + (doc.canonical || "missing") + ", expected " + ORIGIN + url);
  if (/[?#]|utm_|fbclid|gclid/.test(doc.canonical)) out.push(url + ": canonical " + doc.canonical + " carries a query, fragment or tracking parameter.");
  for (const tag of ["og:type", "og:locale", "og:url", "og:title", "og:description", "og:site_name", "og:image", "og:image:width", "og:image:height", "og:image:alt", "twitter:card", "twitter:site", "twitter:creator", "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt"]) {
    if (!meta[tag]) out.push(url + ": missing " + tag + " metadata.");
  }
  if (meta["og:url"] && meta["og:url"] !== doc.canonical) out.push(url + ": og:url " + meta["og:url"] + " differs from canonical " + doc.canonical);
  if (meta["twitter:card"] && meta["twitter:card"] !== "summary_large_image") out.push(url + ": twitter:card is " + meta["twitter:card"] + ", expected summary_large_image.");
  for (const tag of ["og:image", "twitter:image"]) {
    const image = meta[tag];
    if (!image) continue;
    if (!image.startsWith(ORIGIN + "/")) out.push(url + ": " + tag + " is not an absolute " + ORIGIN + " URL.");
    else if (!existsSync(join(root, image.slice(ORIGIN.length).replace(/^\/+/, "")))) out.push(url + ": " + tag + " " + image + " is missing from the build.");
  }
  const ogWidth = Number(meta["og:image:width"]), ogHeight = Number(meta["og:image:height"]);
  if (meta["og:image:width"] && meta["og:image:height"] && (ogWidth !== SHARE_SIZES.og[0] || ogHeight !== SHARE_SIZES.og[1])) {
    out.push(url + ": og:image is " + ogWidth + "x" + ogHeight + ", expected " + SHARE_SIZES.og.join("x") + ".");
  }
  const isArticlePage = articlePages.has(url);
  if (isArticlePage && meta["og:type"] && meta["og:type"] !== "article") out.push(url + ": og:type is " + meta["og:type"] + ", expected article.");
  if (!isArticlePage && meta["og:type"] && meta["og:type"] !== "website") out.push(url + ": og:type is " + meta["og:type"] + ", expected website.");
  if (isArticlePage) {
    for (const tag of ["article:published_time", "article:modified_time", "article:author"]) {
      if (!meta[tag]) out.push(url + ": missing " + tag + " metadata.");
    }
    const p = meta["article:published_time"], m = meta["article:modified_time"];
    if (p && !DAY.test(p)) out.push(url + ": article:published_time is not an ISO date.");
    if (m && !DAY.test(m)) out.push(url + ": article:modified_time is not an ISO date.");
    if (p && m && DAY.test(p) && DAY.test(m) && m.slice(0, 10) < p.slice(0, 10)) out.push(url + ": article:modified_time is before article:published_time.");
    if (p && DAY.test(p) && p.slice(0, 10) > todayIso) out.push(url + ": article:published_time is in the future.");
  }
  if (meta["og:type"] && !["article", "website"].includes(meta["og:type"])) out.push(url + ": og:type " + meta["og:type"] + " is not article or website.");

  const canonicals = [...raw.matchAll(/<link\b[^>]*\brel="canonical"[^>]*>/g)];
  if (canonicals.length !== 1) out.push(url + ": has " + canonicals.length + " canonical links, needs exactly one.");

  const alternates: [string, string][] = [];
  for (const m of raw.matchAll(/<link\b[^>]*\brel="alternate"[^>]*>/g)) {
    const tag = m[0];
    const code = /\bhreflang="([^"]+)"/.exec(tag)?.[1];
    const href = /\bhref="([^"]+)"/.exec(tag)?.[1];
    if (!code) continue;
    if (!href) { out.push(url + ": hreflang " + code + " has no href."); continue; }
    alternates.push([code, href]);
  }
  if (alternates.length) {
    const seen = new Set<string>();
    for (const [code, href] of alternates) {
      if (seen.has(code)) out.push(url + ": hreflang " + code + " is listed twice.");
      seen.add(code);
    }
    if (!seen.has("x-default")) out.push(url + ": hreflang alternates have no x-default.");
    const selfCode = LANGS[doc.lang] ?? doc.lang;
    const self = alternates.find(([code]) => code === selfCode);
    if (!self) out.push(url + ": hreflang alternates do not list its own language " + selfCode + ".");
    else if (self[1] !== doc.canonical) out.push(url + ": hreflang " + selfCode + " points at " + self[1] + ", not its canonical " + doc.canonical + ".");
    for (const [code, href] of alternates) {
      const path = pathOf(href);
      if (path === null) { out.push(url + ": hreflang " + code + " points off the site: " + href); continue; }
      const target = docs[path];
      if (!target) { out.push(url + ": hreflang " + code + " points at " + path + ", which is not built."); continue; }
      if (code === "x-default") continue;
      const targetRaw = readFileSync(htmlFile(root, path), "utf8");
      const back = [...targetRaw.matchAll(/<link\b[^>]*\brel="alternate"[^>]*>/g)].some((m) => {
        const c = /\bhreflang="([^"]+)"/.exec(m[0])?.[1];
        const h = /\bhref="([^"]+)"/.exec(m[0])?.[1];
        return c === selfCode && h === doc.canonical;
      });
      if (!back) out.push(url + ": hreflang " + code + " -> " + path + " is not reciprocal.");
    }
  }

  const parsed = jsonLdOf(doc);
  out.push(...parsed.errors);
  if (!parsed.nodes.length) out.push(url + ": has no structured data (JSON-LD).");
  const allKinds = new Set(parsed.nodes.flatMap(kinds));
  if (HOME.test(url)) {
    for (const kind of HOME_TYPES[url] ?? ["Organization", "WebSite"]) {
      if (!allKinds.has(kind)) out.push(url + ": home page JSON-LD has no " + kind + ".");
    }
  }
  if (isArticlePage) {
    if (!CONFIG.schema.article.some((kind) => allKinds.has(kind))) out.push(url + ": article page has no Article JSON-LD.");
    const posts = parsed.nodes.filter((node) => kinds(node).some((kind) => CONFIG.schema.article.includes(kind)));
    const missing = posts.map((node) => ["dateModified", "publisher", "mainEntityOfPage", "description"].filter((key) => isEmpty(node[key])));
    if (posts.length && missing.every((keys) => keys.length)) for (const key of missing[0]) out.push(url + ": the article's own JSON-LD lacks " + key + ".");
    if (!allKinds.has("BreadcrumbList")) out.push(url + ": article page has no BreadcrumbList JSON-LD.");
  }
  let hasFaq = false;
  for (const node of parsed.nodes) {
    const nodeKinds = kinds(node);
    if (nodeKinds.includes("FAQPage")) hasFaq = true;
    for (const kind of nodeKinds) {
      for (const key of REQUIRED[kind] ?? []) {
        if (isEmpty(node[key])) out.push(url + ": " + kind + " JSON-LD lacks " + key + ".");
      }
    }
    if (nodeKinds.some((kind) => CONFIG.schema.article.includes(kind))) {
      const published = String(node.datePublished ?? ""), modified = String(node.dateModified ?? "");
      if (!/^\d{4}-\d{2}-\d{2}/.test(published) || !/^\d{4}-\d{2}-\d{2}/.test(modified)) out.push(url + ": Article dates are not ISO.");
      else {
        if (modified.slice(0, 10) < published.slice(0, 10)) out.push(url + ": Article dateModified is before datePublished.");
        if (published.slice(0, 10) > todayIso) out.push(url + ": Article datePublished is in the future.");
      }
      if (typeof node.headline === "string" && [...node.headline].length > 110) out.push(url + ": Article headline is over 110 characters.");
      const mainPage = refOf(node.mainEntityOfPage);
      if (node.mainEntityOfPage && mainPage !== doc.canonical) out.push(url + ": Article mainEntityOfPage " + mainPage + " is not the canonical URL.");
      const pMeta = meta["article:published_time"], mMeta = meta["article:modified_time"];
      if (pMeta && /^\d{4}-\d{2}-\d{2}/.test(published) && published.slice(0, 10) !== pMeta.slice(0, 10)) out.push(url + ": article:published_time " + pMeta + " differs from Article datePublished " + published + ".");
      if (mMeta && /^\d{4}-\d{2}-\d{2}/.test(modified) && modified.slice(0, 10) !== mMeta.slice(0, 10)) out.push(url + ": article:modified_time " + mMeta + " differs from Article dateModified " + modified + ".");
      const images: string[] = Array.isArray(node.image) ? node.image.map(String) : node.image ? [String(node.image)] : [];
      const kindsSeen = new Set<string>();
      for (const image of images) {
        const path = pathOf(image);
        if (path === null || !existsSync(join(root, path.replace(/^\/+/, "")))) out.push(url + ": Article image " + image + " is missing from the build.");
        const match = /-(16x9|4x3|1x1|og)\.(?:jpe?g|png|webp)$/.exec(path ?? "");
        if (match) kindsSeen.add(match[1]);
      }
      if (images.length) {
        for (const kind of CONFIG.schema.imageCuts) if (!kindsSeen.has(kind)) out.push(url + ": Article image variants lack the " + kind + " cut.");
      }
      if (node.thumbnailUrl) {
        const path = pathOf(String(node.thumbnailUrl));
        if (path === null || !existsSync(join(root, path.replace(/^\/+/, "")))) out.push(url + ": Article thumbnailUrl is missing from the build.");
        else if (CONFIG.schema.imageCuts.includes("1x1") && !/-1x1\./.test(path)) out.push(url + ": Article thumbnailUrl is not the 1x1 cut.");
      }
    }
    if (nodeKinds.includes("Organization")) {
      const logo = typeof node.logo === "string" ? node.logo : node.logo?.url;
      if (logo) {
        let parsedLogo: URL | null = null;
        try { parsedLogo = new URL(String(logo), ORIGIN); } catch { /* invalid below */ }
        if (!parsedLogo || parsedLogo.protocol !== "https:") out.push(url + ": Organization logo " + logo + " is not an absolute https URL.");
        else if (parsedLogo.origin === ORIGIN) {
          if (!existsSync(join(root, parsedLogo.pathname.replace(/^\/+/, "")))) out.push(url + ": Organization logo " + logo + " is missing from the build.");
        } else if (!LOGO_HOSTS.has(parsedLogo.origin)) out.push(url + ": Organization logo " + logo + " is from an unchecked host.");
      }
      if (node.url && !/^https:\/\/[^/]+\/?$/.test(String(node.url))) out.push(url + ": Organization url is not an origin: " + node.url);
    }
    if (nodeKinds.includes("FAQPage")) {
      const list = Array.isArray(node.mainEntity) ? node.mainEntity : [];
      if (!list.length) out.push(url + ": FAQPage has no questions.");
      for (const question of list) {
        const name = norm(String(question.name ?? ""));
        const answer = norm(String(question.acceptedAnswer?.text ?? ""));
        if (!name || !answer) out.push(url + ": FAQPage has an empty question or answer.");
        else if (question["@type"] !== "Question" || question.acceptedAnswer?.["@type"] !== "Answer") out.push(url + ": FAQPage entry is not a Question with an Answer: " + name.slice(0, 60));
      }
    }
    if (nodeKinds.includes("ListItem") && !node.item && !node.url) {
      out.push(url + ": ListItem " + (node.position ?? "?") + " has no item or url.");
    }
    if (nodeKinds.includes("ItemList")) {
      const items = Array.isArray(node.itemListElement) ? node.itemListElement : [];
      if (!items.length) out.push(url + ": ItemList has no items.");
      for (let i = 0; i < items.length; i++) {
        if (Number(items[i].position) !== i + 1) { out.push(url + ": ItemList positions are not 1..n."); break; }
        if (items[i].url) {
          const path = pathOf(String(items[i].url));
          if (path !== null && !docs[path]) out.push(url + ": ItemList entry " + items[i].url + " is not a built page.");
        }
      }
    }
    if (nodeKinds.includes("WebSite") && node.url) {
      if (pathOf(String(node.url)) === null) out.push(url + ": WebSite url is off site: " + node.url);
    }
  }
  out.push(...breadcrumbErrors(url, parsed.nodes, raw, docs));
  const questions = doc.headings.filter((h) => h.level === 3 && /[?？]\s*$/.test(h.text.trim())).length;
  if (!HOME.test(url) && questions >= 3 && !hasFaq) out.push(url + ": shows " + questions + " questions but has no FAQPage JSON-LD.");
  return out;
}
