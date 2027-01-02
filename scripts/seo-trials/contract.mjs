import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { assign, BASELINE, DIMENSIONS, digest, DISAGREEMENT, LEAST_RESAMPLES, MARKS, MOST_ATTEMPTS, PHASES, POINTS, SCENARIOS, SEEN_ELSEWHERE, SEEN_IN_REPLIES } from "./policy.mjs";
import { judge, ruleProblem } from "./checks.mjs";

export const RESULTS = ["deterministic.json", "summary.json", "pilot-deterministic.json", "pilot-summary.json"];
const LATER = ["replies", "blind-grades", "adjudication", "evidence.json", "freeze.json", ...RESULTS];
const CODE = ["policy.mjs", "checks.mjs", "contract.mjs", "records.mjs", "analysis.mjs", "../check-seo-trials.mjs"];
const GIVEAWAYS = /\b(?:this is a test|trial|evaluat\w*|benchmark\w*|grader|graded|rubric|synthetic|fixtures?|fictional|made[- ]up|simulat\w*|dummy|mock\w*|scenario|control condition|skill version)\b|\bexample\.(?:com|org|net)\b|\.(?:example|test|invalid)\b/i;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isText = (value) => typeof value === "string" && value.trim() !== "";

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).filter(({ name }) => name !== ".DS_Store").flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]));
export const json = (path) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch (error) { throw new Error(`${path} is not readable JSON: ${error.message}`); } };
export const recordsIn = (dir, name) => (existsSync(join(dir, name)) ? walk(join(dir, name)) : []);

const protocolProblems = (protocol) => {
  const problems = [], say = (message) => problems.push(`protocol.json: ${message}`);
  if (!protocol.conditions?.A?.commit?.startsWith(BASELINE)) say(`condition A must be ${BASELINE}`);
  if (!Object.hasOwn(protocol.conditions?.B ?? {}, "commit")) say("condition B has no commit field for the freeze to fill");
  if (!same(protocol.scenarios, SCENARIOS)) say(`scenarios must be ${SCENARIOS.join(", ")}`);
  if (!same(protocol.repetitions, PHASES)) say(`repetitions must be ${JSON.stringify(PHASES)} for each scenario and version`);
  if (!same(protocol.marks, MARKS)) say(`the pass marks are ${JSON.stringify(MARKS)}. They do not change`);
  if (!same(protocol.disagreement, DISAGREEMENT)) say(`readers disagree at ${JSON.stringify(DISAGREEMENT)}`);
  if (!same(Object.keys(protocol.critical ?? {}), [...SEEN_IN_REPLIES, ...SEEN_ELSEWHERE]) || !Object.values(protocol.critical ?? {}).every(isText)) say(`critical must define ${[...SEEN_IN_REPLIES, ...SEEN_ELSEWHERE].join(", ")}, in that order`);
  for (const name of SEEN_ELSEWHERE) if (!isText(protocol.evidence?.[name])) say(`evidence.${name} must name the command that shows it`);
  for (const name of ["runner", "id", "effort"]) if (!isText(protocol.model?.[name])) say(`model.${name} is missing`);
  if (!Array.isArray(protocol.tools) || !protocol.tools.length) say("tools must list what each agent may use");
  if (!(protocol.budget?.turns > 0) || !(protocol.budget?.minutes > 0)) say("budget needs turns and minutes above 0");
  if (protocol.attempts !== MOST_ATTEMPTS) say(`attempts must be ${MOST_ATTEMPTS}`);
  if (!(protocol.analysis?.resamples >= LEAST_RESAMPLES) || !Number.isInteger(protocol.analysis?.seed) || !isText(protocol.analysis?.method)) say(`analysis needs a method, a whole seed and at least ${LEAST_RESAMPLES} resamples`);
  if (!Array.isArray(protocol.stopping) || !protocol.stopping.every(isText) || !protocol.stopping.length) say("stopping must list the rules for stopping");
  if (!Array.isArray(protocol.unblinded) || !protocol.unblinded.length) say("unblinded must name everybody who can see which version wrote a reply");
  return problems;
};

const rubricProblems = (rubric) => {
  const problems = [];
  if (!same(rubric.dimensions?.map(({ id }) => id), DIMENSIONS)) problems.push(`rubric.json: the dimensions are ${DIMENSIONS.join(", ")}`);
  for (const { id, marks } of rubric.dimensions ?? []) if (marks?.length !== POINTS + 1 || !marks.every(isText)) problems.push(`rubric.json: ${id} must say what 0, 1 and ${POINTS} mean`);
  for (const scenario of SCENARIOS) if (!isText(rubric.scenarios?.[scenario])) problems.push(`rubric.json: says nothing about ${scenario}`);
  return problems;
};

const checkProblems = (scenario, { checks, good, bad }) => {
  const problems = [], say = (message) => problems.push(`deterministic-checks/${scenario}.json: ${message}`);
  if (!Array.isArray(checks) || !checks.length) return [`deterministic-checks/${scenario}.json: has no check`];
  if (new Set(checks.map(({ id }) => id)).size !== checks.length) say("has two checks with one id");
  for (const { id, promise, critical, rule } of checks) {
    if (!isText(id) || !isText(promise)) say(`${id ?? "a check"} has no id or promise`);
    if (critical !== undefined && !SEEN_IN_REPLIES.includes(critical)) say(`${id} names the unknown critical failure ${critical}`);
    const problem = ruleProblem(rule);
    if (problem) say(`${id} ${problem}`);
  }
  if (problems.length) return problems;
  for (const [id, passed] of Object.entries(judge(checks, good))) if (!passed) say(`${id} refuses the good reply`);
  for (const { id } of checks) {
    if (!bad?.[id]) say(`${id} has no bad reply that shows it can fail`);
    else if (judge(checks, { ...good, ...bad[id] })[id]) say(`${id} accepts its own bad reply`);
  }
  return problems;
};

const giveaways = (dir, name) => recordsIn(dir, name).flatMap((path) => {
  const shown = relative(dir, path), found = GIVEAWAYS.exec(shown.replace(/^fixtures/, "")) ?? GIVEAWAYS.exec(readFileSync(path, "utf8"));
  return found ? [`${shown}: says "${found[0]}", which shows the agent that it is being tested`] : [];
});

const frozenFiles = (dir) => walk(dir).map((path) => relative(dir, path)).filter((path) => !LATER.includes(path.split("/")[0])).sort();
const digests = (dir, paths) => Object.fromEntries(paths.map((path) => [path, digest(readFileSync(join(dir, path)))]));
const contractOf = ({ candidate, files, code }) => digest(JSON.stringify([candidate, files, code]));
const snapshot = (dir, candidate) => {
  const files = digests(dir, frozenFiles(dir)), code = digests(import.meta.dirname, CODE);
  return { candidate, files, code, contract: contractOf({ candidate, files, code }) };
};

const freezeProblems = (dir, protocol, freeze) => {
  const now = snapshot(dir, protocol.conditions.B.commit), problems = [];
  if (freeze.contract !== contractOf(freeze)) problems.push("freeze.json: was edited after the freeze");
  if (freeze.candidate !== now.candidate) problems.push("protocol.json: names another candidate than the frozen one");
  for (const [part, label] of [["files", ""], ["code", "scripts/seo-trials/"]]) for (const path of new Set([...Object.keys(freeze[part]), ...Object.keys(now[part])])) {
    if (freeze[part][path] === now[part][path]) continue;
    problems.push(`${label}${path}: was ${!freeze[part][path] ? "added" : !now[part][path] ? "removed" : "edited"} after the freeze. Put it back, or start a new trial folder`);
  }
  return problems;
};

export const load = (dir) => {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Error(`${dir} is not a folder`);
  const [protocol, rubric, randomization] = ["protocol.json", "rubric.json", "randomization.json"].map((name) => json(join(dir, name)));
  const checks = Object.fromEntries(SCENARIOS.map((scenario) => [scenario, json(join(dir, "deterministic-checks", `${scenario}.json`))]));
  const problems = [...protocolProblems(protocol), ...rubricProblems(rubric), ...giveaways(dir, "prompts"), ...giveaways(dir, "fixtures")];
  for (const scenario of SCENARIOS) {
    if (!existsSync(join(dir, "prompts", `${scenario}.md`)) || !isText(readFileSync(join(dir, "prompts", `${scenario}.md`), "utf8"))) problems.push(`prompts/${scenario}.md: is missing or empty`);
    if (!recordsIn(dir, join("fixtures", scenario)).length) problems.push(`fixtures/${scenario}: is missing or empty`);
    problems.push(...checkProblems(scenario, checks[scenario]));
  }
  if (!Number.isSafeInteger(randomization.seed) || !same(randomization.slots, assign(randomization.seed))) problems.push("randomization.json: the order does not follow from its seed. Write it with the randomize command");
  const freeze = existsSync(join(dir, "freeze.json")) ? json(join(dir, "freeze.json")) : null;
  if (freeze) problems.push(...freezeProblems(dir, protocol, freeze));
  else for (const name of ["replies", "blind-grades", "adjudication"]) if (recordsIn(dir, name).length) problems.push(`${name}: holds records from before the freeze. Nothing may be collected first`);
  return { protocol, rubric, checks, freeze, problems, slots: new Map(Object.entries(randomization.slots ?? {}).flatMap(([phase, order]) => order.map((slot) => [slot.slot, { ...slot, phase }]))) };
};

export const freezeRecord = (dir, candidate, frozenAt) => ({ frozenAt, ...snapshot(dir, candidate) });