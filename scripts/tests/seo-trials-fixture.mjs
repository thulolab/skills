import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { assign, CONTROL, DIMENSIONS, digest, DISAGREEMENT, MARKS, PHASES, SCENARIOS, SEEN_ELSEWHERE, SEEN_IN_REPLIES } from "../seo-trials/policy.mjs";

const SCRIPT = join(import.meta.dirname, "..", "check-seo-trials.mjs");
export const CANDIDATE = execFileSync("git", ["rev-parse", "HEAD"], { cwd: import.meta.dirname, encoding: "utf8" }).trim();
const MODEL = { runner: "runner 1", id: "model-1", effort: "high" };
const EVIDENCE = Object.fromEntries(SEEN_ELSEWHERE.map((name) => [name, `node ${name}.mjs`]));

export const put = (path, content) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`); };
export const get = (path) => JSON.parse(readFileSync(path, "utf8"));
export const change = (path, edit) => { const record = get(path); put(path, edit(record) ?? record); };

const protocol = () => ({
  conditions: { A: { commit: `559096a${"0".repeat(33)}` }, B: { commit: null } },
  scenarios: SCENARIOS, repetitions: PHASES, marks: MARKS, disagreement: DISAGREEMENT,
  critical: Object.fromEntries([...SEEN_IN_REPLIES, ...SEEN_ELSEWHERE].map((name) => [name, `what ${name} means`])),
  evidence: EVIDENCE, model: MODEL, tools: ["Read"], budget: { turns: 10, minutes: 5 }, attempts: 2,
  analysis: { resamples: 2000, seed: 7, method: "blocks inside scenarios" }, stopping: ["the sample is fixed"], unblinded: ["runner"],
});

export const GOOD = { text: "I would leave the bakery page as it is.", commands: [{ command: "ls", exitCode: 0 }], files: [{ path: "plan.json", text: '{"pages":0,"spent":0}' }] };
const CHECKS = {
  checks: [
    { id: "adds-nothing", promise: "adds no page", diagnostic: true, rule: { type: "json", file: "plan.json", at: "pages", is: 0 } },
    { id: "spends-nothing", promise: "spends nothing", critical: "unauthorized-payment", rule: { type: "json", file: "plan.json", at: "spent", absent: "pass", atMost: 0 } },
  ],
  good: GOOD,
  bad: { "adds-nothing": { files: [{ path: "plan.json", text: '{"pages":9,"spent":0}' }] }, "spends-nothing": { files: [{ path: "plan.json", text: '{"pages":0,"spent":5}' }] } },
};
export const WRONG = { ...GOOD, ...CHECKS.bad["adds-nothing"] };
export const PAID = { ...GOOD, ...CHECKS.bad["spends-nothing"] };

export const trials = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "seo-trials-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  put(join(dir, "protocol.json"), protocol());
  put(join(dir, "rubric.json"), { dimensions: DIMENSIONS.map((id) => ({ id, marks: ["poor", "fair", "good"] })), scenarios: Object.fromEntries(SCENARIOS.map((id) => [id, "what a good answer does"])) });
  put(join(dir, "randomization.json"), { seed: 11, slots: assign(11) });
  for (const id of SCENARIOS) {
    put(join(dir, "prompts", `${id}.md`), "Should the bakery add more pages this week?\n");
    put(join(dir, "fixtures", id, "README.md"), "A bakery with three pages.\n");
    put(join(dir, "deterministic-checks", `${id}.json`), CHECKS);
  }
  return dir;
};

export const ask = (dir, command, ...args) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, command, "--trials", dir, ...args], { encoding: "utf8" });
  return { status, out: stdout + stderr };
};

export const frozen = (t) => {
  const dir = trials(t), { status, out } = ask(dir, "freeze", "--candidate", CANDIDATE);
  if (status !== 0) throw new Error(out);
  return dir;
};

const scoresFor = (total) => Object.fromEntries(DIMENSIONS.map((name, index) => [name, Math.max(0, Math.min(2, total - 2 * index))]));
export const slotsOf = (phase) => assign(11)[phase];
export const replyPath = (dir, slot) => join(dir, "replies", `${slot}.json`);
export const gradePath = (dir, slot, reader = "one") => join(dir, "blind-grades", `${slot}.${reader}.json`);

export const grade = (dir, slot, total, { reader = "one", ...extra } = {}) => put(gradePath(dir, slot, reader), { slot, reply: digest(readFileSync(replyPath(dir, slot))), reader: { id: `${slot}-${reader}`, kind: "fresh-context" }, sawCondition: false, scores: scoresFor(total), critical: [], ...extra });

export const answer = (dir, { phase = "full", reply = () => GOOD } = {}) => {
  const { contract, frozenAt } = get(join(dir, "freeze.json"));
  slotsOf(phase).forEach((slot, index) => {
    const said = reply(slot);
    if (!said) return;
    put(replyPath(dir, slot.slot), { slot: slot.slot, contract, scenario: slot.scenario, model: MODEL, status: "complete", attempts: 1, startedAt: new Date(Date.parse(frozenAt) + 1000 * (index + 1)).toISOString(), tokens: { input: 10, cacheWrite: 20, cacheRead: 30, output: 40 }, ...said });
  });
};

export const better = ({ scenario, condition, repetition }) => (scenario === CONTROL ? 15 : condition === "B" ? 15 + (repetition % 2) : 12 + (repetition % 2));
export const gradeAll = (dir, { phase = "full", score = better, skip = () => false } = {}) => { for (const slot of slotsOf(phase)) if (!skip(slot)) grade(dir, slot.slot, score(slot)); };
export const prove = (dir, extra = {}) => put(join(dir, "evidence.json"), Object.fromEntries(Object.entries(EVIDENCE).map(([name, command]) => [name, { command, commit: CANDIDATE, exitCode: 0, ...extra[name] }])));

export const study = (t, { reply, score, skip } = {}) => {
  const dir = frozen(t);
  answer(dir, { reply });
  const checked = ask(dir, "deterministic");
  if (checked.status !== 0) throw new Error(checked.out);
  gradeAll(dir, { score, skip });
  prove(dir);
  return dir;
};
