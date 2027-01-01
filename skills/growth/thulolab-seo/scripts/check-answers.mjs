#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { basename, join } from "node:path";
import { parseArgs } from "node:util";
import { certifyAnswers } from "./answers-report.mjs";
import { lostBuyers, openIn, planFaults, planFor, readConfig, readPlan, reviewFaults, unansweredIn } from "./answers-plan.mjs";
import { answersTold } from "./assurance/kinds.mjs";
import { captureProblems, fileText, review } from "./scorecard/answers-read.mjs";
import { panelDigest, panelProblems, readPrompts } from "./scorecard/prompts.mjs";
import { InvalidData, isDate, readJson, UsageError } from "./scorecard/util.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    answers: { type: "string", default: "answers" },
    results: { type: "string" },
    since: { type: "string" },
    panel: { type: "string" },
    config: { type: "string" },
    certify: { type: "string" },
    earlier: { type: "string" },
    ledger: { type: "string" },
    "before-scoring": { type: "boolean", default: false },
  },
});

const root = positionals[0];
if (!root) {
  console.error("usage: check-answers.mjs aeo [--answers answers-2027-01-05] [--results results.json] [--since aeo-old/prompts.md] [--panel 12] [--config seo/scorecard.config.json] [--before-scoring]\n       check-answers.mjs aeo --answers answers-2027-01-05 --config seo/scorecard.config.json --certify example.com [--earlier answers-2026-12-01] [--ledger audit.json]");
  process.exit(2);
}

if (values.panel && !/^[1-9]\d*$/.test(values.panel)) {
  console.error(`--panel ${values.panel} is not a whole number of prompts`);
  process.exit(2);
}

let config = null;
if (values.config) {
  try { config = readConfig(values.config); } catch (error) {
    if (!(error instanceof InvalidData) && !(error instanceof UsageError)) throw error;
    console.error(error.message);
    process.exit(2);
  }
}
if (config && values.panel) {
  console.error("--panel is for a run without --config. The config names its own panel size");
  process.exit(2);
}

if (values.certify && (!config || values["before-scoring"])) {
  console.error("--certify needs --config and a scored audit");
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

const ROW = /^[pb]\d+$/;
const promptsIn = (path, where) => {
  let text;
  try { text = readFileSync(path, "utf8"); } catch (error) { fail(where, `cannot be read: ${error.code}`); return new Map(); }
  for (const table of text.split(/\n(?![ \t]*\|)/)) {
    const first = table.split("\n").filter((line) => line.trim().startsWith("|")).map((line) => line.trim().slice(1).split("|")[0].trim());
    if (!first.some((cell) => cell === "id" || ROW.test(cell))) continue;
    for (const cell of first) if (cell !== "id" && !ROW.test(cell) && !/^:?-+:?$/.test(cell)) fail(where, `the row ${JSON.stringify(cell)} was not read. An id is p or b and a number, such as p07`);
  }
  return readPrompts(path, (_, message) => fail(where, message));
};
const reasonsIn = (text) => new Map(text.split("\n").map((line) => line.match(/^[-*]?\s*([pb]\d+)\s*:\s*(\S.*)$/)).filter(Boolean).map((match) => [match[1], match[2]]));

const promptsFile = join(root, "prompts.md");
const prompts = promptsIn(promptsFile, "prompts.md");
if (!prompts.size) fail("prompts.md", "0 prompts found, so nothing was checked");
for (const [id, row] of prompts) {
  const needed = id.startsWith("b") ? ["prompt"] : ["prompt", "type", "words", "lang"];
  for (const name of needed) if (!row[name]) fail("prompts.md", `${id} has no ${name}`);
}
const branded = [...prompts.keys()].filter((id) => id.startsWith("b")).length;
const panel = values.panel ? { unbranded: [0, prompts.size], branded } : { unbranded: [35, 90], branded: 5 };
if (values.panel && prompts.size !== Number(values.panel)) fail("prompts.md", `holds ${prompts.size} prompts and --panel says ${values.panel}`);
for (const problem of panelProblems(prompts, config ?? { language: "en", answers: { panel, buyers: [], competitors: [] } })) fail("prompts.md", problem);

const notes = config ? [] : ["not checked without --config: whether a discovery prompt names the brand, and whether every lost buyer prompt has a fix or a reason"];
if (!values.since) notes.push("not compared with an earlier run: no --since was given");
else if (existsSync(values.since) && existsSync(promptsFile) && realpathSync(values.since) === realpathSync(promptsFile)) fail(values.since, "is this run's own prompts.md, so nothing was compared");
else {
  const before = promptsIn(values.since, values.since);
  if (!before.size) fail(values.since, "0 prompts found, so nothing was compared");
  const noted = reasonsIn(existsSync(promptsFile) ? readFileSync(promptsFile, "utf8") : "");
  const gone = [...before.keys()].filter((id) => !prompts.has(id)), fresh = before.size ? [...prompts.keys()].filter((id) => !before.has(id)) : [];
  for (const [id, row] of before) if (prompts.has(id) && prompts.get(id).prompt !== row.prompt) fail("prompts.md", `${id} was reworded since the last run, so the two runs do not compare`);
  for (const id of gone) if (!noted.has(id)) fail("prompts.md", `${id} was asked last time and is gone. Ask it again, or add the line "- ${id}: <reason>"`);
  for (const id of fresh) if (!noted.has(id)) fail("prompts.md", `${id} is new since the last run. Take it out, or add the line "- ${id}: <reason>"`);
  notes.push(`${before.size - gone.length} prompts compared word for word, ${gone.length + fresh.length} dropped or added with a note`);
}

const folder = join(root, values.answers);
const folders = existsSync(folder) ? readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name) : [];

const auditFile = join(folder, "audit.json");
const audit = existsSync(auditFile) ? attempt("audit.json", () => readJson(auditFile, "audit.json")) : null;
const engines = [...new Set([...folders, ...[...(audit?.captures ?? []), ...(audit?.missing ?? [])].map((entry) => entry.engine)])].sort();
if (!engines.length) fail(values.answers, "no engine folders, so no answers were checked");
const captureOf = new Map((audit?.captures ?? []).map((c) => [c.file, c.id]));
const excused = new Map((audit?.missing ?? []).filter((m) => m.sample === 1).map((m) => [`${m.engine}/${m.prompt}`, m.reason]));
if (audit) {
  if (audit.panel !== panelDigest(prompts, audit.wrapper)) fail("audit.json", "prompts.md changed after this audit was frozen");
  for (const problem of captureProblems(audit, { prompts, textOf: fileText(folder) })) fail("audit.json", problem);
}

const settingsFile = join(folder, "settings.json");
const settings = existsSync(settingsFile) ? attempt("settings.json", () => readJson(settingsFile, "settings.json")) : null;
const checkSettings = (engine) => {
  const how = settings?.[engine];
  if (!how) return fail("settings.json", `does not say how ${engine} was asked. Write { "${engine}": { "date", "country", "signedIn" } }`);
  if (!isDate(how.date)) fail("settings.json", `${engine} needs a date such as 2027-01-05`);
  if (!/^[A-Z]{2}$/.test(how.country ?? "")) fail("settings.json", `${engine} needs a country of two letters, such as US`);
  if (typeof how.signedIn !== "boolean") fail("settings.json", `${engine} needs signedIn, true or false`);
};
const flat = (text) => text.replace(/\s+/g, " ").trim().toLowerCase();

const counts = {};
const saved = new Map();
for (const engine of engines) {
  const skippedFile = join(folder, engine, "not-run.md");
  const skipped = reasonsIn(existsSync(skippedFile) ? readFileSync(skippedFile, "utf8") : "");
  for (const name of existsSync(join(folder, engine)) ? readdirSync(join(folder, engine)) : []) {
    const known = name.startsWith(".") || name === "not-run.md" || captureOf.has(`${engine}/${name}`) || (name.endsWith(".md") && prompts.has(name.slice(0, -3)));
    if (!known) fail(`${engine}/${name}`, "was not read: no prompt in prompts.md has this name. An answer is saved as <id>.md");
  }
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
    if (!own && !flat(text).includes(flat(prompts.get(id).prompt))) fail(`${engine}/${id}`, "does not hold its prompt, so nothing shows which question it answers");
    if (!own && !/https?:\/\/\S|^sources: none\b/im.test(text)) fail(`${engine}/${id}`, "names no source. When the answer gave none, add the line \"Sources: none\"");
    const apart = own && captureOf.get(`${engine}/${texts.get(body)}.md`) && own !== captureOf.get(`${engine}/${texts.get(body)}.md`);
    if (texts.has(body) && !apart) fail(`${engine}/${id}`, `is the same text as ${texts.get(body)}`);
    texts.set(body, id);
  }
  if ([...prompts.keys()].some((id) => saved.has(`${engine}/${id}`) && !captureOf.has(`${engine}/${id}.md`))) checkSettings(engine);
}

if (engines.length && !saved.size) fail(values.answers, "0 answers were saved, so nothing was checked");

const MEASURES = ["retrieved", "cited", "named", "recommended"];
const yes = (value) => (value ? "yes" : "no");
const links = (text) => new Set((text.match(/https?:\/\/[^\s)\]>"'<]+/g) ?? []).map((url) => url.replace(/[.,;:]+$/, "")));
const sameSet = (a, b) => a.size === b.size && [...a].every((entry) => b.has(entry));

let labels = null, fresh = [];
const scoresFromReview = () => {
  const primary = (audit.captures ?? []).filter((capture) => capture.sample === 1);
  const read = attempt("review.json", () => review(folder, audit.captures ?? []));
  if (!read) return [];
  for (const problem of read.problems) fail("review.json", problem);
  if (read.pending) { fail("review.json", `the answers are not scored: ${read.pending}`); return []; }
  for (const fault of reviewFaults(folder)) fail("review.json", fault);
  labels = read.labels;
  fresh = (audit.captures ?? []).filter(({ id, engine, context }) => labels[id] && (context ?? audit.engines[engine]?.context) === "fresh");
  for (const { id, engine, prompt } of fresh.filter(({ id, prompt }) => config?.answers.buyers.includes(prompt) && read.conflicts.some((one) => one.capture === id && one.measure === "recommended"))) fail(`${engine}/${prompt}`, "two readers disagree whether it recommends you. Settle it in resolutions");
  return primary.flatMap(({ id, engine, prompt, context }) => {
    const label = read.labels[id];
    if (!label) fail(`${engine}/${prompt}`, "has no label in review.json");
    else if (label.recommended === "yes" && label.named !== "yes") fail(`${engine}/${prompt}`, "is recommended, but not named after the second reading. Settle named in resolutions");
    return label && (context ?? audit.engines[engine]?.context) === "fresh" ? [{ engine, id: prompt, named: label.named, recommended: label.recommended }] : [];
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

const scores = values["before-scoring"] ? [] : existsSync(join(folder, "review.json")) && audit ? scoresFromReview() : scoresFromResults();
if (config && !values["before-scoring"]) {
  const plan = attempt("fixes.json", () => readPlan(folder)), rows = scores.map(({ id, ...row }) => ({ ...row, prompt: id })), { buyers } = config.answers, lost = lostBuyers(rows, buyers);
  if (plan) for (const fault of attempt("fixes.json", () => planFaults(folder, prompts, audit, new Date().toLocaleDateString("sv-SE"))) ?? []) fail("fixes.json", fault.replace(/^fixes\.json:? /, ""));
  if (plan) for (const one of lost) if (!planFor(plan, one)) fail(`${one.engine}/${one.prompt}`, "a lost buyer prompt without a fix or a reason. Add it to fixes.json");
  const unanswered = unansweredIn(rows, engines, [...prompts.keys()]), { asked, unknown, left } = answersTold({ engines, buyers, unanswered, open: openIn(rows, fresh, labels, buyers) });
  if (!buyers.length) fail("answers.buyers", "answers.buyers names no buyer prompt, so nothing can be said about lost ones. Name the ten closest to buying");
  else if (scores.length && !rows.some(({ prompt }) => buyers.includes(prompt))) fail(values.answers, "no buyer prompt has a first answer, so nothing can be said about lost ones. Ask them first");
  notes.push(...asked, ...[unknown, left].filter(Boolean));
  notes.push(`${lost.length} buyer prompts lost in the first answer, each with a fix or a reason`);
}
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
for (const note of notes) console.log(note);
console.log(`${values["before-scoring"] ? "answers saved, NOT SCORED" : "answers ok"}: ${prompts.size} prompts, ${engines.map((engine) => `${engine} ${counts[engine]}`).join(", ")}`);
if (values.certify) {
  if (!labels) {
    console.error("only a recorded audit with its review.json can be certified");
    process.exit(2);
  }
  try {
    const { code } = certifyAnswers({ folder, promptsFile, audit, prompts, labels, config, site: values.certify, ledgerPath: values.ledger, since: values.earlier });
    process.exitCode = code;
  } catch (error) {
    if (!(error instanceof InvalidData) && !(error instanceof UsageError)) throw error;
    console.error(error.message);
    process.exitCode = 2;
  }
}
