import {
  FAQ_HEADINGS, LANGUAGES, TEXT_FIELDS, WORD_RE, bodyLines, faqEntries, fold, headings, knownPaths, links, parseIso, todayIso, words,
} from "./content-text.ts";
import type { Ctx, Pair, Rule } from "./content-types.ts";
import { CONFIG, OTHER_LANGS } from "../../site/lib/site-config.ts";

export const REQUIRED = CONFIG.frontMatter.required;
export const TITLE_MIN = 10, TITLE_MAX = 60;
export const DESCRIPTION_MIN = 120, DESCRIPTION_MAX = 155;
const LEDE_MIN_WORDS = 30;
const PATH_MAX = 70;
const PARAGRAPH_MAX_WORDS = CONFIG.editorial.paragraphWords;
const FAQ_ANSWER_MIN = 80;
const FAQ_MIN_QUESTIONS = 3;
const GENERIC_LINK = /^(click here|here|read more|more|learn more|link|this link|this page|aqui|aquí|haz clic aquí|leer más|clique aqui|hier|mehr|ici|qui|tutaj|här)$/i;
const INVISIBLE = /[\u200B\u200C\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069\u00AD]/;
const PLACEHOLDER = /\b(?:TODO|FIXME|TBD|PLACEHOLDER)\b|\blorem ipsum\b|\[CHECK:/i;
const STOP: Record<string, Set<string>> = {
  en: new Set(["what", "with", "your", "from", "that", "this", "when", "where", "does", "have", "about", "before", "after", "they", "them", "make", "like", "into", "over"]),
  es: new Set(["para", "como", "sobre", "cual", "cuando", "donde", "esta", "este", "tiene", "tus", "que", "con", "una", "los", "las", "del"]),
};
const cp = (s: string) => [...s].length;

function where(src: any, number: number, message: string): Pair {
  return [src.path, src.path + ":" + number + ": " + message];
}

export function keywords(text: string, lang: string): string[] {
  return [...text.matchAll(WORD_RE)].map((m) => fold(m[0])).filter((w) => w.length >= 4 && !STOP[lang]?.has(w) && !CONFIG.stopWords.includes(w));
}

export function frontMatter(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  const meta = src.meta as Record<string, string>;
  for (const key of REQUIRED) if (!meta[key]) out.push([src.path, src.path + ": front matter lacks " + key + "."]);
  for (const key of [...TEXT_FIELDS, "path", "alternates", "related"]) {
    if (/^["'\u201c]/.test(meta[key] ?? "")) out.push([src.path, src.path + ": " + key + " starts with a quotation mark. The loader reads front matter as plain text, so it would print on the page. Remove it."]);
  }
  const title = meta.title ?? "", description = meta.description ?? "", lede = meta.lede ?? "", path = meta.path ?? "";
  if (title && !(TITLE_MIN <= cp(title) && cp(title) <= CONFIG.frontMatter.titleMax)) out.push([src.path, src.path + ": title is " + cp(title) + " characters (" + title.slice(0, 40) + "...), write " + TITLE_MIN + " to " + CONFIG.frontMatter.titleMax + " so search results do not cut it."]);
  if (description && !(DESCRIPTION_MIN <= cp(description) && cp(description) <= DESCRIPTION_MAX)) out.push([src.path, src.path + ": description is " + cp(description) + " characters, write " + DESCRIPTION_MIN + " to " + DESCRIPTION_MAX + "."]);
  if (description && fold(description).trim() === fold(title).trim()) out.push([src.path, src.path + ": description repeats the title. Write one that says what the page answers."]);
  if (title && description && !keywords(title, src.lang).some((k) => keywords(description, src.lang).includes(k))) out.push([src.path, src.path + ": description shares no keyword of 4 or more letters with the title."]);
  if (title && meta.h1 && !keywords(title, src.lang).some((k) => keywords(meta.h1, src.lang).includes(k))) out.push([src.path, src.path + ": title and h1 share no keyword."]);
  if (lede && words(lede).length < LEDE_MIN_WORDS) out.push([src.path, src.path + ": lede has " + words(lede).length + " words. It is the introduction, so answer the question in " + LEDE_MIN_WORDS + " or more."]);
  if (path) {
    if (!/^\/[a-z0-9]+(?:[a-z0-9/-]*[a-z0-9])?\/$/.test(path)) out.push([src.path, src.path + ": path " + path + " must be lowercase ASCII words joined by hyphens, starting and ending with a slash."]);
    if (cp(path) > PATH_MAX) out.push([src.path, src.path + ": path is " + cp(path) + " characters, the ceiling is " + PATH_MAX + "."]);
  }
  const dates: Record<string, string> = {};
  for (const key of ["published", "updated"]) {
    const value = meta[key] ?? "";
    if (value === "queue") out.push([src.path, src.path + ": " + key + " is queue. Run node scripts/schedule.ts in website/ to give it a date, then commit the dates."]);
    else if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) out.push([src.path, src.path + ": " + key + " " + value + " is not YYYY-MM-DD."]);
    else if (value) {
      if (!parseIso(value)) out.push([src.path, src.path + ": " + key + " " + value + " is not a real date."]);
      else dates[key] = value;
    }
  }
  if (dates.published && dates.updated) {
    if (dates.updated < dates.published) out.push([src.path, src.path + ": updated " + dates.updated + " is before published " + dates.published + "."]);
    const today = ctx.today ?? todayIso();
    const tomorrow = new Date(0);
    const p = parseIso(today)!;
    tomorrow.setUTCFullYear(p.y, p.m - 1, p.d + 1);
    if (dates.updated > tomorrow.toISOString().slice(0, 10) && dates.updated > dates.published) out.push([src.path, src.path + ": updated " + dates.updated + " is in the future."]);
    const text = meta.updated_text ?? "";
    const nums = text.match(/\d+/g) ?? [];
    if (text && (!nums.includes(String(Number(dates.updated.slice(8, 10)))) || !text.includes(dates.updated.slice(0, 4)))) {
      out.push([src.path, src.path + ': updated_text "' + text + '" does not show the updated date ' + dates.updated + "."]);
    }
  }
  return out;
}

export function unique(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  for (const key of ["path", "title", "h1", "description"]) {
    const value = src.meta[key];
    if (!value) continue;
    const same = ctx.sources.find((o: any) => o !== src && (key === "path" || o.lang === src.lang) && o.meta[key] === value);
    if (same) out.push([src.path, src.path + ": " + key + " is the same as " + same.path + ". Each page needs its own."]);
  }
  return out;
}

export function language(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  const path = src.meta.path ?? "";
  if (!LANGUAGES.includes(src.lang)) out.push([src.path, src.path + ": lang " + src.lang + " is not one of " + LANGUAGES.join(", ") + "."]);
  const prefix = "/" + src.lang + "/";
  const foreign = OTHER_LANGS.includes(src.lang);
  if (path && (foreign ? !path.startsWith(prefix) : OTHER_LANGS.some((l) => path.startsWith("/" + l + "/")))) {
    out.push([src.path, src.path + ": lang is " + src.lang + " but the path " + path + " " + (foreign ? "lacks the " + prefix + " prefix." : "has a language prefix.")]);
  }
  const paths = knownPaths(ctx.sources);
  for (const pair of (src.meta.alternates ?? "").split(/\s+/).filter(Boolean)) {
    const at = pair.indexOf("=");
    const code = at >= 0 ? pair.slice(0, at) : pair;
    const target = at >= 0 ? pair.slice(at + 1) : "";
    if (!paths.has(target)) out.push([src.path, src.path + ": alternates " + pair + " points at no page."]);
    else if (code === src.lang && target !== path) out.push([src.path, src.path + ": alternates lists " + target + " for its own language " + code + ", but its path is " + path + "."]);
  }
  for (const key of ["related", "parent"]) {
    for (const target of (src.meta[key] ?? "").split(/\s+/).filter(Boolean)) {
      if (!paths.has(target)) out.push([src.path, src.path + ": " + key + " " + target + " points at no page."]);
      else if (target === path) out.push([src.path, src.path + ": " + key + " lists the page itself."]);
    }
  }
  return out;
}

export function headingOrder(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  let previous = 1;
  const seen = new Set<string>();
  for (const [number, level, text] of headings(src)) {
    if (level === 1) out.push(where(src, number, "H1 in the body. The page h1 comes from front matter; start at ##."));
    if (!text) out.push(where(src, number, "empty heading."));
    if (level > previous + 1) out.push(where(src, number, "heading jumps from h" + previous + " to h" + level + "."));
    const key = level + "|" + fold(text);
    if (text && seen.has(key)) out.push(where(src, number, 'heading "' + text + '" is repeated at the same level.'));
    seen.add(key);
    previous = level;
  }
  return out;
}

export function linkHygiene(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  const paths = knownPaths(ctx.sources);
  for (const [number, text, href] of links(src)) {
    if (!text.trim()) out.push(where(src, number, "link to " + href + " has no text."));
    else if (GENERIC_LINK.test(text.trim())) out.push(where(src, number, 'link text "' + text + '" says nothing about the target. Describe it.'));
    if (!href || href === "#") out.push(where(src, number, "link with an empty target."));
    if (href.startsWith("http://")) out.push(where(src, number, "link " + href + " is plain http."));
    if (/[?&](utm_|fbclid|gclid)/.test(href)) out.push(where(src, number, "link " + href + " has a tracking parameter."));
    if (/^https?:\/\/(localhost|127\.)/.test(href)) out.push(where(src, number, "link " + href + " points at a local host."));
    if (href.startsWith("/") && !href.startsWith("//") && !paths.has(href.split("#")[0]) && !ctx.served(href)) {
      out.push(where(src, number, "internal link " + href + " points at no page."));
    }
  }
  return out;
}

export function readiness(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  if (src.text.startsWith("\uFEFF")) out.push([src.path, src.path + ": starts with a byte order mark."]);
  for (const [number, line] of bodyLines(src)) {
    if (INVISIBLE.test(line)) out.push(where(src, number, "contains an invisible character (zero-width, soft hyphen or bidi control)."));
    for (const m of line.matchAll(/\b(?:TODO|FIXME|TBD|PLACEHOLDER)\b|\[CHECK:/g)) out.push(where(src, number, 'placeholder text "' + m[0] + '".'));
    for (const m of line.matchAll(/\blorem ipsum\b/gi)) out.push(where(src, number, 'placeholder text "' + m[0] + '".'));
    if (/<(script|style|iframe)\b/i.test(line)) out.push(where(src, number, "raw script, style or iframe in markdown."));
    if (line !== line.trimEnd() && !line.endsWith("  ")) out.push(where(src, number, "trailing whitespace."));
  }
  let paragraph: string[] = [];
  let start = 0;
  const flush = () => {
    if (paragraph.length) {
      const count = words(paragraph.join(" ")).length;
      if (count > PARAGRAPH_MAX_WORDS && !/^\s*[|>]/.test(paragraph[0])) out.push(where(src, start, "a paragraph is " + count + " words, the limit is " + PARAGRAPH_MAX_WORDS + ". Split it."));
      paragraph = [];
    }
  };
  for (const [number, line] of bodyLines(src)) {
    if (!line.trim() || /^(#|[-*]\s|\d+\.\s|\{\{|<)/.test(line)) { flush(); continue; }
    if (!paragraph.length) start = number;
    paragraph.push(line);
  }
  flush();
  return out;
}

export function articleBody(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  const sections = headings(src).filter((h) => h[1] === 2);
  if (sections.length < 2) out.push([src.path, src.path + ": " + sections.length + " sections (##), a page needs at least 2."]);
  const title = src.meta.h1 ?? "";
  const first = new Set(keywords((src.meta.lede ?? "") + " " + words(src.body).slice(0, 150).join(" "), src.lang));
  const wanted = keywords(title, src.lang);
  if (wanted.length && !wanted.some((w) => first.has(w))) out.push([src.path, src.path + ": none of the h1's keywords (" + wanted.slice(0, 4).join(", ") + ") appear in the lede or the first 150 words."]);
  return out;
}

export function faq(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  const answered: any[] = [];
  for (const entry of faqEntries(src)) {
    const lines = entry.answer.filter(([, text]: [number, string]) => text.trim() && !text.startsWith("{{")).map(([, text]: [number, string]) => text);
    const plain = lines.join(" ");
    if (!entry.question.trimEnd().endsWith("?")) out.push([src.path, src.path + ":" + entry.line + ': question "' + entry.question.slice(0, 50) + '" does not end with a question mark.']);
    if (cp(plain) < FAQ_ANSWER_MIN) {
      out.push([src.path, src.path + ":" + entry.line + ': the answer to "' + entry.question.slice(0, 50) + '" is ' + cp(plain) + " characters, write at least " + FAQ_ANSWER_MIN + "."]);
      continue;
    }
    answered.push(entry);
    for (const [number, text] of entry.answer as [number, string][]) {
      if (/^\s*([-*+]\s|\d+\.\s|\||>|<)/.test(text)) out.push(where(src, number, "an FAQ answer holds a list, table, quote or HTML. Answers are plain paragraphs, because the FAQPage markup repeats them as text."));
    }
  }
  if (answered.length < FAQ_MIN_QUESTIONS) out.push([src.path, src.path + ": " + answered.length + " answered questions under a ## Questions heading, a page needs at least " + FAQ_MIN_QUESTIONS + "."]);
  return out;
}

export const SOURCE_RULES: Rule[] = [
  { id: "md.frontmatter", summary: "front matter is complete: lede of 30+ words, title 10 to 60 and description 120 to 155 characters, ISO dates, clean path", check: frontMatter },
  { id: "md.unique", summary: "path, title, h1 and description are unique within a language", check: unique },
  { id: "md.language", summary: "lang matches the path's language prefix; alternates, related and parent point at pages that exist", check: language },
  { id: "md.headings", summary: "no H1 in the body, no skipped levels, no empty or repeated headings", check: headingOrder },
  { id: "md.links", summary: "descriptive link text, https, no tracking parameters, internal targets that exist", check: linkHygiene },
  { id: "md.readiness", summary: "no placeholders, invisible characters, raw script tags or paragraphs over " + PARAGRAPH_MAX_WORDS + " words", check: readiness },
  { id: "md.article-body", summary: "2+ sections, and the h1's keywords appear in the lede or the first 150 words", check: articleBody },
  { id: "md.faq", summary: "a ## Questions section of 3+ answered questions, each answer a plain paragraph", check: faq },
];
