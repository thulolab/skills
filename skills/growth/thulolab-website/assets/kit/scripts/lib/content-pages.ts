import { unescapeHtml } from "../../site/lib/py-text.ts";
import { refOf } from "./schema-helpers.ts";
import { countWords, indexable, type Doc } from "./content-doc.ts";
import { ALLOWED_HOSTS } from "./content-editorial.ts";
import { DESCRIPTION_MAX, DESCRIPTION_MIN, TITLE_MAX, TITLE_MIN, keywords } from "./content-source.ts";
import { fold } from "./content-text.ts";
import type { Ctx, Pair, Rule } from "./content-types.ts";
import { CONFIG, ORIGIN, OTHER_LANGS } from "../../site/lib/site-config.ts";

export const [ARTICLE_MIN_WORDS, ARTICLE_MAX_WORDS] = CONFIG.editorial.articleWords;
export const [HUB_MIN_WORDS, HUB_MAX_WORDS] = CONFIG.editorial.hubWords;
export const SHORT_OK = new Set(CONFIG.shortPages);
const PARAGRAPH_MAX_WORDS = CONFIG.editorial.paragraphWords;
const SENTENCE_AVG_MAX = CONFIG.editorial.sentenceWords;
const DOMINANT_WORD_SHARE = 0.05;
const MIN_INTERNAL_LINKS = 4;
export const MAX_CLICK_DEPTH = 3;
const HEADLINE_MAX = 110;
const ALT_MAX = 125;
const REQUIRED_PROPERTIES: Record<string, string[]> = {
  Article: ["headline", "image", "author", "publisher", "datePublished", "dateModified", "mainEntityOfPage"],
  BreadcrumbList: ["itemListElement"],
  ListItem: ["position", "name"],
  FAQPage: ["mainEntity"],
  Question: ["name", "acceptedAnswer"],
  Answer: ["text"],
  WebSite: ["name", "url"],
  Organization: ["name", "url", "logo"],
  ItemList: ["itemListElement"],
  WebPage: ["name", "url", "description"],
  ...CONFIG.schema.required,
};
const cp = (s: string) => [...s].length;

function label(doc: Doc, ctx: Ctx): any {
  return ctx.articles[doc.url];
}

export function length(doc: Doc, ctx: Ctx): Pair[] {
  if (SHORT_OK.has(doc.url) || !indexable(doc)) return [];
  const n = countWords(doc.mainChunks);
  const article = label(doc, ctx) !== undefined;
  const low = article ? ARTICLE_MIN_WORDS : HUB_MIN_WORDS, high = article ? ARTICLE_MAX_WORDS : HUB_MAX_WORDS;
  const kind = article ? "a guide or " + CONFIG.editorial.referenceName : "a hub or home page";
  if (n < low) return [[doc.url, doc.url + ": thin content. " + kind + " shows " + n + " words in main, the floor is " + low + ". Add real content for the reader."]];
  if (n > high) return [[doc.url, doc.url + ": " + kind + " shows " + n + " words in main, the ceiling is " + high + ". Split it into pages that each answer one question."]];
  return [];
}

export function head(doc: Doc, ctx: Ctx): Pair[] {
  if (label(doc, ctx) !== undefined || !indexable(doc) || SHORT_OK.has(doc.url)) return [];
  const out: Pair[] = [];
  const title = unescapeHtml(doc.title).trim();
  const description = unescapeHtml(doc.meta.description ?? "").trim();
  if (!(TITLE_MIN <= cp(title) && cp(title) <= TITLE_MAX)) out.push([doc.url, doc.url + ": title is " + cp(title) + " characters, write " + TITLE_MIN + " to " + TITLE_MAX + "."]);
  if (!(DESCRIPTION_MIN <= cp(description) && cp(description) <= DESCRIPTION_MAX)) out.push([doc.url, doc.url + ": meta description is " + cp(description) + " characters, write " + DESCRIPTION_MIN + " to " + DESCRIPTION_MAX + "."]);
  if (description && fold(description) === fold(title)) out.push([doc.url, doc.url + ": meta description repeats the title."]);
  return out;
}

export function structure(doc: Doc, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  const h1 = doc.headings.filter((h) => h.level === 1);
  if (h1.length !== 1) out.push([doc.url, doc.url + ": has " + h1.length + " h1 elements, needs exactly one."]);
  else if (!h1[0].main) out.push([doc.url, doc.url + ": the h1 sits outside main."]);
  if (label(doc, ctx) === undefined) return out;
  const h2 = doc.headings.filter((h) => h.level === 2 && h.main && !h.aside);
  if (h2.length < 2) out.push([doc.url, doc.url + ": " + h2.length + " h2 sections, a page needs at least 2."]);
  let previous = 1;
  for (const h of doc.headings.filter((h) => h.main && !h.aside)) {
    if (h.level > previous + 1) out.push([doc.url, doc.url + ': heading "' + h.text.slice(0, 40) + '" jumps from h' + previous + " to h" + h.level + "."]);
    previous = h.level;
  }
  const counts = new Map<string, number>();
  for (const h of h2) counts.set(fold(h.text), (counts.get(fold(h.text)) ?? 0) + 1);
  for (const [text, n] of counts) if (n > 1) out.push([doc.url, doc.url + ': the h2 "' + text.slice(0, 40) + '" appears ' + n + " times."]);
  return out;
}

export function markdownLeak(doc: Doc, ctx: Ctx): Pair[] {
  const text = doc.mainChunks;
  const m = /\{\{|\]\(/.exec(text);
  if (!m) return [];
  const near = text.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, " ");
  return [[doc.url, doc.url + ': the page text shows "' + near + '": markup that did not render.']];
}

export function images(doc: Doc, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  for (const img of doc.images) {
    const alt = img.alt;
    if (alt === undefined || alt === null) out.push([doc.url, doc.url + ": image " + (img.src ?? "") + " has no alt attribute."]);
    else if (cp(alt) > ALT_MAX) out.push([doc.url, doc.url + ": alt text of " + (img.src ?? "") + " is " + cp(alt) + " characters, the limit is " + ALT_MAX + "."]);
    else if (/^(image|picture|photo|imagen|foto)\s+(of|de)\b/i.test(alt)) out.push([doc.url, doc.url + ': alt text "' + alt.slice(0, 40) + '" starts with a filler word. Describe the picture directly.']);
  }
  return out;
}

export function externalLinks(doc: Doc, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  for (const link of doc.links) {
    const href = link.href;
    if (!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href) || href.startsWith("mailto:") || href.startsWith("tel:")) continue;
    if (href.startsWith("http://") || /^https?:\/\/(localhost|127\.)/.test(href)) out.push([doc.url, doc.url + ": link " + href + " is plain http or a local host."]);
    else if (/[?&](utm_|fbclid|gclid)/.test(href) && !CONFIG.hiddenLinks.includes(unescapeHtml(href))) out.push([doc.url, doc.url + ": link " + href + " has a tracking parameter."]);
    else if (link.hidden && !ALLOWED_HOSTS.test(href) && !CONFIG.hiddenLinks.includes(unescapeHtml(href))) out.push([doc.url, doc.url + ": hidden link to " + href + " inside an aria-hidden element. Links to other sites must be visible."]);
  }
  return out;
}

export function internalLinks(doc: Doc, ctx: Ctx): Pair[] {
  if (label(doc, ctx) === undefined) return [];
  const count = new Set(doc.links.filter((l) => l.main && l.href.startsWith("/") && l.href !== doc.url).map((l) => l.href.split("#")[0])).size;
  if (count < MIN_INTERNAL_LINKS) return [[doc.url, doc.url + ": " + count + " internal links in main, an article links at least " + MIN_INTERNAL_LINKS + " related pages."]];
  return [];
}

export function keywordUse(doc: Doc, ctx: Ctx): Pair[] {
  if (label(doc, ctx) === undefined) return [];
  const out: Pair[] = [];
  const h1 = doc.headings.find((h) => h.level === 1)?.text ?? "";
  const lang = OTHER_LANGS.find((l) => doc.lang.startsWith(l)) ?? "en";
  const first = new Set(keywords(doc.mainChunks.split(/\s+/).slice(0, 200).join(" "), lang));
  const wanted = keywords(h1, lang);
  if (wanted.length && !wanted.some((w) => first.has(w))) out.push([doc.url, doc.url + ": none of the h1's keywords (" + wanted.slice(0, 4).join(", ") + ") appear in the first 200 words."]);
  const longWords = [...doc.mainChunks.matchAll(/\p{L}{6,}/gu)].map((m) => fold(m[0]));
  const total = Math.max(countWords(doc.mainChunks), 1);
  if (longWords.length >= 150) {
    const counts = new Map<string, number>();
    for (const w of longWords) counts.set(w, (counts.get(w) ?? 0) + 1);
    const [top, n] = [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    if (n / total > DOMINANT_WORD_SHARE) out.push([doc.url, doc.url + ': "' + top + '" is ' + ((100 * n) / total).toFixed(1) + "% of the words (" + n + "), the ceiling is " + Math.round(100 * DOMINANT_WORD_SHARE) + "%. Vary the wording."]);
  }
  return out;
}

export function readability(doc: Doc, ctx: Ctx): Pair[] {
  if (label(doc, ctx) === undefined) return [];
  const out: Pair[] = [];
  for (const text of doc.paragraphs) {
    if (countWords(text) > PARAGRAPH_MAX_WORDS) out.push([doc.url, doc.url + ": a paragraph is " + countWords(text) + ' words ("' + text.slice(0, 40) + '..."). Split it.']);
  }
  const joined = doc.paragraphs.join(" ");
  const sentences = joined.split(/(?<=[.!?])\s+/).filter((s) => countWords(s) > 2);
  if (sentences.length && countWords(joined) / sentences.length > SENTENCE_AVG_MAX) {
    out.push([doc.url, doc.url + ": sentences average " + (countWords(joined) / sentences.length).toFixed(1) + " words, the ceiling is " + SENTENCE_AVG_MAX + "."]);
  }
  return out;
}

export function languageTag(doc: Doc, ctx: Ctx): Pair[] {
  const expected = OTHER_LANGS.find((l) => doc.url.startsWith("/" + l + "/")) ?? "en";
  if (doc.lang && !doc.lang.toLowerCase().startsWith(expected)) return [[doc.url, doc.url + ": html lang is " + doc.lang + ", the page is " + expected + "."]];
  if (!doc.lang) return [[doc.url, doc.url + ": html has no lang attribute."]];
  return [];
}

function* blocks(doc: Doc): Generator<any> {
  for (const raw of doc.jsonLd) {
    try { yield JSON.parse(raw); } catch { yield null; }
  }
}

function* nodes(value: any): Generator<any> {
  if (Array.isArray(value)) { for (const v of value) yield* nodes(v); }
  else if (value && typeof value === "object") {
    yield value;
    for (const v of Object.values(value)) yield* nodes(v);
  }
}

function kinds(node: any): any[] {
  const kind = node["@type"];
  return Array.isArray(kind) ? kind : [kind];
}

function isEmpty(v: any): boolean {
  return v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0) || (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);
}

export function jsonldSyntax(doc: Doc, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  for (const block of blocks(doc)) {
    if (block === null) { out.push([doc.url, doc.url + ": a JSON-LD block does not parse."]); continue; }
    for (const top of Array.isArray(block) ? block : [block]) {
      if (top && typeof top === "object" && !Array.isArray(top) && !String(top["@context"] ?? "").includes("schema.org")) out.push([doc.url, doc.url + ": a JSON-LD block has no schema.org @context."]);
    }
    for (const node of nodes(block)) {
      for (const kind of kinds(node)) {
        for (const key of REQUIRED_PROPERTIES[kind] ?? []) {
          if (isEmpty(node[key])) out.push([doc.url, doc.url + ": " + kind + " JSON-LD lacks " + key + "."]);
        }
      }
      if (kinds(node).includes("Article")) {
        const published = String(node.datePublished ?? ""), modified = String(node.dateModified ?? "");
        if (!(/^\d{4}-\d{2}-\d{2}/.test(published) && /^\d{4}-\d{2}-\d{2}/.test(modified))) out.push([doc.url, doc.url + ": Article dates are not ISO."]);
        else if (modified.slice(0, 10) < published.slice(0, 10)) out.push([doc.url, doc.url + ": Article dateModified is before datePublished."]);
        if (cp(String(node.headline ?? "")) > HEADLINE_MAX) out.push([doc.url, doc.url + ": Article headline is over " + HEADLINE_MAX + " characters."]);
      }
    }
  }
  return out;
}

function normal(text: string): string {
  return unescapeHtml(text).replace(/\s+/g, " ").trim();
}

export function jsonldFaq(doc: Doc, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  const seen = normal(doc.mainChunks);
  for (const block of blocks(doc)) {
    for (const node of nodes(block)) {
      if (!kinds(node).includes("FAQPage")) continue;
      for (const question of node.mainEntity ?? []) {
        const name = normal(String(question.name ?? ""));
        const answer = normal(String(question.acceptedAnswer?.text ?? ""));
        if (!seen.includes(name)) out.push([doc.url, doc.url + ": FAQPage question is not visible on the page: " + name.slice(0, 60)]);
        else if (!seen.includes(answer)) out.push([doc.url, doc.url + ": FAQPage answer is not visible on the page: " + name.slice(0, 60)]);
      }
    }
  }
  return out;
}

export function jsonldHonest(doc: Doc, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  for (const block of blocks(doc)) {
    for (const node of nodes(block)) {
      if (!kinds(node).includes("BreadcrumbList")) continue;
      for (const item of node.itemListElement ?? []) {
        let path = "";
        try { path = new URL(refOf(item.item), ORIGIN).pathname; } catch {}
        if (path && !Object.hasOwn(ctx.docs, path)) out.push([doc.url, doc.url + ": breadcrumb item " + path + " is not a built page."]);
      }
    }
  }
  return out;
}

export const PAGE_RULES: Rule[] = [
  { id: "content.length", summary: "main holds " + ARTICLE_MIN_WORDS + "-" + ARTICLE_MAX_WORDS + " words on a guide, " + HUB_MIN_WORDS + "-" + HUB_MAX_WORDS + " on a hub", check: length },
  { id: "meta.head", summary: "hub and home titles are 10-60 characters and descriptions 120-155", check: head },
  { id: "content.structure", summary: "one h1 inside main; guides have 2+ h2, no skipped levels, no repeated h2", check: structure },
  { id: "content.markdown-leak", summary: "no markdown link or shortcode shows as text on a built page", check: markdownLeak },
  { id: "a11y.images", summary: "every image has alt text under 125 characters that describes it", check: images },
  { id: "links.external", summary: "external links are https, carry no tracking and are never hidden", check: externalLinks },
  { id: "links.articles", summary: "a guide links at least " + MIN_INTERNAL_LINKS + " other pages from main", check: internalLinks },
  { id: "content.keywords", summary: "the h1's keyword is in the first 200 words; no long word is over 5% of the page", check: keywordUse },
  { id: "content.readability", summary: "paragraphs under " + PARAGRAPH_MAX_WORDS + " words and sentences averaging under " + SENTENCE_AVG_MAX, check: readability },
  { id: "i18n.pages", summary: "html lang matches the page's language folder", check: languageTag },
  { id: "jsonld.syntax", summary: "JSON-LD parses, uses schema.org, has the required properties and ISO dates", check: jsonldSyntax },
  { id: "jsonld.faq", summary: "every FAQPage question and answer is visible on the page", check: jsonldFaq },
  { id: "jsonld.honest", summary: "breadcrumb items are pages that are built", check: jsonldHonest },
];
