#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

const HELP = `usage: check-quotes.mjs <article> <quotes.json> [--against <file>]... [--today YYYY-MM-DD]

quotes.json: { "version": 1, "quotes": [{ "id", "quote", "attribution",
  "source": { "url", "read", "passage" }, "decision"?: { "by", "date", "reason" } }] }

exit 0 when every quotation holds, 1 with findings, 2 for a wrong command line or file.
`;
const COPIED = 9, SHORTEST = 4;
const QUALIFIER = /\b(?:not|no|never|only|unless|except|if|but|however|although|though|may|might|could|can|some|most|few|about|around|almost|nearly|roughly|partly|mostly|usually|often|sometimes|rarely|likely|possibly|perhaps|suggests?|until|without|among|at least|at most|up to)\b|n't\b/i;

export const plain = (text) => text.normalize("NFC").replace(/[\u201c\u201d\u201e\u00ab\u00bb]/g, '"').replace(/[\u2018\u2019\u201a]/g, "'").replace(/[\u2010-\u2015]/g, "-").replace(/\u2026/g, "...").replace(/[\u00ad\u200b\u2060\ufeff]/g, "").replace(/\s+/g, " ").trim();
const unmark = (text) => text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s*>\s?/gm, "").replace(/(\*\*|__|`)/g, "").replace(/(^|[\s"'(])[*_](?=\S)|(?<=\S)[*_](?=[\s"').,;:!?]|$)/gm, "$1");
const wordsOf = (text) => plain(text).toLowerCase().match(/[\p{L}\p{N}]+(?:'[\p{L}]+)?/gu) ?? [];
const edge = (c) => c === undefined || !/[\p{L}\p{N}]/u.test(c);

function locate(piece, text, from = 0) {
  for (let i = text.indexOf(piece, from); i !== -1; i = text.indexOf(piece, i + 1)) if (edge(text[i - 1]) && edge(text[i + piece.length])) return i;
  return -1;
}

function firstChange(piece, passage) {
  const words = piece.split(" ");
  let n = words.length;
  while (n && locate(words.slice(0, n).join(" "), passage) === -1) n--;
  return words[n] ?? words[0];
}

function compare(quote, passage) {
  if (locate(quote, passage) !== -1) return { at: locate(quote, passage), end: locate(quote, passage) + quote.length, gaps: [] };
  const inserted = [...quote.matchAll(/\[(?!\.\.\.\])([^\]]*)\]/g)].map((m) => m[1]), pieces = quote.split(/\s*\[\.\.\.\]\s*|\s*\.\.\.\s*|\s*\[[^\]]*\]\s*/).filter(Boolean), gaps = [];
  let at = -1, end = 0;
  for (const piece of pieces) {
    const found = locate(piece, passage, end);
    if (found === -1) return { altered: firstChange(piece, passage) };
    if (at === -1) at = found; else gaps.push(passage.slice(end, found));
    end = found + piece.length;
  }
  return at === -1 ? { altered: quote } : { at, end, gaps, inserted };
}

function edges(passage, { at, end }) {
  const before = passage.slice(0, at).split(/(?<=[.!?]["')]?)\s/).at(-1), closed = /[.!?]["')]*$/.test(passage.slice(at, end));
  return [before, closed ? "" : passage.slice(end).split(/(?<=[.!?])(?:["')]*)(?:\s|$)/)[0]];
}

const dated = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const linked = (u) => { try { return ["http:", "https:"].includes(new URL(u).protocol); } catch { return false; } };

export function checkQuotes(article, record, { against = [], today = new Date().toISOString().slice(0, 10) } = {}) {
  const blocks = article.split(/\n\s*\n/).map((b) => plain(unmark(b))), findings = [], verified = [], recorded = [];
  const add = (kind, quote, text) => findings.push({ kind, quote, text });
  for (const q of record.quotes) {
    const quote = plain(unmark(q.quote ?? "")), before = findings.length, block = quote ? blocks.findIndex((b) => locate(quote, b) !== -1) : -1;
    recorded.push(quote);
    if (block === -1) { add("altered", q.id, "the article does not hold this quotation word for word"); continue; }
    const words = plain(q.attribution ?? "");
    if (!words || !blocks.slice(Math.max(0, block - 1), block + 2).some((b) => locate(words, b.replace(quote, " ")) !== -1)) add("attribution", q.id, "no words beside the quotation say whose it is");
    const { url, read, passage } = q.source ?? {};
    if (!linked(url) || !dated(read) || read > today || !passage?.trim()) { add("source", q.id, "the source needs its URL, the day it was read and the passage around the quotation"); continue; }
    const whole = plain(passage), got = compare(quote, whole);
    if (got.altered !== undefined) { add("altered", q.id, `the source passage differs at "${got.altered}"`); continue; }
    const left = [...got.gaps, ...edges(whole, got)].filter((t) => QUALIFIER.test(t)), decided = q.decision?.by && dated(q.decision.date) && q.decision.reason;
    if (!decided) {
      for (const t of left) add("omission", q.id, `left out "${t.trim()}", which can change the meaning. A person decides`);
      for (const t of got.inserted ?? []) add("omission", q.id, `"${t}" in brackets is not in the source. A person decides`);
    }
    if (findings.length === before) verified.push(quote);
  }
  for (const b of blocks) for (const [, span] of b.matchAll(/"([^"]+)"/g)) if (wordsOf(span).length >= SHORTEST && !recorded.some((r) => r.includes(span) || span.includes(r.replace(/^"|"$/g, "")))) add("source", null, `"${span}" is in quotation marks and has no record`);
  article.split(/\n\s*\n/).forEach((raw, i) => { if (/^\s*>/.test(raw) && !recorded.some((r) => blocks[i].includes(r))) add("source", null, `the block quotation "${blocks[i].slice(0, 60)}" has no record`); });
  const prose = blocks.map((b) => verified.reduce((t, q) => t.replaceAll(q, " \u0000 "), b)).flatMap((b) => b.split("\u0000")).map(wordsOf);
  for (const [name, text] of [...record.quotes.filter((q) => q.source?.passage).map((q) => [q.source.url, q.source.passage]), ...against]) {
    const source = wordsOf(text), runs = new Set(source.map((_, i) => source.slice(i, i + COPIED).join(" ")).slice(0, Math.max(0, source.length - COPIED + 1)));
    for (const words of prose) for (let i = 0; i + COPIED <= words.length; i++) if (runs.has(words.slice(i, i + COPIED).join(" "))) {
      let end = i + COPIED;
      while (end < words.length && runs.has(words.slice(end - COPIED + 1, end + 1).join(" "))) end++;
      add("copied", null, `"${words.slice(i, end).join(" ")}" is the wording of ${name}, outside a verified quotation`);
      i = end - 1;
    }
  }
  return { findings: findings.filter((f, i) => findings.findIndex((g) => g.kind === f.kind && g.text === f.text && g.quote === f.quote) === i), verified: verified.length };
}

function main() {
  let args;
  try { args = parseArgs({ allowPositionals: true, options: { against: { type: "string", multiple: true }, today: { type: "string" }, help: { type: "boolean" } } }); } catch (error) { process.stderr.write(`${error.message}\n${HELP}`); return 2; }
  if (args.values.help) { process.stdout.write(HELP); return 0; }
  const [article, record, ...rest] = args.positionals;
  if (!record || rest.length) { process.stderr.write(HELP); return 2; }
  let text, quotes, against;
  try {
    text = readFileSync(article, "utf8");
    quotes = JSON.parse(readFileSync(record, "utf8"));
    against = (args.values.against ?? []).map((f) => [f, readFileSync(f, "utf8")]);
    if (quotes.version !== 1 || !Array.isArray(quotes.quotes) || quotes.quotes.some((q) => !q.id) || new Set(quotes.quotes.map((q) => q.id)).size !== quotes.quotes.length) throw new Error(`${record} needs version 1 and quotes that each have their own id`);
  } catch (error) { process.stderr.write(error.message + "\n"); return 2; }
  const { findings, verified } = checkQuotes(text, quotes, { against, ...(args.values.today ? { today: args.values.today } : {}) });
  for (const f of findings) console.error(`${f.kind}${f.quote ? ` ${f.quote}` : ""}: ${f.text}`);
  if (!findings.length) console.log(`quotes ok: ${verified} verified against their recorded passages`);
  return findings.length ? 1 : 0;
}

if (import.meta.main) process.exitCode = main();
