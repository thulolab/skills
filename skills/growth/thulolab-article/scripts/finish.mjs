#!/usr/bin/env node
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkQuotes } from "./check-quotes.mjs";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const id = value => typeof value === "string" ? value.normalize("NFC").replace(/\s+/g," ").trim().toLowerCase() : "";
const requireThat = (value, message) => { if (!value) throw Error(message); };
const quote = (body, value) => typeof value === "string" && value.trim().length >= 12 && body.includes(value);
const roles = ["editor", "facts", "person", "listener", "visitor"];
const unique = (values, size) => values.every(Boolean) && new Set(values).size === size;
const weights = { promise:15, coverage:20, evidence:20, explanation:10, payoff:15, limits:10, contribution:5, economy:5 };
const here = fileURLToPath(new URL(".", import.meta.url));

export function checkRounds(record, readings, drafts, current) {
  const rounds = record.rounds;
  requireThat(Array.isArray(rounds) && rounds.length >= 2, "Need two independent rounds, including a fresh confirmation");
  const names = new Set([id(record.writer)]);
  const files = new Set();
  const issues = new Set();
  const questions = Object.keys(readings).filter(name => name.startsWith("questions"));
  requireThat(questions.length === 1, "Keep a single frozen question file");
  const asker = id(readings[questions[0]].by);
  requireThat(asker && !names.has(asker), "Use an independent questioner");
  names.add(asker);
  let pending = [];
  for (const [index, round] of rounds.entries()) {
    const label = "Round " + (index + 1) + ": ";
    const draft = drafts[index];
    requireThat(draft && draft.hash === round.text, label + "save the exact draft the panel read");
    requireThat(Array.isArray(round.panel) && Array.isArray(round.findings) && Array.isArray(round.retests), label + "list panel, findings and retests");
    const visitors = [];
    const panel = new Set();
    const kinds = [];
    for (const file of round.panel) {
      const kind = roles.find(role => file.startsWith(role + "-"));
      const one = readings[file];
      requireThat(kind && one && !files.has(file), label + "missing or repeated reading " + file);
      const who = id(one.by);
      requireThat(who && !names.has(who), label + "use a fresh reviewer for " + file);
      requireThat(kind === "facts" || one.text === round.text, label + "wrong text in " + file);
      files.add(file);
      names.add(who);
      panel.add(who);
      kinds.push(kind);
      if (kind === "visitor") visitors.push(one);
    }
    requireThat(roles.every(role => kinds.includes(role)), label + "incomplete panel");
    for (const role of roles.filter(r => r !== "visitor")) {
      requireThat(kinds.filter(k => k === role).length === 1,label + "use one " + role);
      const last = Object.keys(readings).filter(f => f.startsWith(role)).sort((a,b) => a.localeCompare(b,"en",{numeric:true})).at(-1);
      if (index === rounds.length - 1) requireThat(round.panel.includes(last), "Number readings in order so SEO checks the final " + role);
    }
    requireThat(visitors.length >= 2 && new Set(visitors.map(v => id(v.task?.scenario)).filter(Boolean)).size >= 2, label + "need two different visitor tasks");
    const blocked = visitors.some(v => v.task?.passed !== true || !(v.mark >= 8)) ||
      visitors.reduce((sum,v) => sum + Number(v.mark),0) / visitors.length < 9.25 ||
      round.panel.some(file => readings[file].blockers?.length || readings[file].twice?.length > 2);
    requireThat(!blocked || round.findings.length, label + "record why the round failed");
    requireThat(round.retests.length === pending.length, label + "retest every previous finding");
    if (pending.length) requireThat(drafts[index-1].body !== draft.body, label + "revise the failed draft before retesting");
    const remaining = new Set(pending);
    for (const test of round.retests) {
      requireThat(remaining.delete(test.id) && panel.has(id(test.by)), label + "a fresh panel member must retest " + test.id);
      requireThat(id(test.change) && id(test.outcome) && quote(draft.body,test.quote), label + "show the change, exact new passage and observed outcome for " + test.id);
      requireThat(["resolved","open"].includes(test.result), label + "mark retest resolved or open");
      if (test.result === "open") requireThat(round.findings.some(f => f.id === test.id), label + "carry the open finding forward");
    }
    for (const item of round.findings) {
      requireThat(id(item.id) && id(item.problem) && quote(draft.body,item.quote), label + "record an issue ID, problem and exact passage");
      requireThat(!issues.has(item.id) || round.retests.some(t => t.id === item.id && t.result === "open"), label + "reused finding ID");
      issues.add(item.id);
    }
    pending = round.findings.map(f => f.id);
    requireThat(unique(pending,pending.length), label + "duplicate finding ID");
    if (index === rounds.length - 1) {
      requireThat(current === draft.body, "Latest saved draft differs from current article");
      requireThat(!pending.length, "Unresolved findings need another revision and panel");
      const finalNames = visitors.map(v => id(v.by));
      requireThat(record.readers?.length === visitors.length && record.readers.every(r => finalNames.includes(id(r.by))), "Match final reading observations to the final visitors");
    }
  }
  for (const name of Object.keys(readings)) {
    requireThat(files.has(name) || name === questions[0],"Unassigned reading " + name);
  }
}

export function readingsIn(folder) {
  const names = readdirSync(folder,{recursive:true,withFileTypes:true}).filter(one => !one.isDirectory() && one.name !== ".DS_Store").map(one => relative(folder,join(one.parentPath,one.name)));
  return Object.fromEntries(names.map(name => [name,name.endsWith(".json") ? read(join(folder,name)) : null]));
}

function run(command, args, capture = false) {
  const result = spawnSync(command,args,{encoding:"utf8",stdio:capture ? "pipe" : "inherit"});
  if (result.error) throw result.error;
  requireThat(result.status === 0, result.stderr || command + " check failed");
  return result.stdout?.trim();
}

export function joinParts(record, folder) {
  const own = new Set(Object.keys(record));
  const parts = readdirSync(folder).filter(name => /^record-[\w-]+\.json$/.test(name)).sort((a,b) => a.localeCompare(b,"en",{numeric:true}));
  for (const name of parts) for (const [key,value] of Object.entries(read(join(folder,name)))) {
    requireThat(!own.has(key),`Keep ${key} in record.json or in ${name}, not in both`);
    const lists = Array.isArray(value) && (!(key in record) || Array.isArray(record[key]));
    requireThat(lists || !(key in record),`Only a list can continue from one part of the record to the next: ${key} in ${name}`);
    record[key] = lists ? [...(record[key] ?? []),...value] : value;
  }
  return record;
}

export function verdictOf(record, readings, quotations) {
  const last = record.rounds.at(-1), panel = last.panel.map(file => [file,readings[file]]);
  const editor = panel.find(([file]) => file.startsWith("editor-"))[1];
  const asker = readings[Object.keys(readings).find(name => name.startsWith("questions"))];
  return {
    version:1, url:record.search.experiment.url, text:last.text, rounds:record.rounds.length,
    editor:{by:editor.by,score:Object.entries(weights).reduce((sum,[part,weight]) => sum + weight * editor.ratings[part],0) / 4},
    visitors:panel.filter(([file]) => file.startsWith("visitor-")).map(([,one]) => ({by:one.by,mark:one.mark})),
    readBy:[asker.by,...panel.map(([,one]) => one.by)], quotations, decision:"ready for the owner",
  };
}

function quotationsIn(folder, article) {
  const path = join(folder,"quotes.json");
  const saved = existsSync(path) ? read(path) : {version:1,quotes:[]};
  const ids = Array.isArray(saved.quotes) ? saved.quotes.map(one => one?.id) : [];
  requireThat(saved.version === 1 && Array.isArray(saved.quotes) && ids.every(Boolean) && new Set(ids).size === ids.length,"quotes.json needs version 1 and quotes that each have their own id");
  const {findings} = checkQuotes(article,saved);
  requireThat(!findings.length,findings.map(one => ["quotes.json",one.quote,one.kind].filter(Boolean).join(" ") + ": " + one.text).join("\n"));
  return ids.length;
}

function finish() {
  const [folder, build, url, ...options] = process.argv.slice(2);
  requireThat(folder && build && url, "Usage: finish.mjs work-folder html-root full-url [SEO source options]");
  const record = read(join(folder,"record.json"));
  joinParts(record,folder);
  const joined = mkdtempSync(join(tmpdir(),"record-"));
  process.on("exit",() => rmSync(joined,{recursive:true,force:true}));
  const recordPath = join(joined,"record.json");
  writeFileSync(recordPath,JSON.stringify(record));
  const draft = join(folder,"article.md");
  const dir = join(folder,"readings");
  const seo = process.env.THULOLAB_SEO_DIR || resolve(here,"../../thulolab-seo");
  const checker = join(seo,"scripts/check-article.mjs");
  const readings = readingsIn(dir);
  const drafts = record.rounds?.map((_,i) => {
    const file = join(folder,"rounds",String(i+1) + ".md");
    return {body:readFileSync(file,"utf8"),hash:run(process.execPath,[checker,file,"--hash"],true)};
  });
  checkRounds(record,readings,drafts,readFileSync(draft,"utf8"));
  requireThat(record.search?.experiment?.url === url, "Experiment and build must refer to the same article");
  const research = read(record.search.page);
  requireThat(realpathSync(record.search.page) === realpathSync(join(folder,"search-page.json")),"Keep the saved search at search-page.json in the work folder");
  requireThat(resolve(research.path) === resolve(draft) && research.country === record.search.country && research.query === record.search.query, "Research belongs to another draft, country or query");
  const quotations = quotationsIn(folder,readFileSync(draft,"utf8"));
  const policy = [];
  const used = new Set();
  for (let i=0;i<options.length;i++) {
    const option = options[i];
    if (["--outside-links","--emergency"].includes(option)) continue;
    if (["--home","--max-depth"].includes(option)) {
      const [flag,value] = options.splice(i,2);
      requireThat(value && !value.startsWith("-") && !used.has(flag),"Invalid link policy " + flag);
      used.add(flag);
      policy.push(flag,value);
      i--;
      continue;
    }
    requireThat(["--source","--archive","--pages","--replaces","--links"].includes(option) && options[i+1] && !options[i+1].startsWith("-"), "Invalid SEO option " + option);
    requireThat(option === "--source" || !used.has(option),"Duplicate option " + option);
    used.add(option);
    if (option === "--links") policy.push("--min-links",options[i+1]);
    i++;
  }
  run("python3",[join(here,"links.py"),build,url,"--review",recordPath,...policy]);
  run(process.execPath,[join(seo,"scripts/search-page.ts"),draft,"--record",record.search.page,"--check",...(used.has("--pages") ? ["--pages",options[options.indexOf("--pages")+1]] : [])]);
  const page = join(build,new URL(url).pathname,"index.html");
  run(process.execPath,[checker,draft,"--record",recordPath,"--readings",dir,...options,...(options.includes("--outside-links") ? ["--page",page] : [])]);
  writeFileSync(join(folder,"verdict.json"),JSON.stringify(verdictOf(record,readings,quotations),null,2) + "\n");
  run(process.execPath,[join(seo,"scripts/certify.mjs"),"issue","--kind","article","--bundle",folder,"--site",new URL(url).hostname,"--run",drafts.at(-1).hash]);
  console.log("Article checks passed for " + url + " after " + drafts.length + " rounds. Owner review remains separate.");
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try { finish(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
