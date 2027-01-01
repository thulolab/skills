import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { root: { type: "string", default: join(import.meta.dirname, "..") }, final: { type: "boolean" } } });
const root = resolve(values.root);
const GROWTH = "skills/growth", KIT = `${GROWTH}/thulolab-website/assets/kit`;
const SCANNED = [`${GROWTH}/thulolab-seo/scripts`, `${GROWTH}/thulolab-article/scripts`, `${GROWTH}/thulolab-website/scripts`, ...["scripts", "integrations", "tools", "site"].map((name) => `${KIT}/${name}`)];
const PROVED_BY_TRANSLATION = `${GROWTH}/thulolab-seo/scripts/assurance/kernel`;
const CERTIFY = `${GROWTH}/thulolab-seo/scripts/certify.mjs`;
const KINDS = `${GROWTH}/thulolab-seo/scripts/assurance/kinds.mjs`;
const OUTPUTS = "verification/seo/outputs", SURFACES = "verification/seo/surfaces.json", REGISTRY = "verification/seo/registry";
const CLASSES = ["PROVED", "CERTIFIED", "TESTED", "EVIDENCED", "JUDGED", "UNKNOWN"];
const NEEDS_CERTIFICATE = ["PROVED", "CERTIFIED"];
const LAST_STAGE = 22;
const CODE = [".mjs", ".js", ".cjs", ".ts", ".mts", ".py", ".sh"];

const WRITES = "write|writeFile|appendFile|copyFile|cp|rename|symlink|link|unlink|rm|rmdir|truncate";
const NODE = {
  file: new RegExp(`(?<!function )\\b(?:(?:${WRITES})Sync|writeFile|appendFile|copyFile|createWriteStream|writeWhole|writeJson)\\s*\\(|=\\s*(?:\\w+\\.)?(?:${WRITES})Sync\\b(?!\\s*\\()|\\bBun\\.write\\(`, "g"),
  network: /(?<![.\w])fetch\s*\(|=\s*fetch\b|\bnew WebSocket\(|from "node:(?:https?|http2|tls|dgram)"|\bcreateConnection\(/g,
  process: /(?<![.\w])(?:spawn|exec|execFile|fork)(?:Sync)?\s*\(|child_process"\)?\.\w+\(/g,
  stdout: /\bconsole\.(?:log|error|warn|info)\b|\bprocess\.(?:stdout|stderr)\.write\b/g,
};
const PYTHON = {
  file: /\bopen\([^)\n]*,\s*(?:mode=)?["'][wax]|\.write_(?:text|bytes)\(|\bshutil\.\w+\(|\bos\.(?:rename|replace|remove|unlink)\(/g,
  network: /\b(?:urllib\.request|http\.client|requests|socket)\b/g,
  process: /\bsubprocess\.\w+\(|\bos\.(?:system|popen)\(/g,
  stdout: /\bprint\(|\bsys\.(?:stdout|stderr)\.write\(|\bjson\.dump\(/g,
};
const SHELL = { file: />>?\s*["$\w./]|\b(?:cp|mv|rm|tee|install)\s/g, network: /\b(?:curl|wget)\s/g, process: /\b(?:node|bun|python3)\s/g, stdout: /\b(?:echo|printf)\s/g };
const RENAMED = new RegExp(`import \\{[^}]*\\b(?:(?:${WRITES})(?:Sync)?|fetch|spawn(?:Sync)?|exec(?:File)?(?:Sync)?)\\s+as\\s+\\w+|\\b(?:${WRITES})Sync:\\s*\\w+`);

const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);
const at = (path) => join(root, path);
const isFile = (path) => existsSync(at(path)) && statSync(at(path)).isFile();
const text = (path) => readFileSync(at(path), "utf8");
const isText = (value) => typeof value === "string" && value.trim() !== "";
const isList = (value) => Array.isArray(value) && value.length > 0 && value.every(isText);
const json = (path) => { try { return JSON.parse(text(path)); } catch (error) { fail(path, `is not readable JSON: ${error.message}`); return null; } };
const walk = (path) => existsSync(at(path)) ? readdirSync(at(path), { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(join(path, entry.name)) : [join(path, entry.name)]) : [];

const effectsOf = (path) => {
  const source = text(path), patterns = { ".py": PYTHON, ".sh": SHELL }[extname(path)] ?? NODE;
  const found = Object.fromEntries(Object.entries(patterns).map(([name, pattern]) => [name, (source.match(pattern) ?? []).length]).filter(([, count]) => count));
  if (found.stdout) found.stdout = true;
  return found;
};

const shown = (effects) => JSON.stringify(Object.fromEntries(["file", "network", "process", "stdout"].filter((name) => effects[name]).map((name) => [name, effects[name]])));

const discover = () => {
  const found = new Map();
  for (const path of SCANNED.flatMap(walk)) {
    if (!CODE.includes(extname(path)) || path.startsWith(PROVED_BY_TRANSLATION + "/")) continue;
    if (RENAMED.test(text(path))) fail(path, "imports a write, network or process call under another name, which this check cannot count. Import it under its own name");
    const effects = effectsOf(path);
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

const checkCommand = (where, label, command, kinds) => {
  if (!isText(command)) return fail(where, `${label} is not a command`);
  const words = command.split(/\s+/), script = words.slice(1).find((word) => !word.startsWith("-"));
  if (!["node", "python3", "sh"].includes(words[0]) || !script) return fail(where, `${label} must run one script of this repository with node, python3 or sh, not "${command}"`);
  if (!isFile(script)) return fail(where, `${label} runs ${script}, which does not exist`);
  if (words[1] === "--test") return script.startsWith(`${KIT}/`) ? fail(where, `${label} runs ${script}, and the kit's tests run only inside an installed site`) : undefined;
  const read = [...imports(script)].map(text).join("\n");
  for (const flag of words.slice(words.indexOf(script) + 1).filter((word) => word.startsWith("--"))) if (!read.includes(flag) && !new RegExp(`["']?\\b${flag.slice(2)}\\b["']?\\s*[:\\]]`).test(read)) fail(where, `${label} passes ${flag}, which ${script} never reads`);
  const kind = words[words.indexOf("--kind") + 1];
  if (script === CERTIFY && (!words.includes("--kind") || !kinds.includes(kind))) fail(where, `${label} must name a certificate kind that exists: ${kinds.join(", ")}`);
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
  const { command, pending } = entry.acceptance ?? {};
  if ((command === undefined) === (pending === undefined)) fail(where, "needs either an acceptance command that exists today or a pending stage, and not both");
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
if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s) in ${entries.size} outputs and ${found.size} producing files`);
  process.exit(1);
}
const waiting = [...entries.values()].filter((entry) => entry.acceptance.pending).length;
console.log(`seo outputs ok: ${entries.size} outputs, ${entries.size - waiting} accepted by a command, ${waiting} pending a stage, ${found.size} producing files, ${kinds.length} certificate kinds`);
