import { ldNodes, typesOf, type Doc } from "./doc.ts";
import { diskPath, imageInfo } from "./assets.ts";
import { SITE, sitePath } from "./context.ts";
import { ISO, ABSOLUTE, BARE, isArticle, wordCount } from "./rules-page-helpers.ts";
import { APPLIES, isHome } from "./applies.ts";
import { type PageRule } from "./rules-page.ts";

const OG_TYPES = new Set(["website", "article"]);
const TWITTER_CARDS = new Set(["summary", "summary_large_image", "app", "player"]);

function ldDates(d: Doc): string[] {
  const out: string[] = [];
  for (const n of ldNodes(d)) for (const k of ["datePublished", "dateModified", "dateCreated"]) {
    if (typeof n[k] === "string" && !ISO.test(n[k] as string)) out.push(`JSON-LD ${k} "${n[k]}" is not an ISO 8601 date. Write YYYY-MM-DD.`);
  }
  return out;
}

export const SOCIAL_RULES: PageRule[] = [
  {
    id: "social.open-graph", severity: "error", summary: "complete Open Graph set with a real 1200 x 630 absolute image and article tags",
    run(d, c) {
      if (!APPLIES.indexed.test(d, c)) return [];
      const out: string[] = [];
      const og = (k: string) => d.metaContent("property", "og:" + k);
      for (const k of ["type", "title", "description", "url", "site_name", "locale", "image", "image:width", "image:height", "image:alt"]) if (!og(k)) out.push(`missing og:${k}.`);
      if (og("type") && !OG_TYPES.has(og("type")!)) out.push(`og:type "${og("type")}" is not website or article.`);
      if (og("url") && og("url") !== SITE + d.url) out.push(`og:url ${og("url")} is not the canonical ${SITE + d.url}.`);
      const img = og("image");
      if (img) {
        if (!ABSOLUTE.test(img)) out.push(`og:image ${img} is not absolute https.`);
        else {
          const info = imageInfo(diskPath(c.root, sitePath(img) ?? ""));
          if (!info) out.push(`og:image ${img} is not a readable file in the build.`);
          else {
            if (info.w < 1200 || info.h < 630) out.push(`og:image is ${info.w}x${info.h}, the floor is 1200x630.`);
            if (og("image:width") && (Number(og("image:width")) !== info.w || Number(og("image:height")) !== info.h)) out.push(`og:image:width/height say ${og("image:width")}x${og("image:height")} but the file is ${info.w}x${info.h}.`);
          }
        }
      }

      for (const [a, b] of [["og:title", "twitter:title"], ["og:description", "twitter:description"], ["og:image", "twitter:image"], ["og:image:alt", "twitter:image:alt"]] as const) {
        const x = d.metaContent("property", a), y = d.metaContent("name", b);
        if (x && y && x !== y) out.push(`${a} and ${b} differ: "${String(x).slice(0, 40)}" and "${String(y).slice(0, 40)}".`);
      }
      if (isArticle(d)) {
        const who = d.metaContent("property", "article:author");
        if (who && !ABSOLUTE.test(who)) out.push(`article:author ${who} is not an absolute https URL.`);
        for (const k of ["published_time", "modified_time", "author", "section", "tag"]) if (!d.metaContent("property", "article:" + k)) out.push(`article page lacks article:${k}.`);
        const p = d.metaContent("property", "article:published_time"), m = d.metaContent("property", "article:modified_time");
        if (p && m && m < p) out.push(`article:modified_time ${m} is before published_time ${p}.`);
      }
      return out;
    },
  },
  {
    id: "social.twitter", severity: "error", summary: "complete X card: type, site, creator, title, description, image, alt",
    run(d, c) {
      if (!APPLIES.indexed.test(d, c)) return [];
      const out: string[] = [];
      const card = d.metaContent("name", "twitter:card");
      if (!card) out.push("missing twitter:card.");
      else if (!TWITTER_CARDS.has(card)) out.push(`twitter:card "${card}" is not a card type.`);
      for (const k of ["site", "creator", "title", "description", "image", "image:alt"]) if (!d.metaContent("name", "twitter:" + k)) out.push(`missing twitter:${k}.`);
      const img = d.metaContent("name", "twitter:image");
      if (img && !ABSOLUTE.test(img)) out.push(`twitter:image ${img} is not absolute https.`);
      return out;
    },
  },
  {
    id: "jsonld.syntax", severity: "error", summary: "every JSON-LD block parses, uses schema.org, has types, unique absolute ids, ISO dates",
    run(d) {
      const out: string[] = [];
      const blocks = [...d.html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
      if (!blocks.length && !BARE(d)) return ["no JSON-LD on an indexable page. Pass ld blocks to the layout."];
      for (const b of d.ldBlocks as Record<string, unknown>[]) {
        const ctx = (b as any)?.["@context"];
        if (!/^https?:\/\/schema\.org\/?$/.test(String(ctx ?? ""))) out.push(`JSON-LD @context is ${JSON.stringify(ctx)}, needs "https://schema.org".`);
      }
      const ids = new Map<string, number>();
      for (const n of ldNodes(d)) {
        if (!typesOf(n).length && (n["@id"] === undefined || Object.keys(n).length > 1) && !("@list" in n) && !Array.isArray(n)) continue;

        if (typeof n["@id"] === "string" && Object.keys(n).length > 1) ids.set(n["@id"], (ids.get(n["@id"]) ?? 0) + 1);
        if (typeof n["@id"] === "string") { if (!ABSOLUTE.test(n["@id"])) out.push(`JSON-LD @id "${n["@id"]}" is not an absolute URL.`); }
        for (const [k, v] of Object.entries(n)) if (v === "" || (Array.isArray(v) && v.length === 0)) out.push(`JSON-LD ${k} is empty.`);
        if (typeof n.url === "string" && !ABSOLUTE.test(n.url)) out.push(`JSON-LD url "${n.url}" is not absolute https.`);
      }
      for (const [id, n] of ids) if (n > 1 && !/#organization$/.test(id)) out.push(`JSON-LD @id "${id}" is defined ${n} times on the page.`);
      const named = new Set(ldNodes(d).filter((n) => typeof n["@id"] === "string" && Object.keys(n).length === 1).map((n) => String(n["@id"])));
      for (const id of named) if (!ids.has(id)) out.push(`JSON-LD points at "${id}", which no block on the page describes.`);
      out.push(...ldDates(d));
      return out;
    },
  },
  {
    id: "jsonld.entities", severity: "error", summary: "pages carry WebPage-family schema, Organization publisher with logo, WebSite on home pages, BreadcrumbList below",
    run(d, c) {
      if (!APPLIES.indexed.test(d, c)) return [];
      const nodes = ldNodes(d), kinds = new Set(nodes.flatMap(typesOf));
      const out: string[] = [];
      const pageKinds = ["WebPage", "CollectionPage", "ContactPage", "AboutPage", "Blog", "BlogPosting", "Article", "MobileApplication", "ItemList", "FAQPage", "HowTo"];
      if (!pageKinds.some((k) => kinds.has(k))) out.push("no page-level schema (WebPage, CollectionPage, Blog, BlogPosting, ...).");
      if (isHome(d) && !kinds.has("WebSite")) out.push("home page has no WebSite schema.");
      if (!kinds.has("Organization")) out.push("no Organization schema (publisher identity).");
      for (const n of nodes) if (typesOf(n).includes("Organization")) {
        const logo = n.logo as any;
        if (!n.name || !n.url) out.push("Organization lacks name or url.");
        if (!(typeof logo === "string" || logo?.url)) out.push("Organization has no logo ImageObject.");
        if (!Array.isArray(n.sameAs) || !n.sameAs.length) out.push("Organization has no sameAs profiles.");
        break;
      }
      return out;
    },
  },
  {
    id: "jsonld.article", severity: "error", summary: "BlogPosting complete and matching the page: headline, dates, image array, author, publisher, language, words",
    run(d, c) {
      if (!APPLIES.article.test(d, c)) return [];

      const n = ldNodes(d).find((x) => typesOf(x).some((t) => /^(BlogPosting|Article|NewsArticle)$/.test(t)) && x.mainEntityOfPage !== undefined)
        ?? ldNodes(d).find((x) => typesOf(x).includes("BlogPosting") && x.url === SITE + d.url);
      if (!n) return ["article page has no BlogPosting (or Article) JSON-LD node."];
      const out: string[] = [];
      for (const k of ["headline", "description", "image", "datePublished", "dateModified", "author", "publisher", "mainEntityOfPage", "inLanguage", "wordCount", "articleSection", "keywords"]) if (n[k] === undefined || n[k] === "") out.push(`BlogPosting lacks ${k}.`);
      if (typeof n.headline === "string") {
        if ([...n.headline].length > 110) out.push(`headline is ${[...n.headline].length} characters, Google reads 110.`);
        if (d.h1 && n.headline !== d.h1) out.push(`headline "${n.headline}" differs from the visible H1 "${d.h1}".`);
      }
      if (n.datePublished && n.datePublished !== d.metaContent("property", "article:published_time")) out.push(`datePublished ${n.datePublished} differs from article:published_time.`);
      if (n.dateModified && n.dateModified !== d.metaContent("property", "article:modified_time")) out.push(`dateModified ${n.dateModified} differs from article:modified_time.`);
      if (typeof n.dateModified === "string" && typeof n.datePublished === "string" && n.dateModified < n.datePublished) out.push("dateModified is before datePublished.");
      for (const k of ["thumbnailUrl", "timeRequired", "about", "copyrightYear", "copyrightHolder", "isAccessibleForFree"]) if (n[k] === undefined) out.push(`BlogPosting lacks ${k}.`);
      if (!Array.isArray(n.image) || n.image.length < 3) out.push("image needs an array of 3 absolute image URLs (16:9, 4:3 and 1:1).");
      else {
        const ratios = n.image.map((u: any) => { const i = imageInfo(diskPath(c.root, sitePath(String(typeof u === "string" ? u : u?.url ?? "")) ?? "")); return i ? i.w / i.h : 0; });
        for (const [label, r] of [["16:9", 16 / 9], ["4:3", 4 / 3], ["1:1", 1]] as const) if (!ratios.some((x: number) => Math.abs(x - r) < 0.03 * r)) out.push(`image array has no ${label} image.`);
      }
      const a = n.author as any;
      if (a && !(a.name && a.url)) out.push("author needs name and url.");
      const pub = n.publisher as any;
      if (pub && !(pub.name && (pub.logo?.url || pub.logo))) out.push("publisher needs name and logo.");
      if (typeof n.wordCount === "number" && Math.abs(n.wordCount - wordCount(d)) > Math.max(150, wordCount(d) * 0.25)) out.push(`wordCount ${n.wordCount} is far from the ${wordCount(d)} words on the page.`);
      return out;
    },
  },
  {
    id: "jsonld.honest", severity: "error", summary: "ratings, reviews and breadcrumbs in schema exist on the page",
    run(d) {
      const out: string[] = [];
      const text = d.mainText.toLowerCase();
      for (const n of ldNodes(d)) {
        for (const t of typesOf(n)) if (/^(AggregateRating|Review)$/.test(t) && !/\b(rating|ratings|review|reviews|stars?|reseñas|avaliações|bewertungen|avis)\b/.test(text)) out.push(`${t} schema with no visible rating or review text on the page. Remove it or show the ratings.`);
        if (typesOf(n).includes("BreadcrumbList") && Array.isArray(n.itemListElement)) {
          const last = n.itemListElement.at(-1) as any;
          const end = typeof last?.item === "string" ? last.item : last?.item?.["@id"];
          if (end && end !== SITE + d.url) out.push(`breadcrumb ends at ${end}, not this page.`);
        }
      }
      return out;
    },
  },
];
