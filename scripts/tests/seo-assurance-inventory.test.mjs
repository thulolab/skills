import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const REPO = join(import.meta.dirname, "../..");
const CHECK = join(REPO, "scripts/check-seo-coverage.mjs");
const SCRIPTS = "skills/growth/thulolab-seo/scripts", KIT = "skills/growth/thulolab-website/assets/kit";
const FAMILY = "verification/seo/outputs/research.json", SURFACES = "verification/seo/surfaces.json";
const LEDGER = "verification/seo/outputs/answers.json";

const copy = (t) => {
  const root = mkdtempSync(join(tmpdir(), "seo-inventory-"));
  t.after(() => rmSync(root, { recursive: true }));
  for (const path of ["skills/growth", "verification/seo", "scripts/tests"]) cpSync(join(REPO, path), join(root, path), { recursive: true });
  return root;
};
const check = (root, ...flags) => spawnSync(process.execPath, [CHECK, "--root", root, ...flags], { encoding: "utf8" });
const change = (root, path, edit) => {
  const file = join(root, path), value = JSON.parse(readFileSync(file, "utf8"));
  edit(value);
  writeFileSync(file, JSON.stringify(value));
};
const output = (value, id) => value.outputs.find((entry) => entry.id === id);
const put = (root, path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
const refused = (root, reason, ...flags) => {
  const answer = check(root, ...flags);
  assert.equal(answer.status, 1, answer.stdout + answer.stderr);
  assert.match(answer.stderr, reason);
};

test("the register matches the scripts in this repository", () => {
  const answer = check(REPO);
  assert.equal(answer.status, 0, answer.stderr);
  const [, outputs, files, kinds] = /(\d+) outputs, .* (\d+) producing files, (\d+) certificate kinds/.exec(answer.stdout).map(Number);
  assert.ok(outputs > 0 && files > 0 && kinds > 0);
});

const WRITERS = {
  "a file write": [`${SCRIPTS}/new-report.mjs`, 'import { writeFileSync } from "node:fs";\nwriteFileSync("out.json", "{}");\n', /"file":1/],
  "a printed report": ["skills/growth/thulolab-article/scripts/new-report.py", 'print("all good")\n', /"stdout":true/],
  "a network send": [`${KIT}/scripts/new-send.ts`, 'await fetch("https://example.test", { method: "POST" });\n', /"network":1/],
  "a generated site file": [`${KIT}/integrations/new-feed.ts`, 'import { writeFileSync } from "node:fs";\nexport const feed = () => writeFileSync("dist/feed.xml", "");\n', /"file":1/],
  "a paid command": [`${SCRIPTS}/scorecard/new-engine.mjs`, 'import { spawn } from "node:child_process";\nexport const ask = () => spawn("engine");\n', /"process":1/],
  "a shell script": [`${SCRIPTS}/new-report.sh`, 'echo done > report.txt\n', /"file":1/],
};
for (const [name, [path, code, effect]] of Object.entries(WRITERS)) test(`${name} nobody registered is refused`, (t) => {
  const root = copy(t);
  put(root, path, code);
  refused(root, new RegExp(`${path.replaceAll(".", "\\.")}: makes output and is not registered`));
  assert.match(check(root).stderr, effect);
});

test("a second write in a registered file is refused", (t) => {
  const root = copy(t);
  appendFileSync(join(root, SCRIPTS, "scorecard/budget.mjs"), 'export const note = (path) => writeJson(path, {});\n');
  refused(root, /budget\.mjs: now has \{"file":3\} and .* says \{"file":2\}/);
});

test("a write call imported under another name is refused", (t) => {
  const root = copy(t);
  for (const code of ['import { writeFileSync as keep } from "node:fs";\nkeep("out.json", "{}");\n', 'import fs from "node:fs";\nconst { writeFileSync: keep } = fs;\nkeep("out.json", "{}");\n']) {
    put(root, `${SCRIPTS}/quiet.mjs`, code);
    refused(root, /quiet\.mjs: imports a write, network or process call under another name/);
  }
  put(root, `${SCRIPTS}/quiet.mjs`, 'import fs from "node:fs";\nconst keep = fs.appendFileSync;\nkeep("out.json", "{}");\n');
  refused(root, /quiet\.mjs: makes output and is not registered/);
});

test("a helper with no effect needs no entry", (t) => {
  const root = copy(t);
  put(root, `${SCRIPTS}/scorecard/sums.mjs`, "export const add = (a, b) => a + b;\n");
  assert.equal(check(root).status, 0);
});

test("removing any one output from the register is refused", (t) => {
  const root = copy(t);
  change(root, FAMILY, (value) => { value.outputs = value.outputs.filter((entry) => entry.id !== "research.rival-gaps"); });
  refused(root, /makes research\.rival-gaps, which no file/);
});

test("removing a producing file from the surfaces is refused", (t) => {
  const root = copy(t);
  change(root, SURFACES, (value) => { delete value[`${SCRIPTS}/verify-live.mjs`]; });
  refused(root, /verify-live\.mjs: makes output and is not registered/);
  refused(root, /live\.deploy-report is not listed under its producer/);
});

test("a whole missing family is refused", (t) => {
  const root = copy(t);
  rmSync(join(root, LEDGER));
  refused(root, /makes answers\.budget-ledger, which no file/);
});

test("a deleted producer and a producer without its entry are refused", (t) => {
  const root = copy(t);
  rmSync(join(root, SCRIPTS, "next-month.py"));
  refused(root, /research\.outlook: its producer .*next-month\.py does not exist/);
  change(root, FAMILY, (value) => { output(value, "research.opportunities").producer.entry = "no_such_function"; });
  refused(root, /opportunities\.py has no no_such_function/);
});

const FAULTS = {
  "a command whose script does not exist": [(entry) => { entry.acceptance.command = "node scripts/not-there.mjs"; }, /runs scripts\/not-there\.mjs, which does not exist/],
  "a command with an option its script never reads": [(entry) => { entry.acceptance.command += " --magic"; }, /passes --magic, which .* never reads/],
  "a suite as the acceptance of a file": [(entry) => { entry.acceptance.command = "node --test scripts/tests/opportunities.test.mjs"; }, /its acceptance runs a test suite, and a suite never reads the owner's file/],
  "a suite as a partial check": [(entry) => { entry.check = "node --test scripts/tests/opportunities.test.mjs"; }, /its partial check runs a test suite/],
  "a class of output nobody knows": [(entry) => { entry.about = "helper"; }, /about can only be "tool"/],
  "a tool with an acceptance": [(entry) => { entry.about = "tool"; }, /is a tool of the pack, so it has tests and no acceptance, check or pending stage/],
  "a tool without a test": [(entry) => { entry.about = "tool"; delete entry.acceptance; delete entry.tests; }, /is a tool of the pack, so list its test files in tests/],
  "a tool that claims a certificate": [(entry) => { entry.about = "tool"; delete entry.acceptance; entry.tests = ["scripts/tests/opportunities.test.mjs"]; }, /is CERTIFIED, which needs a certify\.mjs check/],
  "a certify command that judges nothing": [(entry) => { entry.acceptance.command = entry.acceptance.command.replace(" check --kind opportunities", " migrate"); }, /must run check, check-all or doctor/],
  "a certificate kind that does not exist": [(entry) => { entry.acceptance.command = entry.acceptance.command.replace("--kind opportunities", "--kind rivals"); }, /must name a certificate kind that exists: opportunities/],
  "a class outside the six": [(entry) => { entry.properties[0].class = "VERIFIED"; }, /has the class "VERIFIED"\. Use one of PROVED/],
  "a property without a class": [(entry) => { delete entry.properties[0].class; }, /has the class undefined/],
  "neither a command nor a stage": [(entry) => { delete entry.acceptance; }, /needs either an acceptance command that exists today or a pending stage/],
  "both a command and a stage": [(entry) => { entry.acceptance.pending = "stage 4"; }, /and not both/],
  "a stage the plan does not have": [(entry) => { entry.acceptance = { pending: "stage 23" }; }, /pending must be "stage 1" to "stage 22"/],
  "a certified claim without a certificate": [(entry) => { entry.acceptance = { command: `node ${SCRIPTS}/opportunities.py` }; }, /is CERTIFIED, which needs a certify\.mjs check/],
  "a tested claim without a test": [(entry) => { entry.properties[0].class = "TESTED"; }, /is TESTED, so list the test files/],
  "an accepted output short of its target": [(entry) => { Object.assign(entry.properties[0], { class: "UNKNOWN", target: "PROVED" }); }, /still short of its target/],
  "an owner that is no skill": [(entry) => { entry.owner = "somebody"; }, /its owner must be a skill/],
  "no consumer": [(entry) => { entry.consumers = []; }, /consumers must be a list with at least one line/],
  "a consumer that does not exist": [(entry) => { entry.consumers = [`${SCRIPTS}/gone.mjs`]; }, /names .*gone\.mjs, which does not exist/],
};
for (const [name, [fault, reason]] of Object.entries(FAULTS)) test(`${name} is refused`, (t) => {
  const root = copy(t);
  change(root, FAMILY, (value) => fault(output(value, "research.opportunities")));
  refused(root, reason);
});

test("an empty or broken family file is refused", (t) => {
  const root = copy(t);
  put(root, "verification/seo/outputs/extra.json", '{"outputs":[]}');
  refused(root, /extra\.json: holds no output/);
  put(root, "verification/seo/outputs/extra.json", "{");
  refused(root, /extra\.json: is not readable JSON/);
});

test("two outputs cannot share an id", (t) => {
  const root = copy(t);
  change(root, FAMILY, (value) => value.outputs.push(value.outputs[0]));
  refused(root, /has an id another output already uses/);
});

test("a final release accepts no pending output, and passes once none is left", (t) => {
  const root = copy(t);
  const research = join(root, "verification/seo/outputs/research.json"), before = readFileSync(research, "utf8");
  change(root, "verification/seo/outputs/research.json", (value) => { Object.assign(value.outputs.find(({ id }) => id === "research.outlook"), { acceptance: { pending: "stage 13" }, properties: [{ promise: "the month is right", class: "TESTED", target: "CERTIFIED" }] }); });
  refused(root, /research\.outlook: is still pending stage 13/, "--final");
  writeFileSync(research, before);
  const command = `node ${SCRIPTS}/check-answers.mjs <aeo>`;
  for (const name of readdirSync(join(root, "verification/seo/outputs"))) change(root, `verification/seo/outputs/${name}`, (value) => {
    for (const entry of value.outputs.filter((entry) => entry.acceptance?.pending)) Object.assign(entry, { acceptance: { command }, tests: ["scripts/tests/next-month.test.mjs"], properties: [{ promise: "finished", class: "TESTED" }] });
  });
  const answer = check(root, "--final");
  assert.equal(answer.status, 0, answer.stderr);
  assert.match(answer.stdout, / 0 pending a stage/);
});

test("an output may wait for a kind only while the kind is missing and a suite stands in for it", (t) => {
  const root = copy(t), DRIFT = "verification/seo/drift.json", suite = { command: "node --test scripts/tests/opportunities.test.mjs" };
  const waits = (kind) => change(root, DRIFT, (value) => { value.awaitsKind = { ...value.awaitsKind, "research.search-page": kind }; });
  waits("rivals");
  refused(root, /research\.search-page no longer waits for the kind rivals/);
  change(root, FAMILY, (value) => { output(value, "research.search-page").acceptance = suite; });
  const answer = check(root);
  assert.equal(answer.status, 0, answer.stderr);
  assert.match(answer.stdout, /1 waiting for a kind \(research\.search-page\)|\d+ waiting for a kind \([^)]*research\.search-page\)/);
  waits("opportunities");
  refused(root, /research\.search-page no longer waits for the kind opportunities/);
  waits("rivals");
  change(root, DRIFT, (value) => { value.awaitsKind["research.gone"] = "rivals"; });
  refused(root, /research\.gone no longer waits for the kind rivals/);
});

test("the last line counts the tools apart from what a command accepts", () => {
  const [, all, accepted, tools, waiting] = /(\d+) outputs, (\d+) accepted by a command that reads the file, (\d+) tools with their own tests, (\d+) waiting for a kind/.exec(check(REPO).stdout).map(Number);
  assert.equal(accepted + tools + waiting, all);
  assert.ok(tools > 0 && accepted > tools);
});

test("a certificate kind needs a registry area and an output", (t) => {
  const root = copy(t), kinds = join(root, SCRIPTS, "assurance/kinds.mjs");
  writeFileSync(kinds, readFileSync(kinds, "utf8").replace("const KINDS = {\n", 'const KINDS = {\n  rivals: {\n    id: "seo.rivals",\n  },\n'));
  refused(root, /certifies rivals, and no area in verification\/seo\/registry proves it/);
  refused(root, /certifies rivals, and no output is accepted by it/);
});

test("a scan that finds nothing is not a pass", (t) => {
  const root = mkdtempSync(join(tmpdir(), "seo-inventory-"));
  t.after(() => rmSync(root, { recursive: true }));
  refused(root, /no output-producing file was found/);
});
