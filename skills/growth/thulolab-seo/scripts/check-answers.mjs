#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { parseArgs } from "node:util";
import { captureProblems, fileText, review } from "./scorecard/answers-read.mjs";
import { panelDigest, readPrompts } from "./scorecard/prompts.mjs";
import { InvalidData, readJson } from "./scorecard/util.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    answers: { type: "string", default: "answers" },
    results: { type: "string" },
    since: { type: "string" },
  },
});

const root = positionals[0];
if (!root) {
  console.error("usage: check-answers.mjs aeo [--answers answers-2027-01-05] [--results results.json] [--since aeo-old/prompts.md]");
  process.exit(2);
}

const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);
const attempt = (where, read) => {
  try { return read(); } catch (error) {
    if (!(error instanceof InvalidData) && !error.code) throw error;
    fail(where, error.message);
    return null;
  }
};

const prompts = readPrompts(join(root, "prompts.md"), fail);
if (!prompts.size) fail("prompts.md", "0 prompts found, so nothing was checked");
for (const [id, row] of prompts) {
  const needed = id.startsWith("b") ? ["prompt"] : ["prompt", "type", "words", "lang"];
  for (const name of needed) if (!row[name]) fail("prompts.md", `${id} has no ${name}`);
}

if (values.since) {
  for (const [id, row] of readPrompts(values.since, fail)) {
    if (prompts.has(id) && prompts.get(id).prompt !== row.prompt) fail("prompts.md", `${id} was reworded since the last run, so the two runs do not compare`);
  }
}

const folder = join(root, values.answers);
const engines = existsSync(folder) ? readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort() : [];
if (!engines.length) fail(values.answers, "no engine folders, so no answers were checked");

const auditFile = join(folder, "audit.json");
const audit = existsSync(auditFile) ? attempt("audit.json", () => readJson(auditFile, "audit.json")) : null;
const captureOf = new Map((audit?.captures ?? []).map((c) => [c.file, c.id]));
const excused = new Map((audit?.missing ?? []).filter((m) => m.sample === 1).map((m) => [`${m.engine}/${m.prompt}`, m.reason]));
if (audit) {
  if (audit.panel !== panelDigest(prompts, audit.wrapper)) fail("audit.json", "prompts.md changed after this audit was frozen");
  for (const problem of captureProblems(audit, { prompts, textOf: fileText(folder) })) fail("audit.json", problem);
}

const counts = {};
const saved = new Map();
for (const engine of engines) {
  const skippedFile = join(folder, engine, "not-run.md");
  const skipped = new Map(
    (existsSync(skippedFile) ? readFileSync(skippedFile, "utf8") : "").split("\n").map((line) => line.match(/^[-*]?\s*([pb]\d+)\s*:\s*(\S.*)$/)).filter(Boolean).map((match) => [match[1], match[2]])
  );
  counts[engine] = 0;
  const texts = new Map();
  for (const id of prompts.keys()) {
    const file = join(folder, engine, `${id}.md`);
    if (!existsSync(file)) {
      if (!skipped.has(id) && !excused.get(`${engine}/${id}`)) fail(`${engine}/${id}`, "no answer file and no reason in not-run.md");
      continue;
    }
    const text = readFileSync(file, "utf8");
    counts[engine]++;
    saved.set(`${engine}/${id}`, text);
    if (text.trim().length < 200) fail(`${engine}/${id}`, `only ${text.trim().length} characters, which is not a whole answer`);
    if (text.includes("\uFFFD") || /"(?:conversation_id|message_id|mapping)"\s*:/.test(text)) fail(`${engine}/${id}`, "holds raw or corrupt response data");
    if (/\b(?:Bearer\s+[\w-]{20,}|eyJ[\w-]{20,}\.[\w-]{10,})/.test(text)) fail(`${engine}/${id}`, "holds a session token. Remove it before committing");
    const body = text.replace(/\s+/g, " ").trim();
    const own = captureOf.get(`${engine}/${id}.md`);
    const apart = own && captureOf.get(`${engine}/${texts.get(body)}.md`) && own !== captureOf.get(`${engine}/${texts.get(body)}.md`);
    if (texts.has(body) && !apart) fail(`${engine}/${id}`, `is the same text as ${texts.get(body)}`);
    texts.set(body, id);
  }
}

const MEASURES = ["retrieved", "cited", "named", "recommended"];
const yes = (value) => (value ? "yes" : "no");
const links = (text) => new Set((text.match(/https?:\/\/[^\s)\]>"'<]+/g) ?? []).map((url) => url.replace(/[.,;:]+$/, "")));
const sameSet = (a, b) => a.size === b.size && [...a].every((entry) => b.has(entry));

const scoresFromReview = () => {
  const primary = (audit.captures ?? []).filter((capture) => capture.sample === 1);
  const read = attempt("review.json", () => review(folder, audit.captures ?? []));
  if (!read) return [];
  for (const problem of read.problems) fail("review.json", problem);
  if (read.pending) { fail("review.json", `the answers are not scored: ${read.pending}`); return []; }
  return primary.flatMap(({ id, engine, prompt }) => {
    const label = read.labels[id];
    if (!label) fail(`${engine}/${prompt}`, "has no label in review.json");
    return label ? [{ engine, id: prompt, named: label.named, recommended: label.recommended }] : [];
  });
};

const scoresFromResults = () => {
  const own = `results-${basename(values.answers)}.json`;
  const name = values.results ?? (existsSync(join(root, own)) ? own : "results.json");
  if (!existsSync(join(root, name))) { fail(name, "missing: score the answers first"); return []; }
  const results = attempt(name, () => readJson(join(root, name), name));
  if (!results) return [];
  if (!Array.isArray(results.answers) || typeof results.brand !== "string") { fail(name, "holds no list of scored answers. Run score_answers.py from openaeo, fill each recommended list and run it again"); return []; }
  const scores = new Map();
  for (const row of results.answers) {
    const at = `${row.engine}/${row.id}`, bad = (message) => fail(name, `${at}: ${message}`);
    if (scores.has(at)) { fail(name, `scores ${at} twice`); continue; }
    scores.set(at, { engine: row.engine, id: row.id, retrieved: row.retrieved ?? "unknown", cited: yes(row.own_site_cited), named: yes(row.brand_named), recommended: yes(row.label === "recommended") });
    if (!saved.has(at)) { fail(name, `scores ${at}, which has no answer file`); continue; }
    for (const key of ["brand_named", "own_site_cited"]) if (typeof row[key] !== "boolean") bad(`${key} must be true or false`);
    if (!["yes", "no", "unknown"].includes(row.retrieved ?? "unknown")) bad("retrieved must be yes, no or unknown");
    if (!Array.isArray(row.recommended)) bad("nobody filled its recommended list");
    else {
      const picks = row.recommended.some((entry) => String(entry).trim().toLowerCase() === results.brand.toLowerCase());
      if (!["recommended", "mentioned", "not_named"].includes(row.label) || (picks && row.label !== "recommended") || (!row.recommended.length && row.label === "recommended")) bad("its label does not match its recommended list. Run score_answers.py again");
    }
    if (!Array.isArray(row.cited_urls) || !sameSet(new Set(row.cited_urls), links(saved.get(at)))) bad("was scored from another text. Run score_answers.py again");
    if (row.prompt !== prompts.get(row.id)?.prompt) bad("was scored from another prompt. Run score_answers.py again");
  }
  for (const at of saved.keys()) if (!scores.has(at)) fail(name, `${at} is not scored`);
  return [...scores.values()];
};

const scores = existsSync(join(folder, "review.json")) && audit ? scoresFromReview() : scoresFromResults();
const totals = (list) => MEASURES.filter((measure) => list.some((row) => row[measure])).map((measure) => {
  const count = (value) => list.filter((row) => row[measure] === value).length;
  return `${measure} ${count("yes")}/${count("yes") + count("no")}${count("unknown") ? ` and ${count("unknown")} unknown` : ""}`;
}).join(", ");

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s) in ${prompts.size} prompts and ${engines.length} engines`);
  process.exit(1);
}
for (const engine of engines) for (const [kind, letter] of [["unbranded", "p"], ["branded", "b"]]) {
  const list = scores.filter((row) => row.engine === engine && row.id.startsWith(letter));
  if (list.length) console.log(`${engine}, ${list.length} ${kind}: ${totals(list)}`);
}
console.log(`answers ok: ${prompts.size} prompts, ${engines.map((engine) => `${engine} ${counts[engine]}`).join(", ")}`);
