#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    answers: { type: "string", default: "answers" },
    results: { type: "string", default: "results.json" },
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

const readPrompts = (path) => {
  const prompts = new Map();
  let header = null;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
    if (cells[0] === "id") header = cells;
    else if (/^[pb]\d+$/.test(cells[0])) {
      if (prompts.has(cells[0])) fail(path, `${cells[0]} appears twice`);
      prompts.set(cells[0], Object.fromEntries((header ?? ["id", "prompt", "type", "words", "lang"]).map((name, index) => [name, cells[index] ?? ""])));
    }
  }
  return prompts;
};

const prompts = readPrompts(join(root, "prompts.md"));
if (!prompts.size) fail("prompts.md", "0 prompts found, so nothing was checked");
for (const [id, row] of prompts) {
  const needed = id.startsWith("b") ? ["prompt"] : ["prompt", "type", "words", "lang"];
  for (const name of needed) if (!row[name]) fail("prompts.md", `${id} has no ${name}`);
}

if (values.since) {
  for (const [id, row] of readPrompts(values.since)) {
    if (prompts.has(id) && prompts.get(id).prompt !== row.prompt) fail("prompts.md", `${id} was reworded since the last run, so the two runs do not compare`);
  }
}

const folder = join(root, values.answers);
const engines = existsSync(folder) ? readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort() : [];
if (!engines.length) fail(values.answers, "no engine folders, so no answers were checked");

const counts = {};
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
      if (!skipped.has(id)) fail(`${engine}/${id}`, "no answer file and no reason in not-run.md");
      continue;
    }
    const text = readFileSync(file, "utf8");
    counts[engine]++;
    if (text.trim().length < 200) fail(`${engine}/${id}`, `only ${text.trim().length} characters, which is not a whole answer`);
    if (text.includes("\uFFFD") || /"(?:conversation_id|message_id|mapping)"\s*:/.test(text)) fail(`${engine}/${id}`, "holds raw or corrupt response data");
    if (/\b(?:Bearer\s+[\w-]{20,}|eyJ[\w-]{20,}\.[\w-]{10,})/.test(text)) fail(`${engine}/${id}`, "holds a session token. Remove it before committing");
    const body = text.replace(/\s+/g, " ").trim();
    if (texts.has(body)) fail(`${engine}/${id}`, `is the same text as ${texts.get(body)}`);
    texts.set(body, id);
  }
}

const resultsFile = join(root, values.results);
if (!existsSync(resultsFile)) fail(values.results, "missing: score the answers first");
else {
  const newest = readFileSync(resultsFile, "utf8");
  for (const engine of engines) if (counts[engine] && !newest.includes(engine)) fail(values.results, `does not mention ${engine}, which has ${counts[engine]} answers`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s) in ${prompts.size} prompts and ${engines.length} engines`);
  process.exit(1);
}
console.log(`answers ok: ${prompts.size} prompts, ${engines.map((engine) => `${engine} ${counts[engine]}`).join(", ")}`);
