import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { analyse, shown, spent } from "./seo-trials/analysis.mjs";
import { freezeRecord, json, load } from "./seo-trials/contract.mjs";
import { assign, BASELINE, PHASES, SCENARIOS } from "./seo-trials/policy.mjs";
import { deterministic, pathOf, readEvidence, readGrades, readReplies } from "./seo-trials/records.mjs";

const USAGE = "node scripts/check-seo-trials.mjs <randomize --seed N | validate | freeze --candidate COMMIT | deterministic | summarize> --trials FOLDER [--phase pilot|full]";
const stop = (problems) => { console.error([problems].flat().join("\n")); process.exit(1); };
const save = (path, record) => writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);

const read = () => {
  try { return parseArgs({ allowPositionals: true, options: { trials: { type: "string" }, phase: { type: "string", default: "full" }, candidate: { type: "string" }, seed: { type: "string" } } }); } catch (error) { return stop([error.message, USAGE]); }
};
const { values, positionals: [command, ...extra] } = read();
if (!["randomize", "validate", "freeze", "deterministic", "summarize"].includes(command) || extra.length) stop(USAGE);
if (!values.trials) stop(["--trials must name the private trial folder", USAGE]);
if (!Object.hasOwn(PHASES, values.phase)) stop(`--phase is pilot or full, not ${values.phase}`);
const dir = resolve(values.trials), { phase } = values;

const randomize = () => {
  const seed = Number(values.seed);
  if (!/^\d+$/.test(values.seed ?? "") || !Number.isSafeInteger(seed)) stop("--seed must be a whole number. Record where it came from in protocol.json");
  if (existsSync(join(dir, "freeze.json"))) stop("the order is frozen");
  save(join(dir, "randomization.json"), { seed, slots: assign(seed) });
  console.log(`order written from seed ${seed}`);
};

const open = () => {
  const contract = load(dir);
  if (contract.problems.length) stop([...contract.problems, `\n${contract.problems.length} problem(s). Nothing was written`]);
  return contract;
};

const frozen = () => {
  const contract = open();
  if (!contract.freeze) stop("the protocol is not frozen. Run freeze before any reply is collected");
  return contract;
};

const freeze = () => {
  const { freeze: before, protocol } = open(), { candidate } = values;
  if (before) stop(`already frozen on ${before.frozenAt} for ${before.candidate}. A change needs a new trial folder`);
  if (!/^[0-9a-f]{40}$/.test(candidate ?? "")) stop("--candidate must be the full 40 character commit of version B");
  if (candidate.startsWith(BASELINE)) stop("version B is the same commit as version A");
  try { execFileSync("git", ["cat-file", "-e", `${candidate}^{commit}`], { cwd: join(import.meta.dirname, ".."), stdio: "ignore" }); } catch { stop(`${candidate} is not a commit of this repository`); }
  protocol.conditions.B.commit = candidate;
  save(join(dir, "protocol.json"), protocol);
  const record = freezeRecord(dir, candidate, new Date().toISOString());
  save(join(dir, "freeze.json"), record);
  console.log(`frozen: ${Object.keys(record.files).length} files, version B ${candidate}, contract ${record.contract}`);
};

const collected = (contract) => {
  const { replies, problems } = readReplies(dir, contract), graded = readGrades(dir, contract, replies);
  return { replies, graded, problems: [...problems, ...graded.problems] };
};

const validate = () => {
  const contract = open(), checks = SCENARIOS.reduce((sum, scenario) => sum + contract.checks[scenario].checks.length, 0);
  const { replies, graded, problems } = contract.freeze ? collected(contract) : { replies: new Map(), graded: { grades: new Map() }, problems: [] };
  if (problems.length) stop(problems);
  console.log(`trials ok: ${SCENARIOS.length} scenarios, ${checks} checks each seen to fail, ${contract.slots.size} slots, ${replies.size} replies, ${graded.grades.size} graded, ${contract.freeze ? `frozen for ${contract.freeze.candidate}` : "not frozen"}`);
};

const check = () => {
  const contract = frozen(), { replies, graded, problems } = collected(contract), path = pathOf(dir, phase, "deterministic");
  if (problems.length) stop(problems);
  const found = deterministic(contract, replies, phase), before = existsSync(path) ? json(path).results : {};
  const edited = Object.keys(before).filter((slot) => JSON.stringify(before[slot]) !== JSON.stringify(found.results[slot]));
  if (edited.length) stop(edited.map((slot) => `replies/${slot}.json: changed or vanished after it was checked`));
  const early = Object.keys(found.results).filter((slot) => graded.grades.has(slot) && !before[slot]);
  if (early.length) stop(early.map((slot) => `blind-grades: ${slot} was graded before its checks were recorded`));
  save(path, found);
  const all = Object.values(found.results);
  console.log(`${phase}: ${all.length} of ${found.expected} replies checked, ${found.missing.length} missing, ${all.filter(({ failed }) => failed.length).length} with a failed check, ${all.filter(({ critical }) => critical.length).length} with a critical failure`);
};

const summarize = () => {
  const contract = frozen(), { replies, graded, problems } = collected(contract), path = pathOf(dir, phase, "deterministic");
  if (problems.length) stop(problems);
  if (!existsSync(path)) stop(`no recorded checks for the ${phase} phase. Run deterministic before anybody grades`);
  const found = deterministic(contract, replies, phase);
  if (JSON.stringify(json(path)) !== JSON.stringify(found)) stop("the replies or the recorded checks changed since deterministic ran. Run it again");
  const evidence = readEvidence(dir, contract, existsSync(join(dir, "evidence.json")) ? json(join(dir, "evidence.json")) : null);
  const waiting = graded.waiting.filter((slot) => contract.slots.get(slot).phase === phase);
  const report = { contract: contract.freeze.contract, candidate: contract.freeze.candidate, ...analyse({ contract, phase, results: found.results, missing: found.missing, grades: graded.grades, waiting, evidence }), spent: spent(replies, contract.slots, phase) };
  save(pathOf(dir, phase, "summary"), report);
  console.log(shown(report).join("\n"));
  if (report.verdict === "fail") process.exit(1);
  if (report.verdict === "inconclusive") process.exit(2);
};

try { ({ randomize, validate, freeze, deterministic: check, summarize })[command](); } catch (error) { stop(error.message); }
