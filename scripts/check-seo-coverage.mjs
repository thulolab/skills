import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { CODE, effectsOf, PROVED_BY_TRANSLATION, RENAMED, SCANNED } from "./seo-effects.mjs";

const { values } = parseArgs({ options: { root: { type: "string", default: join(import.meta.dirname, "..") }, final: { type: "boolean" } } });
const root = resolve(values.root);
const GROWTH = "skills/growth", KIT = `${GROWTH}/thulolab-website/assets/kit`;
const CERTIFY = `${GROWTH}/thulolab-seo/scripts/certify.mjs`;
const KINDS = `${GROWTH}/thulolab-seo/scripts/assurance/kinds.mjs`;
const JUDGES = ["check", "check-all", "doctor"];
const OUTPUTS = "verification/seo/outputs", SURFACES = "verification/seo/surfaces.json", REGISTRY = "verification/seo/registry";
const CLASSES = ["PROVED", "CERTIFIED", "TESTED", "EVIDENCED", "JUDGED", "UNKNOWN"];
const NEEDS_CERTIFICATE = ["PROVED", "CERTIFIED"];
const LAST_STAGE = 22;

const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);
const at = (path) => join(root, path);
const isFile = (path) => existsSync(at(path)) && statSync(at(path)).isFile();
const text = (path) => readFileSync(at(path), "utf8");
const isText = (value) => typeof value === "string" && value.trim() !== "";
const isList = (value) => Array.isArray(value) && value.length > 0 && value.every(isText);
const json = (path) => { try { return JSON.parse(text(path)); } catch (error) { fail(path, `is not readable JSON: ${error.message}`); return null; } };
const walk = (path) => existsSync(at(path)) ? readdirSync(at(path), { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(join(path, entry.name)) : [join(path, entry.name)]) : [];

const shown = (effects) => JSON.stringify(Object.fromEntries(["file", "network", "process", "stdout"].filter((name) => effects[name]).map((name) => [name, effects[name]])));

const discover = () => {
  const found = new Map();
  for (const path of SCANNED.flatMap(walk)) {
    if (!CODE.includes(extname(path)) || path.startsWith(PROVED_BY_TRANSLATION + "/")) continue;
    if (RENAMED.test(text(path))) fail(path, "imports a write, network or process call under another name, which this check cannot count. Import it under its own name");
    const effects = effectsOf(root, path);
    if (Object.keys(effects).length) found.set(path, effects);
  }
  if (!found.size) fail("discovery", "no output-producing file was found, so nothing was checked");
  return found;
};

const imports = (path, seen = new Set()) => {
  if (seen.has(path) || !isFile(path)) return seen;
  seen.add(path);
  for (const [, name] of text(path).matchAll(/\b(?:from|import)\s*\(?\s*"(\.[^"]+)"/g)) imports(relative(root, resolve(at(dirname(path)), name)), seen);
  return seen;
};

const kindsOf = () => {
  if (!isFile(KINDS)) return [];
  const block = /const KINDS = \{\n([\s\S]*?)\n\};/.exec(text(KINDS))?.[1] ?? "";
  const kinds = [...block.matchAll(/^ {2}"?([\w-]+)"?: \{/gm)].map((match) => match[1]);
  if (!kinds.length) fail(KINDS, "no certificate kind could be read from KINDS, so none was checked");
  return kinds;
};

const runsSuite = (command) => isText(command) && command.split(/\s+/).includes("--test");

const checkCommand = (where, label, command, kinds) => {
  if (!isText(command)) return fail(where, `${label} is not a command`);
  const words = command.split(/\s+/), script = words.slice(1).find((word) => !word.startsWith("-"));
  if (!["node", "python3", "sh"].includes(words[0]) || !script) return fail(where, `${label} must run one script of this repository with node, python3 or sh, not "${command}"`);
  if (!isFile(script)) return fail(where, `${label} runs ${script}, which does not exist`);
  if (runsSuite(command)) return fail(where, `${label} runs a test suite, and a suite never reads the owner's file. Name the command that reads it and refuses a wrong one. Only for a part of the pack itself write "about": "tool" and leave the acceptance out`);
  const read = [...imports(script)].map(text).join("\n");
  for (const flag of words.slice(words.indexOf(script) + 1).filter((word) => word.startsWith("--"))) if (!read.includes(flag) && !new RegExp(`["']?\\b${flag.slice(2)}\\b["']?\\s*[:\\]]`).test(read)) fail(where, `${label} passes ${flag}, which ${script} never reads`);
  const kind = words[words.indexOf("--kind") + 1], verb = words[words.indexOf(script) + 1];
  if (script !== CERTIFY) return;
  if (!JUDGES.includes(verb)) fail(where, `${label} must run check, check-all or doctor, and ${verb} judges nothing`);
  else if (verb === "check" && (!words.includes("--kind") || !kinds.includes(kind))) fail(where, `${label} must name a certificate kind that exists: ${kinds.join(", ")}`);
};

const checkProducer = (where, producer) => {
  if (!isText(producer?.path) || !isText(producer?.entry)) return fail(where, "has no producer path and entry");
  if (!isFile(producer.path)) return fail(where, `its producer ${producer.path} does not exist`);
  if (!text(producer.path).includes(producer.entry)) fail(where, `its producer ${producer.path} has no ${producer.entry}`);
};

const checkEntry = (where, entry, kinds) => {
  checkProducer(where, entry.producer);
  for (const name of ["writes", "consumers", "trusted"]) if (!isList(entry[name])) fail(where, `${name} must be a list with at least one line`);
  for (const path of [...(entry.consumers ?? []), ...(entry.tests ?? [])]) if (/^(?:skills|scripts|verification|\.github)\//.test(path) && !isFile(path)) fail(where, `names ${path}, which does not exist`);
  if (!isText(entry.owner) || !isFile(`${GROWTH}/${entry.owner}/SKILL.md`)) fail(where, `its owner must be a skill in ${GROWTH}, not ${JSON.stringify(entry.owner)}`);
  const properties = Array.isArray(entry.properties) ? entry.properties : [];
  if (!properties.length) fail(where, "has no properties");
  for (const { promise, class: now, target } of properties) {
    if (!isText(promise)) fail(where, "has a property without a promise");
    for (const value of target === undefined ? [now] : [now, target]) if (!CLASSES.includes(value)) fail(where, `"${promise}" has the class ${JSON.stringify(value)}. Use one of ${CLASSES.join(", ")}`);
    if (target !== undefined && target === now) fail(where, `"${promise}" has reached its target. Remove the target`);
    if (now === "TESTED" && !isList(entry.tests)) fail(where, `"${promise}" is TESTED, so list the test files in tests`);
  }
  const { command, pending } = entry.acceptance ?? {}, tool = entry.about === "tool";
  if (!tool && entry.about !== undefined) fail(where, `about can only be "tool", not ${JSON.stringify(entry.about)}`);
  if (tool && (entry.acceptance !== undefined || entry.check !== undefined)) fail(where, "is a tool of the pack, so it has tests and no acceptance, check or pending stage");
  if (tool && !isList(entry.tests)) fail(where, "is a tool of the pack, so list its test files in tests");
  if (!tool && (command === undefined) === (pending === undefined)) fail(where, "needs either an acceptance command that exists today or a pending stage, and not both");
  if (command !== undefined) checkCommand(where, "its acceptance", command, kinds);
  if (entry.check !== undefined) checkCommand(where, "its partial check", entry.check, kinds);
  if (pending !== undefined) {
    const stage = Number(/^stage (\d+)$/.exec(pending)?.[1]);
    if (!(stage >= 1 && stage <= LAST_STAGE)) fail(where, `pending must be "stage 1" to "stage ${LAST_STAGE}", not ${JSON.stringify(pending)}`);
    if (!properties.some((property) => property.target)) fail(where, "is pending but no property names the class it still has to reach");
    if (values.final) fail(where, `is still pending ${pending}. A final release accepts no pending output`);
  } else if (properties.some((property) => property.target)) fail(where, "has an accepted output with a property that is still short of its target");
  const certified = typeof command === "string" && command.includes(`${CERTIFY} check --kind`);
  for (const property of properties) if (NEEDS_CERTIFICATE.includes(property.class) && !certified) fail(where, `"${property.promise}" is ${property.class}, which needs a certify.mjs check as its acceptance`);
};

const readOutputs = (kinds) => {
  const entries = new Map(), files = walk(OUTPUTS).filter((path) => path.endsWith(".json"));
  if (!files.length) fail(OUTPUTS, "has no family file, so no output was checked");
  for (const path of files) {
    const outputs = json(path)?.outputs;
    if (!Array.isArray(outputs) || !outputs.length) { fail(path, "holds no output. Delete the file or fill it"); continue; }
    for (const entry of outputs) {
      const where = `${path} ${entry.id ?? "(no id)"}`;
      if (!isText(entry.id)) fail(where, "has no id");
      else if (entries.has(entry.id)) fail(where, "has an id another output already uses");
      else entries.set(entry.id, entry);
      checkEntry(where, entry, kinds);
    }
  }
  return entries;
};

const checkSurfaces = (found, entries) => {
  const surfaces = isFile(SURFACES) ? json(SURFACES) ?? {} : (fail(SURFACES, "is missing"), {});
  for (const [path, effects] of found) {
    if (!Object.hasOwn(surfaces, path)) { fail(path, `makes output and is not registered. Add its output to ${OUTPUTS}, then add "${path}": ${shown(effects)} with its output ids to ${SURFACES}`); continue; }
    if (shown(surfaces[path]) !== shown(effects)) fail(path, `now has ${shown(effects)} and ${SURFACES} says ${shown(surfaces[path])}. Register the output that was added or removed, then correct the counts`);
  }
  for (const [path, { outputs, ...effects }] of Object.entries(surfaces)) {
    if (!isFile(path)) { fail(SURFACES, `names ${path}, which does not exist`); continue; }
    if (!found.has(path) && Object.keys(effects).length) fail(SURFACES, `gives ${path} effects it does not have`);
    if (!isList(outputs)) fail(SURFACES, `${path} names no output`);
    for (const id of outputs ?? []) if (!entries.has(id)) fail(SURFACES, `${path} makes ${id}, which no file in ${OUTPUTS} describes`);
  }
  for (const [id, entry] of entries) if (!surfaces[entry.producer?.path]?.outputs?.includes(id)) fail(SURFACES, `${id} is not listed under its producer ${entry.producer?.path}`);
};

const ONLY_READ = { "retired-urls.json": "public-pages", "indexnow.json": "lifecycle" };
const checkNames = async (kinds, entries) => {
  let listed;
  try {
    listed = { ...(await import(at(KINDS))), ...(await import(at(KINDS.replace("kinds.mjs", "bundles.mjs")))) };
  } catch (error) { return fail(KINDS, `cannot be loaded, so the names check-all looks for were not checked: ${error.message}`); }
  for (const kind of kinds) {
    const names = [listed.KINDS[kind].output, ...Object.keys(listed.RECORDS[kind] ?? {})];
    if (!names.every(isText)) fail(KINDS, `gives ${kind} no output name, so check-all cannot see one without a certificate`);
    for (const [id, entry] of entries) if (entry.acceptance?.command?.includes(`${CERTIFY} check --kind ${kind} `)) for (const [, name] of (entry.writes ?? []).join(" ").matchAll(/\bseo\/([\w-]+\.json)\b/g)) {
      if (!names.includes(name) && ONLY_READ[name] !== kind) fail(KINDS, `certifies seo/${name} of ${id} as ${kind}, and no name of that kind is ${name}, so check-all passes over it. Add it to RECORDS in bundles.mjs, or to ONLY_READ here when it is a source and the certificate belongs to another file`);
    }
  }
};

const checkKinds = (kinds, entries) => {
  const proved = new Set(existsSync(at(REGISTRY)) ? readdirSync(at(REGISTRY)).filter((name) => name.endsWith(".json")).map((name) => JSON.parse(text(`${REGISTRY}/${name}`)).kind) : []);
  for (const kind of kinds) {
    if (!proved.has(`seo.${kind}`)) fail(KINDS, `certifies ${kind}, and no area in ${REGISTRY} proves it`);
    if (![...entries.values()].some((entry) => entry.acceptance?.command?.includes(`${CERTIFY} check --kind ${kind} `))) fail(KINDS, `certifies ${kind}, and no output is accepted by it`);
  }
};

const kinds = kindsOf(), entries = readOutputs(kinds), found = discover();
checkSurfaces(found, entries);
checkKinds(kinds, entries);
await checkNames(kinds, entries);
if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s) in ${entries.size} outputs and ${found.size} producing files`);
  process.exit(1);
}
const waiting = [...entries.values()].filter((entry) => entry.acceptance?.pending).length, tools = [...entries.values()].filter((entry) => entry.about === "tool").length;
console.log(`seo outputs ok: ${entries.size} outputs, ${entries.size - waiting - tools} accepted by a command that reads the file, ${tools} tools with their own tests, ${waiting} pending a stage, ${found.size} producing files, ${kinds.length} certificate kinds`);
