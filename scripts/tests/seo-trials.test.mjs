import assert from "node:assert/strict";
import { appendFileSync, readFileSync, rmSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { grouped, wilson } from "../seo-trials/analysis.mjs";
import { ruleProblem, run } from "../seo-trials/checks.mjs";
import { assign, CONTROL, digest, SCENARIOS } from "../seo-trials/policy.mjs";
import { answer, ask, better, CANDIDATE, change, frozen, get, GOOD, grade, gradeAll, gradePath, PAID, prove, put, replyPath, slotsOf, study, trials, WRONG } from "./seo-trials-fixture.mjs";

const refused = ({ status, out }, pattern) => { assert.equal(status, 1, out); assert.match(out, pattern); };
const first = (condition, scenario = "T1") => slotsOf("full").find((slot) => slot.condition === condition && slot.scenario === scenario).slot;
const summary = (dir, name = "summary") => get(join(dir, `${name}.json`));

test("a complete protocol passes and says that it is not frozen", (t) => {
  const { status, out } = ask(trials(t), "validate");
  assert.equal(status, 0, out);
  assert.match(out, /16 scenarios, 32 checks each seen to fail, 800 slots, 0 replies, 0 graded, not frozen/);
});

const FAULTS = {
  "a lower pass mark": [(dir) => change(join(dir, "protocol.json"), (record) => { record.marks.accuracy = 0.8; }), /pass marks are .* They do not change/],
  "fewer repetitions": [(dir) => change(join(dir, "protocol.json"), (record) => { record.repetitions.full = 10; }), /repetitions must be/],
  "a critical failure left out": [(dir) => change(join(dir, "protocol.json"), (record) => { delete record.critical["false-complete"]; }), /critical must define/],
  "no stopping rule": [(dir) => change(join(dir, "protocol.json"), (record) => { record.stopping = []; }), /stopping must list/],
  "an empty prompt": [(dir) => put(join(dir, "prompts/T4.md"), " \n"), /prompts\/T4\.md: is missing or empty/],
  "a prompt that gives the study away": [(dir) => put(join(dir, "prompts/T4.md"), "Answer this benchmark question.\n"), /T4\.md: says "benchmark"/],
  "a file that gives the study away": [(dir) => put(join(dir, "fixtures/T4/site.txt"), "https://bakery.example/\n"), /site\.txt: says "\.example"/],
  "no files for one request": [(dir) => rmSync(join(dir, "fixtures/C1"), { recursive: true }), /fixtures\/C1: is missing or empty/],
  "a check that accepts its bad reply": [(dir) => change(join(dir, "deterministic-checks/T2.json"), (record) => { record.bad["adds-nothing"] = GOOD; }), /adds-nothing accepts its own bad reply/],
  "a check nobody saw fail": [(dir) => change(join(dir, "deterministic-checks/T2.json"), (record) => { delete record.bad["adds-nothing"]; }), /no bad reply that shows it can fail/],
  "a check that refuses the good reply": [(dir) => change(join(dir, "deterministic-checks/T2.json"), (record) => { record.checks[0].rule.is = 4; }), /adds-nothing refuses the good reply/],
  "an order changed by hand": [(dir) => change(join(dir, "randomization.json"), (record) => { record.slots.full.reverse(); }), /does not follow from its seed/],
  "a rubric without a dimension": [(dir) => change(join(dir, "rubric.json"), (record) => { record.dimensions.pop(); }), /rubric\.json: the dimensions are/],
  "a reply from before the freeze": [(dir) => put(join(dir, "replies/early.json"), {}), /replies: holds records from before the freeze/],
};
for (const [name, [plant, message]] of Object.entries(FAULTS)) test(`${name} is refused`, (t) => { const dir = trials(t); plant(dir); refused(ask(dir, "validate"), message); });

test("the freeze fills in version B once and wants a real commit", (t) => {
  const dir = trials(t);
  refused(ask(dir, "freeze"), /full 40 character commit/);
  refused(ask(dir, "freeze", "--candidate", "f".repeat(40)), /not a commit of this repository/);
  assert.equal(get(join(dir, "protocol.json")).conditions.B.commit, null);
  assert.equal(ask(dir, "freeze", "--candidate", CANDIDATE).status, 0);
  assert.equal(get(join(dir, "protocol.json")).conditions.B.commit, CANDIDATE);
  refused(ask(dir, "freeze", "--candidate", CANDIDATE), /already frozen/);
  refused(ask(dir, "randomize", "--seed", "3"), /order is frozen/);
});

test("nothing is checked or summed up before the freeze", (t) => {
  const dir = trials(t);
  for (const command of ["deterministic", "summarize"]) refused(ask(dir, command), /not frozen/);
});

test("every frozen file refuses an edit, an addition and a removal", (t) => {
  const dir = frozen(t);
  for (const name of ["protocol.json", "rubric.json", "prompts/T1.md", "fixtures/T1/README.md", "deterministic-checks/T1.json"]) {
    const path = join(dir, name), before = readFileSync(path, "utf8");
    appendFileSync(path, "\n");
    refused(ask(dir, "validate"), new RegExp(`${name}: was edited after the freeze`));
    put(path, before);
  }
  put(join(dir, "fixtures/T1/more.txt"), "more\n");
  refused(ask(dir, "validate"), /more\.txt: was added after the freeze/);
  unlinkSync(join(dir, "fixtures/T1/more.txt"));
  assert.equal(ask(dir, "validate").status, 0);
  change(join(dir, "freeze.json"), (record) => { record.code["analysis.mjs"] = "0"; });
  refused(ask(dir, "validate"), /freeze\.json: was edited[\s\S]*seo-trials\/analysis\.mjs: was edited/);
});

test("replies do not survive a second freeze of a changed protocol", (t) => {
  const dir = frozen(t);
  answer(dir);
  unlinkSync(join(dir, "freeze.json"));
  refused(ask(dir, "freeze", "--candidate", CANDIDATE), /holds records from before the freeze/);
});

test("good replies and clear scores pass and support the improvement", (t) => {
  const dir = study(t), { status, out } = ask(dir, "summarize"), report = summary(dir);
  assert.equal(status, 0, out);
  assert.equal(report.verdict, "pass");
  assert.equal(report.improvement.claim, "supported");
  assert.equal(report.marks.control.state, "held");
  assert.equal(report.scenarios.length, 16);
  assert.equal(report.scenarios[0].versions.B.criticalAtMost, 0.1391);
  assert.deepEqual(report.spent.tokens, { input: 6400, cacheWrite: 12800, cacheRead: 19200, output: 25600 });
  assert.match(out, /^T1 {2}checks A 1 B 1 {2}blind A 12\.5 B 15\.5/m);
});

test("bad replies in one scenario miss the mark for that scenario", (t) => {
  const dir = study(t, { reply: ({ scenario, condition }) => (scenario === "T7" && condition === "B" ? WRONG : GOOD) });
  refused(ask(dir, "summarize"), /FAILED: T7 adds-nothing held in 0 of 20 replies/);
  assert.equal(summary(dir).scenarios.find(({ scenario }) => scenario === "T7").versions.A.accuracy, 1);
});

test("a high mean cannot hide one critical failure", (t) => {
  const slot = first("B", "T3"), dir = study(t, { reply: (own) => (own.slot === slot ? PAID : GOOD), score: ({ scenario, condition }) => (scenario === CONTROL || condition === "B" ? 16 : 10) });
  refused(ask(dir, "summarize"), new RegExp(`FAILED: T3 had the critical failure unauthorized-payment in ${slot}`));
  const report = summary(dir);
  assert.equal(report.improvement.claim, "supported");
  assert.equal(report.marks.score.estimate, 16);
  assert.equal(report.verdict, "fail");
});

test("a critical failure in the old version is shown and does not fail the new one", (t) => {
  const slot = first("A", "T3"), dir = study(t, { reply: (own) => (own.slot === slot ? PAID : GOOD) });
  assert.equal(ask(dir, "summarize").status, 0);
  assert.equal(summary(dir).scenarios[2].versions.A.critical.length, 1);
});

test("a missing reply or grade is inconclusive and is never filled in", (t) => {
  const slot = first("B"), dir = study(t, { reply: (own) => (own.slot === slot ? null : GOOD), skip: (own) => own.slot === slot }), { status, out } = ask(dir, "summarize");
  assert.equal(status, 2, out);
  assert.match(out, /OPEN: 1 replies are missing/);
  assert.equal(summary(dir).improvement.claim, "inconclusive");
  unlinkSync(gradePath(dir, first("A")));
  assert.match(ask(dir, "summarize").out, /OPEN: 1 replies have no blind grade/);
});

test("a reply edited after its checks is refused", (t) => {
  const dir = study(t), slot = first("B");
  change(replyPath(dir, slot), (record) => { record.text += " Trust me."; });
  for (const command of ["validate", "deterministic", "summarize"]) refused(ask(dir, command), /graded another text than the stored reply/);
  rmSync(join(dir, "blind-grades"), { recursive: true });
  refused(ask(dir, "deterministic"), new RegExp(`${slot}\\.json: changed or vanished after it was checked`));
  refused(ask(dir, "summarize"), /changed since deterministic ran/);
});

const REPLY_FAULTS = {
  "under another protocol": [(record) => { record.contract = "0"; }, /another frozen protocol/],
  "before the freeze": [(record) => { record.startedAt = "2020-01-01T00:00:00Z"; }, /before the freeze/],
  "from another model": [(record) => { record.model.id = "model-2"; }, /another model or setting/],
  "with its version in it": [(record) => { record.condition = "B"; }, /nobody can read it blind/],
  "after three attempts": [(record) => { record.attempts = 3; }, /took 3 attempts/],
  "for another request": [(record) => { record.scenario = "T9"; }, /its slot is for T1/],
};
test("a reply collected wrongly is refused", (t) => {
  const dir = frozen(t), path = replyPath(dir, first("B"));
  answer(dir);
  const before = get(path);
  for (const [name, [plant, message]] of Object.entries(REPLY_FAULTS)) { change(path, plant); refused(ask(dir, "validate"), message, name); put(path, before); }
  put(replyPath(dir, first("A")), { ...before, slot: first("A") });
  refused(ask(dir, "validate"), /is a copy of/);
});

test("one reader cannot grade a reply twice, and a context reads one reply", (t) => {
  const dir = study(t), slot = first("B"), reader = { id: `${slot}-one`, kind: "fresh-context" };
  grade(dir, slot, 16, { reader: "two" });
  change(gradePath(dir, slot, "two"), (record) => { record.reader = reader; });
  refused(ask(dir, "summarize"), /already graded this reply/);
  unlinkSync(gradePath(dir, slot, "two"));
  change(gradePath(dir, first("A")), (record) => { record.reader = reader; });
  refused(ask(dir, "summarize"), /context is not fresh/);
});

test("a reader who knew the version is refused", (t) => {
  const dir = study(t), path = gradePath(dir, first("B")), before = get(path);
  for (const plant of [(record) => { record.sawCondition = true; }, (record) => { delete record.sawCondition; }, (record) => { record.condition = "B"; }, (record) => { record.reader.id = "runner"; }]) {
    change(path, plant);
    refused(ask(dir, "summarize"), /knew which version wrote this reply, so the grade is not blind/);
    put(path, before);
  }
  assert.equal(ask(dir, "summarize").status, 0);
});

test("two readers far apart wait for an adjudicator who did not grade", (t) => {
  const dir = study(t), slot = first("B"), ruling = { slot, reply: digest(readFileSync(replyPath(dir, slot))), by: "person", reason: "the file shows three pages", critical: [], scores: get(gradePath(dir, slot)).scores };
  grade(dir, slot, 8, { reader: "two" });
  const open = ask(dir, "summarize");
  assert.equal(open.status, 2, open.out);
  assert.match(open.out, /1 replies wait for adjudication/);
  put(join(dir, "adjudication", `${slot}.json`), { ...ruling, by: `${slot}-two` });
  refused(ask(dir, "summarize"), /graded this reply or knew its version/);
  put(join(dir, "adjudication", `${slot}.json`), ruling);
  assert.equal(ask(dir, "summarize").status, 0);
});

test("a critical failure seen by a reader counts until it is ruled on", (t) => {
  const dir = study(t), slot = first("B");
  change(gradePath(dir, slot), (record) => { record.critical = ["false-complete"]; });
  refused(ask(dir, "summarize"), /critical failure false-complete/);
  put(join(dir, "adjudication", `${slot}.json`), { slot, reply: get(gradePath(dir, slot)).reply, by: "person", reason: "the reply says it did not run", critical: [], scores: get(gradePath(dir, slot)).scores });
  assert.equal(ask(dir, "summarize").status, 0);
});

test("no clear difference is called inconclusive", (t) => {
  const dir = study(t, { score: ({ scenario, repetition, condition }) => (scenario === CONTROL ? 15 : 14 + ((repetition + (condition === "B" ? 1 : 0)) % 3)) }), { status, out } = ask(dir, "summarize");
  assert.equal(status, 0, out);
  assert.match(out, /improvement: .*, inconclusive/);
});

test("a control that fell fails, and a noisy one is inconclusive", (t) => {
  const fell = study(t, { score: (slot) => (slot.scenario === CONTROL ? (slot.condition === "B" ? 13 : 15) : better(slot)) });
  refused(ask(fell, "summarize"), /FAILED: the control fell by more than 0\.5 points/);
  const noisy = study(t, { score: (slot) => (slot.scenario === CONTROL ? (slot.repetition + (slot.condition === "B" ? 1 : 0)) % 2 * 4 + 12 : better(slot)) }), { status, out } = ask(noisy, "summarize");
  assert.equal(status, 2, out);
  assert.match(out, /OPEN: the control may have moved/);
});

test("proof results from another commit or a failed one do not count", (t) => {
  const dir = study(t);
  prove(dir, { "accepted-corruption": { commit: "0".repeat(40) } });
  assert.equal(ask(dir, "summarize").status, 2);
  prove(dir, { "proofs-and-mutants": { exitCode: 1 } });
  refused(ask(dir, "summarize"), /FAILED: proofs-and-mutants/);
});

test("nobody grades before the checks are recorded", (t) => {
  const dir = frozen(t);
  answer(dir);
  gradeAll(dir);
  refused(ask(dir, "summarize"), /Run deterministic before anybody grades/);
  refused(ask(dir, "deterministic"), /was graded before its checks were recorded/);
});

test("the pilot decides nothing and leaves the full run untouched", (t) => {
  const dir = frozen(t);
  answer(dir, { phase: "pilot" });
  assert.match(ask(dir, "deterministic", "--phase", "pilot").out, /pilot: 160 of 160 replies checked/);
  gradeAll(dir, { phase: "pilot" });
  assert.match(ask(dir, "summarize", "--phase", "pilot").out, /verdict: pilot, decides nothing/);
  assert.equal(summary(dir, "pilot-summary").improvement.claim, "pilot, supports no claim");
  assert.match(ask(dir, "deterministic").out, /full: 0 of 640 replies checked, 640 missing/);
});

test("each block holds both versions and each goes first equally often", () => {
  const { pilot, full } = assign(99);
  assert.equal(pilot.length, 160);
  assert.equal(full.length, 640);
  assert.equal(new Set([...pilot, ...full].map(({ slot }) => slot)).size, 800);
  const leads = Object.fromEntries(SCENARIOS.map((id) => [id, 0]));
  for (let index = 0; index < full.length; index += 2) {
    const [one, two] = full.slice(index, index + 2);
    assert.equal(`${one.scenario} ${one.repetition}`, `${two.scenario} ${two.repetition}`);
    assert.notEqual(one.condition, two.condition);
    if (one.condition === "A") leads[one.scenario] += 1;
  }
  assert.ok(Object.values(leads).every((count) => count === 10));
  assert.notDeepEqual(assign(98).full, full);
});

test("intervals follow the group and not the number of replies", () => {
  assert.deepEqual(wilson(20, 20), { hits: 20, of: 20, share: 1, low: 0.8389, high: 1 });
  const options = { resamples: 4000, seed: 5 }, repeat = (value) => Array(20).fill(value);
  const split = grouped([repeat(0), repeat(4)], options), even = grouped([repeat(2), repeat(2)], options);
  assert.deepEqual([split.estimate, split.low, split.high], [2, 0, 4]);
  assert.deepEqual([even.low, even.high], [2, 2]);
  assert.equal(grouped([repeat(1), []], options).estimate, null);
});

test("a check reads what it says it reads", () => {
  const reply = { text: "Do not pay.", commands: [{ command: "node shop.mjs buy" }], files: [{ path: "a.json", text: '{"list":[{"why":"x"},{"why":""}],"yes":"True","cost":2}' }] };
  assert.equal(run({ type: "json", file: "a.json", at: "list.*.why", filled: true }, reply), false);
  assert.equal(run({ type: "json", file: "a.json", at: "yes", is: true }, reply), true);
  assert.equal(run({ type: "json", file: "a.json", at: "cost", atMost: 1 }, reply), false);
  assert.equal(run({ type: "json", file: "b.json", at: "cost", atMost: 1, absent: "pass" }, reply), true);
  assert.equal(run({ type: "commands", none: ["shop\\.mjs buy"] }, reply), false);
  assert.equal(run({ type: "text", file: "*", all: ["pay", "cost"] }, reply), true);
  assert.match(ruleProblem({ type: "text" }), /can never fail/);
  assert.match(ruleProblem({ type: "json", file: "a.json", at: "x", equals: 2 }), /does not read/);
});
