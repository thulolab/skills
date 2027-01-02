import { existsSync, readFileSync } from "node:fs";
import { unescapeHtml } from "../../site/lib/py-text.ts";
import { htmlFile, type Doc } from "./content-doc.ts";
import type { Finding } from "./content-state.ts";

const LEGAL = new Set(["privacy", "terms"]);
const DASHES = /[\u2013\u2014]/;

export const TAG = /<(?:[^>"']|"[^"]*"|'[^']*')+>/g;
const DASH_ADVICE = "no em or en dashes in our own words";

export function decodeEntities(text: string): string {
  return unescapeHtml(text).replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16)));
}

export function textOf(doc: Doc, raw: string): string {
  if (LEGAL.has(doc.url.replace(/^\/+/, "").split("/")[0])) return "";
  let text = raw
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<figure\b[^>]*\bdata-ref="[^"]*"[^>]*>[\s\S]*?<\/blockquote>/gi, " ")
    .replace(/<blockquote\b[^>]*\sdata-scripture\b[^>]*>[\s\S]*?(?=<cite\b|<\/blockquote>)/gi, " ")
    .replace(/<q\b[^>]*\bclass="[^"]*\bsearch-term\b[^"]*"[^>]*>[\s\S]*?<\/q>/gi, " ")
    .replace(TAG, " ");
  return decodeEntities(text).replace(/\s+/g, " ").trim();
}

export function patternErrors(doc: Doc, raw: string, patterns: [RegExp, string][]): string[] {
  if (LEGAL.has(doc.url.replace(/^\/+/, "").split("/")[0])) return [];
  const out: string[] = [];
  const text = textOf(doc, raw);
  for (const [pattern, advice] of patterns) {
    for (const match of text.matchAll(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g"))) {
      out.push(doc.url + ": “" + match[0] + "”: " + advice);
    }
  }
  return out;
}

export const dashErrors = (doc: Doc, raw: string): string[] => patternErrors(doc, raw, [[DASHES, DASH_ADVICE]]);

export const DASH_RULE = "copy.dashes";

export function dashFindings(docs: Record<string, Doc>, root: string): Finding[] {
  return Object.entries(docs).flatMap(([url, doc]) => {
    const file = htmlFile(root, url);
    return dashErrors(doc, existsSync(file) ? readFileSync(file, "utf8") : "").map((message): Finding => [DASH_RULE, url, message]);
  });
}
