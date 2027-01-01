import { existsSync, readFileSync, readdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { CODE, effectsOf, PROVED_BY_TRANSLATION, SCANNED } from "./seo-effects.mjs";
import { openRegistry, sha, SKILL_SCRIPTS } from "./seo-registry.mjs";
import { openHistory, refresh, syncFaults } from "./seo-sync.mjs";
import { unlistedImports } from "./shipped-imports.mjs";

const text = { type: "string" };
const { values, positionals } = parseArgs({ allowPositionals: true, options: { root: { ...text, default: join(import.meta.dirname, "..") }, by: text, outcome: text, reason: text, "smaller-model": text } });
const root = resolve(values.root), registry = openRegistry(root);
const TRUST = ".agents/skills/thulolab-verify-seo-formal/ASSUMPTIONS.md", WORKFLOWS = ".github", MANIFESTS = `${SKILL_SCRIPTS}/assurance/manifest`;
const CERTIFY = `${SKILL_SCRIPTS}/certify.mjs check --kind `;
const BYPASS = /continue-on-error:\s*true|\|\|\s*(?:true|:|exit 0)|^\s*-?\s*if:\s*(?:false|\$\{\{\s*false)|;\s*true\s*$/;
const at = (path) => join(root, path);
const read = (path) => readFileSync(at(path), "utf8");
const json = (path) => JSON.parse(read(path));
const walk = (path) => existsSync(at(path)) ? readdirSync(at(path), { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(join(path, entry.name)) : [join(path, entry.name)]) : [];
const code = SCANNED.flatMap(walk).filter((path) => CODE.includes(extname(path)) && !path.startsWith(PROVED_BY_TRANSLATION + "/"));
const plan = json("verification/seo/drift.json");
const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);

const defines = (path, symbol) => (path.endsWith(".py") ? new RegExp(`^\\s*(?:async )?(?:def|class) ${symbol}\\b|^${symbol}\\s*=`, "m") : new RegExp(`\\b(?:function\\*?|const|let|class|type|interface) ${symbol}\\b|(?:^|[{,])\\s*(?:async )?${symbol}\\([^)\n]*\\)\\s*\\{`, "m")).test(read(path));

const missingFiles = (entry) => {
  const proof = [...registry.allSources(entry), entry.mutations, entry.correspondence, entry.compared, ...[...(entry.models ?? []), ...(entry.retired ?? [])].flatMap(({ spec, config }) => [spec, config])].filter(Boolean).map((path) => `verification/seo/${path}`);
  const shipped = (entry.shipped ?? []).map((name) => `${SKILL_SCRIPTS}/${name}`), kernel = entry.kernel ? entry.kernel.modules.map((name) => join(`${SKILL_SCRIPTS}/assurance/kernel`, entry.kernel.folder, name)) : [];
  return [...entry.covered.map(({ file }) => file), ...proof, ...shipped, ...kernel].filter((path) => !existsSync(at(path)));
};

const checkShape = (area, entry, ids) => {
  const unknown = (entry.kernel?.reuses ?? []).filter((name) => !registry.areas().includes(name));
  for (const name of unknown) fail(area, `rests on ${name}, which is not an area`);
  const empty = ["owner", "specification", "proofs", "covered", "mutations", "assumptions", "properties"].filter((name) => !entry[name] || (["assumptions", "properties"].includes(name) && !entry[name].length));
  for (const name of empty) fail(area, `the registry record has no ${name}`);
  if (empty.length || unknown.length) return false;
  if (!entry.covered.length && !entry.shipped?.some((name) => name.endsWith(".py"))) fail(area, "covers no code and ships no reader, so the proof describes nothing that runs");
  for (const { file, symbols } of entry.covered) if (!symbols?.length) fail(area, `${file} names no symbol`);
  for (const { id, promise } of entry.properties) {
    if (!id || !promise) fail(area, "a property has no id or no promise");
    if (ids.has(id)) fail(area, `${id} is also a property of ${ids.get(id)}`);
    ids.set(id, area);
  }
  const trusted = new Set(read(TRUST).split("\n").filter((line) => line.startsWith("|")).flatMap((line) => line.split("|")[1].split(",").map((name) => name.trim())));
  for (const name of entry.assumptions) if (!trusted.has(name)) fail(area, `takes ${name} on trust, and ${TRUST} does not explain it`);
  return true;
};

const checkSymbols = (area, entry) => {
  for (const { file, symbols = [] } of entry.covered) for (const symbol of symbols) {
    if (defines(file, symbol)) continue;
    const places = code.filter((path) => defines(path, symbol));
    fail(area, `${file} no longer defines ${symbol}. ${places.length ? `It is now in ${places.join(", ")}` : "No scanned file defines it"}. Correct covered in the registry after you read the code`);
  }
};

const checkMutants = (area, entry) => {
  const mutants = registry.mutantsOf(entry);
  for (const { id, file, find } of mutants) if (!registry.has(file) || registry.read(file).split(find).length !== 2) fail(area, `the broken variant ${id} no longer applies to ${file}`);
  for (const property of entry.properties) {
    const mutant = mutants.find(({ id }) => id === property.mutation);
    if (!mutant) fail(area, `${property.id} names ${property.mutation ? `the broken variant ${property.mutation}, which ${entry.mutations} does not have` : "no broken variant, so nobody knows that it can fail"}`);
    else if (!registry.breaks(entry, property, mutant)) fail(area, `${property.id} names ${mutant.id}, which breaks ${mutant.caughtBy}. That is not a part of this property`);
  }
};

const checkManifest = (area, entry) => {
  if (!entry.kind) return;
  const path = `${MANIFESTS}/${entry.kind.replace(/^seo\./, "")}.json`, again = "Run: node scripts/prove-seo.mjs generate";
  if (!existsSync(at(path))) return fail(area, `${path} is missing, so no installed copy can accept ${entry.kind}. ${again}`);
  const { specification, policyDigest, checker, properties } = json(path), { files } = checker;
  if (specification.digest !== registry.specificationDigest(entry) || specification.version !== entry.specification.version || specification.id !== entry.specification.id || policyDigest !== sha(registry.read(entry.policy))) fail(area, `the specification is not the one the shipped checker was made from. ${again}`);
  if (properties.join() !== entry.properties.map(({ id }) => id).join()) fail(area, `${path} promises other properties than the registry. ${again}`);
  if (checker.digest !== sha(JSON.stringify(files))) fail(area, `${path} does not add up. ${again}`);
  for (const [name, digest] of Object.entries(files)) {
    const file = `${SKILL_SCRIPTS}/${name}`;
    if (!existsSync(at(file))) fail(area, `${path} lists ${file}, which does not exist`);
    else if (sha(readFileSync(at(file))) !== digest) fail(area, `${file} is not the file the checker was approved with. ${again}`);
  }
  for (const loose of unlistedImports(at(SKILL_SCRIPTS), entry.shipped.filter((name) => existsSync(at(`${SKILL_SCRIPTS}/${name}`))), Object.keys(files))) fail(area, `${loose}, and ${path} does not list it`);
};

const checkWriters = () => {
  for (const { state, area, marks, calls, writers } of plan.state) {
    const named = new RegExp(marks), called = calls && new RegExp(`(?<!function )\\b(?:${calls})\\(`);
    if (!registry.areas().includes(area)) fail("drift.json", `${state} belongs to ${area}, which is not an area`);
    const found = code.filter((path) => { const source = read(path); return (named.test(source) && (effectsOf(root, path).file || /\breplaceFile\(/.test(source))) || called?.test(source); });
    for (const path of found) if (!writers.includes(path)) fail(area, `${path} can write ${state} and is not a known writer. Read it against the proof, then add it to state in verification/seo/drift.json`);
    for (const path of writers) if (!found.includes(path)) fail(area, `${path} is listed as a writer of ${state} and no longer writes it`);
  }
};

const checkOutputs = () => {
  const outputs = walk("verification/seo/outputs").filter((path) => path.endsWith(".json")).flatMap((path) => json(path).outputs);
  const kinds = new Set(registry.areas().map(registry.entryOf).map(({ kind }) => kind));
  const here = [];
  for (const { id, about, acceptance } of outputs) {
    const command = acceptance?.command;
    if (about === "tool") here.push(id);
    if (!command) continue;
    if (command.includes(CERTIFY)) {
      const kind = command.split(CERTIFY)[1].split(" ")[0];
      if (!kinds.has(`seo.${kind}`) || !existsSync(at(`${MANIFESTS}/${kind}.json`))) fail(id, `is accepted by the kind ${kind}, which no installed copy has`);
    } else if (command.includes(" --test ") || !command.split(" ")[1].startsWith("skills/")) here.push(id);
  }
  for (const id of here) if (!plan.testedHereOnly.includes(id)) fail(id, "has no acceptance that runs in an installed copy, only a test in this repository. Give it one, or for a tool of the pack add it to testedHereOnly in verification/seo/drift.json");
  for (const id of plan.testedHereOnly) if (!here.includes(id)) fail("drift.json", `testedHereOnly names ${id}, which is gone or has an installed acceptance now`);
};

const checkProtected = (sound) => {
  const waiting = [];
  for (const { domain, example, area, mutant, property, waits } of plan.protects) {
    if (waits) { waiting.push(`${domain} (${waits})`); continue; }
    if (registry.areas().includes(area) && !sound.has(area)) continue;
    const entry = sound.has(area) ? registry.entryOf(area) : null;
    const promise = entry?.properties.find(({ id }) => id === property), broken = entry && registry.mutantsOf(entry).find(({ id }) => id === mutant);
    if (!promise || !broken) fail(domain, `needs the broken variant "${example}", and ${area} has no ${promise ? mutant : property}`);
    else if (!registry.breaks(entry, promise, broken)) fail(domain, `${mutant} breaks ${broken.caughtBy}, which is not a part of ${property}`);
  }
  return waiting;
};

const checkWorkflows = () => {
  const files = walk(WORKFLOWS).filter((path) => /\.ya?ml$/.test(path)), lines = files.flatMap((path) => read(path).split("\n").map((line, index) => ({ line, where: `${path}:${index + 1}` })));
  for (const { line, where } of lines) if (BYPASS.test(line)) fail(where, "lets a check fail without stopping the run");
  const run = lines.map(({ line }) => line.match(/^\s*(?:-\s+)?run:\s*(.+?)\s*$/)?.[1]);
  for (const command of plan.commands) if (!run.includes(command)) fail(WORKFLOWS, `no job runs: ${command}`);
  for (const spread of plan.matrices) if (!lines.some(({ line }) => line.trim() === spread)) fail(WORKFLOWS, `no job is spread over: ${spread}`);
};

const checkArea = (area, ids) => {
  const entry = registry.entryOf(area);
  if (!checkShape(area, entry, ids)) return false;
  const gone = missingFiles(entry);
  for (const path of gone) fail(area, `the registry names ${path}, which does not exist`);
  if (gone.length) return false;
  problems.push(...registry.proofFaults(area, entry));
  checkSymbols(area, entry);
  checkMutants(area, entry);
  checkManifest(area, entry);
  return true;
};

const stop = () => {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s)`);
  process.exit(1);
};

const checkAll = () => {
  const ids = new Map(), sound = new Set(), areas = registry.areas(), history = openHistory(root);
  if (!areas.length) fail("registry", "holds no area, so nothing was checked");
  try {
    for (const area of areas) if (checkArea(area, ids)) {
      sound.add(area);
      problems.push(...syncFaults(root, area, history));
    }
  } finally {
    history.close();
  }
  checkWriters();
  checkOutputs();
  checkWorkflows();
  const waiting = checkProtected(sound);
  if (problems.length) stop();
  console.log(`seo drift ok: ${areas.length} areas, ${ids.size} properties in sync, ${plan.protects.length - waiting.length} required broken variants${waiting.length ? `, still to come: ${waiting.join(", ")}` : ""}`);
};

const [command, area, ...rest] = positionals;
if (!command) checkAll();
else if (command === "refresh" && registry.areas().includes(area) && !rest.length) {
  checkArea(area, new Map());
  if (problems.length) stop();
  try { console.log(refresh(root, area, values)); } catch (error) { console.error(error.message); process.exit(1); }
} else {
  console.error(`usage: node scripts/check-seo-drift.mjs [refresh <area> --by <name> --outcome "in sync"|"updated" --reason <text> [--smaller-model <text>]]\nareas: ${registry.areas().join(", ")}`);
  process.exit(2);
}
