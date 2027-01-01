import {
  TEXT_FIELDS, bodyLines, headings, links, ownWords, prose, words, parseIso,
} from "./content-text.ts";
import { pyRound } from "../../site/lib/py-text.ts";
import type { Ctx, Pair, Rule } from "./content-types.ts";
import { ALLOWED_HOSTS, CONFIG, HOST } from "../../site/lib/site-config.ts";
import { groupOf, listArticles } from "../../site/lib/release.ts";
import { relative } from "node:path";
import { fullDays, fullWeeks, type Crowd, type Paced } from "./release-pace.ts";
import { COUNTS, dayIn, recordedDays } from "./seo/article-days.ts";

const E = CONFIG.editorial;
const QUOTE = new RegExp("^\\{\\{(?:" + E.quoteShortcode + ") (.+?\\d+:[\\d-]+)");
const REFERENCE = Object.entries(E.referenceMatch).map(([field, pattern]): [string, RegExp] => [field, new RegExp(pattern)]);
export const GUIDE_MIN_WORDS = CONFIG.editorial.guideWords;
export const VERSE_PAGE_MIN_WORDS = CONFIG.editorial.referenceWords;
export const MAX_PER_DAY = E.perDay;
export const MAX_PER_WEEK = E.perWeek;
export const MAX_SHARED_HEADING = E.sharedHeading;
export const ALLOWED_SHARED_HEADINGS = new Set(E.allowedHeadings);
export const MAX_SHARED_OPENINGS = E.sharedOpenings;
const LONG_PARAGRAPH = 120;
const OPENING = 80;
const SHINGLE = 7;
export const MAX_OVERLAP = E.duplicateText;
const MAX_AGE_DAYS = E.maxAgeDays;
export { ALLOWED_HOSTS };
const DASH = /[\u2013\u2014]/;
const AI_FILLER: [string, string][] = [
  ["delve", "\\bdelv(?:e|es|ed|ing)\\b"],
  ["in today's world", "\\bin today['’]s (?:world|digital age|fast-paced)\\b"],
  ["whether you're", "\\bwhether you['’]re\\b"],
  ["tapestry", "\\btapestr(?:y|ies)\\b"],
  ["unlock the", "\\bunlock(?:s|ed|ing)? the\\b"],
  ["seamless", "\\bseamless(?:ly)?\\b"],
  ["game-changer", "\\bgame[- ]?chang(?:er|ers|ing)\\b"],
  ["it's not just ..., it's ...", "\\bit['’]s not just\\b[^.!?\\n]{0,160}?[,;]\\s*it['’]s\\b"],
  ["it's not X, it's Y", "\\b(?:it|this|that)(?:['’]s| is) not (?:about )?[^.!?\\n,;]{1,80}[,;]\\s*(?:it|this|that)(?:['’]s| is)\\b"],
  ["no X, no Y, no Z", "\\bno \\w+, no \\w+,? (?:and )?no \\w+"],
  ["it is important to note", "\\bit(?:['’]s| is) (?:important|worth) (?:to note|noting)\\b"],
  ["in conclusion", "\\bin conclusion\\b"],
  ["at the end of the day", "\\bat the end of the day\\b"],
  ["embark on", "\\bembark(?:s|ed|ing)? (?:on|upon)\\b"],
  ["more than just", "\\bmore than just\\b"],
  ["navigate the", "\\bnavigat(?:e|es|ed|ing) the\\b"],
  ["in the realm of", "\\bin the realm of\\b"],
  ["a testament to", "\\ba testament to\\b"],
  ["ever-evolving", "\\bever[- ]evolving\\b"],
  ["let's dive in", "\\b(?:let['’]s )?dive (?:in|into|deep)\\b"],
];
const FILLER: [string, RegExp][] = AI_FILLER.map(([name, pattern]) => [name, new RegExp(pattern, "i")]);
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isReference(src: any): boolean {
  return REFERENCE.some(([field, pattern]) => pattern.test(src.meta[field] ?? (field === "slug" ? src.slug : "")));
}

type DayOf = (src: any, ctx: Ctx) => string;
const typedDay: DayOf = (src) => src.meta.published ?? "";
const realDayOf: DayOf = (src, ctx) => {
  const days: Map<string, string | null> = ctx.cache("live days", () => {
    const recorded = recordedDays(ctx.root);
    return new Map(recorded ? listArticles(ctx.root).map((a) => [relative(ctx.root, a.file), dayIn(recorded, a)]) : []);
  });
  return days.get(src.path) ?? typedDay(src, ctx);
};

export function fromDate(rule: Rule, from: string | undefined): Rule {
  if (!from) return rule;
  const dayOf = PACE.has(rule.id) ? realDayOf : typedDay;
  const current = (src: any, ctx: Ctx) => ISO_RE.test(dayOf(src, ctx)) && dayOf(src, ctx) >= from;
  return { ...rule, summary: rule.summary + ", from " + from, check: (src, ctx) => (current(src, ctx) ? rule.check(src, ctx.from((dayOf === realDayOf ? "the live day " : "") + from, (one) => current(one, ctx))) : []) };
}

export function floorFor(src: any): number {
  return isReference(src) ? VERSE_PAGE_MIN_WORDS : GUIDE_MIN_WORDS;
}

export function depth(src: any, ctx: Ctx): Pair[] {
  const count = ownWords(src), floor = floorFor(src);
  if (count >= floor) return [];
  const kind = isReference(src) ? CONFIG.editorial.referenceName : "a guide";
  return [[src.path, src.path + ": " + count + " words of its own prose, the floor is " + floor + " for " + kind + ". Add what a reader cannot get from the quote or the headline alone: setting, who it helps and why, concrete steps, what it does not mean, and where the advice runs out. Never invent a person or a story, and never pad."]];
}

export function openings(src: any): string[] {
  const found: string[] = [];
  for (const [, line] of bodyLines(src)) {
    if (line.length >= LONG_PARAGRAPH && !line.startsWith("{{") && !line.startsWith("|") && !line.startsWith("- ") && !line.startsWith("* ") && !line.startsWith("#")) {
      found.push(src.lang + line.slice(0, OPENING).toLowerCase());
    }
  }
  return found;
}

export function sharedHeadings(sources: any[]): Map<string, number> {
  const count = new Map<string, number>();
  for (const src of sources) {
    const keys = new Set<string>();
    for (const [, level, text] of headings(src)) if (level >= 2) keys.add(src.lang + "\0" + text.trim().toLowerCase());
    for (const key of keys) count.set(key, (count.get(key) ?? 0) + 1);
  }
  return count;
}

export function boilerplate(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  const counts: Map<string, number> = ctx.cache("headings", () => sharedHeadings(ctx.sources));
  for (const [, level, text] of headings(src)) {
    const normalized = text.trim().toLowerCase();
    const key = src.lang + "\0" + normalized;
    if (level >= 2 && !ALLOWED_SHARED_HEADINGS.has(normalized) && (counts.get(key) ?? 0) > MAX_SHARED_HEADING) {
      out.push([src.path, src.path + ': the heading "' + text + '" is on ' + counts.get(key) + " pages, the limit is " + MAX_SHARED_HEADING + ". Write a heading for this page's own content."]);
    }
  }
  const seen: Map<string, number> = ctx.cache("openings", () => {
    const c = new Map<string, number>();
    for (const s of ctx.sources) for (const k of new Set(openings(s))) c.set(k, (c.get(k) ?? 0) + 1);
    return c;
  });
  const mine = openings(src);
  const shared = mine.filter((k) => (seen.get(k) ?? 0) > 1).length;
  if (mine.length && shared / mine.length > MAX_SHARED_OPENINGS) {
    out.push([src.path, src.path + ": " + pyRound((100 * shared) / mine.length) + "% of its long paragraphs open the same way as paragraphs of other pages, the limit is " + pyRound(100 * MAX_SHARED_OPENINGS) + "%. Rewrite them about this page's own subject."]);
  }
  return out;
}

export function ownText(src: any): string {
  const kept = src.body.split(/(?<=[.!?])[ \t]+|\n+/).filter((s: string) => !s.includes("]("));
  return prose(kept.join("\n"));
}

export function shingles(src: any): Set<string> {
  const ws = words(ownText(src)).map((w) => w.toLowerCase());
  const out = new Set<string>();
  for (let i = 0; i < ws.length - SHINGLE + 1; i++) out.add(ws.slice(i, i + SHINGLE).join(" "));
  return out;
}

export function shingleIndex(ctx: Ctx): { sets: Map<string, Set<string>>; index: Map<string, Set<string>> } {
  const index = new Map<string, Set<string>>();
  const sets = new Map<string, Set<string>>();
  for (const src of ctx.sources) {
    const set = shingles(src);
    sets.set(src.path, set);
    for (const shingle of set) {
      const key = src.lang + "\0" + shingle;
      if (!index.has(key)) index.set(key, new Set());
      index.get(key)!.add(src.path);
    }
  }
  return { sets, index };
}

export function duplicateText(src: any, ctx: Ctx): Pair[] {
  const { sets, index } = ctx.cache("shingles", () => shingleIndex(ctx));
  const mine: Set<string> = sets.get(src.path);
  if (!mine || !mine.size) return [];
  const overlap = new Map<string, number>();
  for (const shingle of mine) {
    for (const other of index.get(src.lang + "\0" + shingle) ?? []) {
      if (other !== src.path) overlap.set(other, (overlap.get(other) ?? 0) + 1);
    }
  }
  return [...overlap.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .filter(([, n]) => n / mine.size > MAX_OVERLAP)
    .map(([other, n]) => [src.path, src.path + " and " + other + ": " + pyRound((100 * n) / mine.size) + "% of this page's " + SHINGLE + "-word runs also sit in the second, the limit is " + pyRound(100 * MAX_OVERLAP) + "%. Rewrite one of them about its own subject instead of reusing the text."]);
}

export function verseRefs(src: any): Set<string> {
  const out = new Set<string>();
  for (const [, line] of bodyLines(src)) {
    const m = QUOTE.exec(line);
    if (m) out.add(m[1].toUpperCase());
  }
  return out;
}

export function overlap(src: any, ctx: Ctx): Pair[] {
  const mine = verseRefs(src);
  const out: Pair[] = [];
  for (const other of ctx.sources) {
    if (other === src || other.lang !== src.lang || other.path < src.path) continue;
    const theirs = verseRefs(other);
    const shared = [...mine].filter((v) => theirs.has(v)).length;
    const smaller = Math.min(mine.size, theirs.size);
    const pair = [src.slug, other.slug].sort().join("|");
    const [passages, share] = isReference(src) && isReference(other) ? E.overlapReference : E.overlapGuide;
    if (shared >= passages && smaller && shared / smaller >= share && !ctx.reviewedPairs.has(pair)) {
      out.push([src.path, src.path + ": quotes " + shared + " of the same quotes as " + other.path + " (" + pyRound((100 * shared) / smaller) + "% of the shorter page). Two pages answering one search compete with each other. Merge them, give each its own quotes, or record the pair in seo/overlap-reviewed.json."]);
    }
  }
  return out;
}

const PACE = new Set(["md.pace", "md.pace-week"]);

function crowded(src: any, ctx: Ctx, name: string, full: (paced: Paced[]) => Crowd[]): (Crowd & { why: string }) | undefined {
  const found: Crowd[] = ctx.cache(name, () => full(ctx.sources.map((s: any) => ({ path: s.path, group: groupOf(s), day: ISO_RE.test(realDayOf(s, ctx)) ? realDayOf(s, ctx) : null }))));
  const crowd = found.find(({ pages }) => pages[0] === src.path);
  return crowd && { ...crowd, why: ctx.sources.some((s: any) => crowd.pages.includes(s.path) && realDayOf(s, ctx) !== typedDay(s, ctx)) ? " " + COUNTS : "" };
}

export function pace(src: any, ctx: Ctx): Pair[] {
  const full = crowded(src, ctx, "full days", (paced) => fullDays(paced, MAX_PER_DAY));
  return full ? [[src.path, src.path + ": " + full.size + " pages are published on " + full.on + ", the limit is " + MAX_PER_DAY + ". Many pages in one day read as mass production. Move some to later days." + full.why]] : [];
}

export function weekPace(src: any, ctx: Ctx): Pair[] {
  const full = crowded(src, ctx, "full weeks", (paced) => fullWeeks(paced, MAX_PER_WEEK));
  return full ? [[src.path, src.path + ": " + full.size + " articles are published in the week of " + full.on + ", the limit is " + MAX_PER_WEEK + " (translations count as one). Move some to later weeks." + full.why]] : [];
}

export function freshness(src: any, ctx: Ctx): Pair[] {
  const updated = src.meta.updated ?? "";
  if (!ISO_RE.test(updated)) return [];
  const parsed = parseIso(updated);
  const today = parseIso(ctx.today);
  if (!parsed || !today) return [];
  const a = Date.UTC(parsed.y, parsed.m - 1, parsed.d), b = Date.UTC(today.y, today.m - 1, today.d);
  const age = Math.round((b - a) / 86400000);
  if (age > MAX_AGE_DAYS) return [[src.path, src.path + ": last updated " + updated + ", " + age + " days ago. Review it (facts, steps, links) and bump updated, or merge it."]];
  return [];
}

export function editorial(src: any, ctx: Ctx): Pair[] {
  const out: Pair[] = [];
  for (const key of TEXT_FIELDS) {
    if (DASH.test(src.meta[key] ?? "")) out.push([src.path, src.path + ": " + key + " has an em or en dash. Use a comma, a colon or a new sentence."]);
  }
  for (const [number, line] of bodyLines(src)) {
    if (DASH.test(line)) out.push([src.path, src.path + ":" + number + ": has an em or en dash. Use a comma, a colon or a new sentence."]);
    for (const [name, pattern] of FILLER) {
      const hit = pattern.exec(line);
      if (hit) {
        out.push([src.path, src.path + ":" + number + ': stock phrase "' + hit[0] + '" (' + name + "). Say it in plain words."]);
        break;
      }
    }
  }
  for (const [number, , href] of links(src)) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href) && !href.startsWith("mailto:") && !href.startsWith("tel:") && !ALLOWED_HOSTS.test(href)) {
      out.push([src.path, src.path + ":" + number + ": external link " + href + " is not allowed. Pages link only to " + [HOST, ...CONFIG.allowedHosts].join(", ") + "."]);
    }
  }
  const inside = [...links(src)].some(([, , href]) => href.startsWith("/") && href.split("#")[0] !== src.url);
  if (!inside) out.push([src.path, src.path + ": no link in the body to another page of the site. Link a related guide where it helps the reader."]);
  return out;
}

const RULES: Rule[] = [
  { id: "md.depth", summary: GUIDE_MIN_WORDS + "+ words of own prose for a guide, " + VERSE_PAGE_MIN_WORDS + "+ for " + CONFIG.editorial.referenceName, check: depth },
  { id: "md.boilerplate", summary: "no heading shared by more than " + MAX_SHARED_HEADING + " pages, and no long paragraphs opened like other pages'", check: boilerplate },
  { id: "md.duplicate-text", summary: "no page shares over " + pyRound(100 * MAX_OVERLAP) + "% of its " + SHINGLE + "-word runs with another page", check: duplicateText },
  { id: "md.overlap", summary: "two pages do not quote the same passages, unless the pair is in seo/overlap-reviewed.json", check: overlap },
  { id: "md.pace", summary: "no more than " + MAX_PER_DAY + " pages share one publish day", check: pace },
  { id: "md.pace-week", summary: "no more than " + MAX_PER_WEEK + " articles go out in one week, translations counted as one", check: weekPace },
  { id: "md.freshness", summary: "no page goes " + MAX_AGE_DAYS + " days without an update", check: freshness },
  { id: "md.editorial", summary: "no dashes, no stock AI phrases, outside links only to our hosts and Apple Support, a link to another page", check: editorial },
];

export const EDITORIAL_RULES: Rule[] = RULES.map((rule) => fromDate(rule, E.from[rule.id]));
