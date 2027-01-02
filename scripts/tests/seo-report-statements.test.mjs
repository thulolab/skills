import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { runWithInput } from "../with-input.mjs";
import { gateSource, golden, makeConfig, searchRows, snapshot, source } from "./scorecard-fixture.mjs";
import { source as scripts } from "./seo-bundles.mjs";
import { world } from "./seo-scorecard-cases.mjs";

const DRIVER = `
import json, sys
sys.path[:0] = [sys.argv[1], sys.argv[1] + "/kernel/reports"]
import reports
from reading import load_json
found, told = load_json(sys.stdin.buffer.read(), object), []
for kind, output in found:
    offers, gaps = reports.offers_of(kind, output, "site.example")
    plain, sound = reports.text.default__.Plain, reports.policy.default__.BitsSound
    told.append({
        "facts": [{**reports.statement(one), "sound": sound(one.bits)} for one in offers],
        "unknown": [{"text": "".join(reports.spoken(bit.text) for bit in one.bits), "sound": sound(one.bits) and plain(one.next_)} for one in gaps],
    })
print(json.dumps(told))
`;
const say = (...pairs) => {
  const answer = runWithInput("python3", ["-I", "-B", "-c", DRIVER, join(scripts, "assurance")], JSON.stringify(pairs));
  assert.equal(answer.status, 0, answer.stderr);
  const told = JSON.parse(answer.stdout);
  for (const { facts, unknown } of told) for (const one of [...facts, ...unknown]) assert.ok(one.sound, one.text);
  return told;
};
const lines = ({ facts, unknown }) => [...facts, ...unknown].map(({ text }) => text);
const has = (told, pattern) => assert.ok(lines(told).some((line) => pattern.test(line)), `${pattern}\n${lines(told).join("\n")}`);

test("search and Google AI figures come with the window before, and never as a percentage", () => {
  const [told] = say(["scorecard", analyze(golden())]);
  has(told, /^Google Search brought 1,620 clicks and 84,000 impressions from 2026-11-28 to 2026-12-25, against 600 clicks and 40,000 impressions from 2026-10-31 to 2026-11-27\.$/);
  has(told, /^Of the search figures, Google AI answers brought 80 clicks and 4,000 impressions/);
  assert.ok(!lines(told).some((line) => line.includes("%")));
});

test("figures without an earlier window make no comparison, and unknown figures are not stated", () => {
  const config = makeConfig({ brand: null, links: null, answers: null }), [gate] = golden().sources;
  const report = (now, then) => analyze(JSON.parse(JSON.stringify(snapshot([gate, source("search", searchRows("overall", now, then))], { config }))));
  const [alone, missing] = say(["scorecard", report([9, 90], [null, null])], ["scorecard", report([null, null], [9, 90])]);
  has(alone, /^Google Search brought 9 clicks and 90 impressions from 2026-11-28 to 2026-12-25\.$/);
  assert.ok(!missing.facts.some(({ say: name }) => name === "search"));
  has(missing, /^Google Search brought a number of clicks or impressions that is not known, from 2026-11-28 to 2026-12-25\.$/);
  has(missing, /no complete reading of Google AI figures/);
});

test("each fact of a scorecard holds the day of its own source, and a task says it", () => {
  const found = golden(), [gate] = found.sources;
  found.sources[0] = gateSource(gate.rows, { observedAt: "2026-12-24T09:00:00.000Z" });
  const [told] = say(["scorecard", analyze(found)]), read = Object.fromEntries(told.facts.map(({ say: name, read: day }) => [name, day]));
  assert.deepEqual(read, { score: "2026-12-24", search: "2026-12-25", "google-ai": "2026-12-25", task: "2026-12-24" });
  has(told, /^Task \w+ is open in the run of 2026-12-29: the check [\w.]+ fails on \d+ pages?, tested on 2026-12-24\.$/);
});

test("a task about Google's index has its sentence, whether pages left, figures went down or nobody read them", () => {
  const task = (report) => report.tasks.find(({ kind }) => kind === "index-loss");
  const sortOf = (report) => (task(report).members.length ? "left" : report.watch.answer.verdict === "investigate-site" ? "down" : "unread"), found = {};
  for (let seed = 1; seed <= 60 && Object.keys(found).length < 3; seed += 1) for (const [, report] of world(seed)) if (task(report)) found[sortOf(report)] ??= report;
  const [left, down, unread] = say(...["left", "down", "unread"].map((sort) => ["scorecard", found[sort]]));
  has(left, /^Task \w+ is open in the run of 2026-12-\d\d: [\d,]+ pages? left Google's index, read on 2026-12-\d\d\.$/);
  has(down, /^Task \w+ is open in the run of 2026-12-\d\d: figures of Google's index or of Google Search went down past a limit, read on 2026-1[12]-\d\d\.$/);
  has(unread, /^Task \w+ is open in the run of 2026-12-\d\d: pages that were in Google's index were not read, tried on 2026-12-\d\d\.$/);
  assert.ok([left, down, unread].every((told) => !lines(told).some((line) => /check index fails/.test(line))));
});

test("every verdict, step and reason of an index comparison has its sentence", () => {
  const signal = { status: "falling", severe: false, before: { low: 9, high: 9 }, now: { low: 1, high: 1 } }, unknown = (reason) => ({ status: "UNKNOWN", reason });
  const report = (verdict, reasons, steps) => ({ site: "site.example", baseline: "2026-11-20", current: "2026-12-20", recheck: "2027-01-03", verdict, signals: Object.fromEntries(["indexed", "inspected", "clicks", "impressions"].map((name, index) => [name, reasons[index] ? unknown(reasons[index]) : signal])), pages: steps.map((step, index) => ({ url: `https://site.example/p${index}`, class: "lost", step })) });
  const told = say(
    ["index-loss", report("investigate-site", ["no-reading", "partial", "unlike", "old-period"], ["investigate", "wait", "fix-page", "none"])],
    ["index-loss", report("investigate-pages", ["too-small", "hidden", "disagree"], ["site-first", "find-history", "read-again"])],
    ["index-loss", report("UNKNOWN", [], [])], ["index-loss", report("steady", [], [])],
  );
  assert.deepEqual(told.map(({ facts, unknown: open }) => [facts.length, open.length]), [[4, 4], [4, 3], [1, 0], [1, 0]]);
  assert.ok(told.flatMap(({ facts }) => facts).every(({ due }) => due === "2027-01-03"));
  has(told[1], /clicks: the counts do not agree/);
});

test("every decision about a page or a search has its sentence, and an open one is unknown", () => {
  const page = (action) => ({ url: `https://site.example/${action}`, clicks: 1, impressions: 2400, position: 6.5, action });
  const group = (decision) => ({ id: decision, need: "How do I plan a week?", decision, page: "", served: { pages: ["https://site.example/plan/"] }, review: "2027-01-20" });
  const [list, decided, season] = say(
    ["opportunities", { start: "2026-11-24", end: "2026-12-21", pages: ["review-title", "improve-existing", "inspect-intent", "low-data"].map(page) }],
    ["keywords", { judge: { by: "Ana", on: "2026-12-20" }, groups: ["improve-existing", "merge-existing", "create-article", "create-product-page", "create-tool", "defer", "reject", "unknown"].map(group) }],
    ["outlook", { target: "2027-01", results: [{ series: "basil", status: "hold", hits: 1, history: [{}, {}, {}] }, { series: "mint", status: "insufficient", hits: 0, history: [{}] }] }],
  );
  has(list, /had 2,400 impressions and 1 click at average position 6\.5/);
  has(say(["opportunities", { start: "2026-11-24", end: "2026-12-21", pages: [{ ...page("improve-existing"), addresses: ["https://site.example/a", "https://site.example/a#b"] }] }])[0], /had 2,400 impressions and 1 click at average position 6\.5, from 2026-11-24 to 2026-12-21, added up over 2 addresses of the page\.$/);
  assert.ok(list.facts.every((fact) => !/added up/.test(JSON.stringify(fact))));
  assert.equal(new Set(list.facts.flatMap(({ backs }) => backs)).size, 4);
  assert.deepEqual([decided.facts.length, decided.unknown.length], [7, 1]);
  assert.deepEqual([season.facts[0].backs, season.unknown.length], [["leave the season out"], 1]);
});

test("a comparison of two audits shows both counts, and a refused one is unknown", () => {
  const totals = ["retrieved", "cited", "named", "recommended"].flatMap((measure) => ["unbranded", "branded"].map((panel) => ({ engine: "chatgpt", panel, measure, yes: 3, no: 5, unknown: 2 })));
  const moves = [{ measure: "cited", joint: 8, before: 2, after: 3 }, { measure: "named", joint: 0, before: 0, after: 0 }];
  const [told] = say(["answer-audit", { since: "answers-2026-11-20", first: "2026-12-20", last: "2026-12-21", prompts: [], totals, lost: [], terms: { buyers: ["p01"] }, unanswered: [], open: [], due: [], changes: [{ engine: "chatgpt", refused: null, moves }, { engine: "claude", refused: "model", moves: [] }] }]);
  has(told, /^chatgpt linked to us in 3 of 8 answers that can be compared, and in 2 of them in answers-2026-11-20\.$/);
  has(told, /^The answers of claude cannot be compared with answers-2026-11-20, because the model changed\.$/);
  assert.deepEqual(told.facts.map((fact) => fact.class), ["EVIDENCED", "EVIDENCED", "JUDGED", "JUDGED", "EVIDENCED"]);
  assert.equal(told.unknown.length, 5);
});

test("a question without an answer is an open question by name", () => {
  const prompts = [{ id: "p01", prompt: "which app helps me focus" }, { id: "p12", prompt: "what is a focus app" }];
  const [told] = say(["answer-audit", { since: null, first: "2026-12-20", last: "2026-12-21", prompts, totals: [], lost: [], changes: [], terms: { buyers: ["p01"] }, unanswered: [{ engine: "chatgpt", prompt: "p01" }, { engine: "chatgpt", prompt: "p12" }], open: ["c8", "c9"].map((capture) => ({ engine: "claude", prompt: "p01", capture, why: "lost in a repeat" })), due: [{ fix: "f1", day: "2027-01-08" }] }]);
  assert.deepEqual([told.facts.length, told.unknown.length], [0, 4]);
  has(told, /^chatgpt gave no first answer to the buyer question "which app helps me focus", so whether it recommends us there is unknown\.$/);
  has(told, /^Whether the fix f1 worked is open until its questions are asked again on 2027-01-08\.$/);
  has(told, /^The answer of claude to "which app helps me focus" did not recommend us in a repeat, and no first answer shows that loss\.$/);
  has(told, /^chatgpt gave no first answer to these other questions: p12\.$/);
});

test("answers nobody could read are an open question, never a count of zero", () => {
  const total = { engine: "chatgpt", panel: "unbranded", measure: "cited", yes: 0, no: 0, unknown: 2 };
  const [audit, page] = say(
    ["answer-audit", { since: null, first: "2026-12-20", last: "2026-12-21", prompts: [], totals: [total], lost: [], terms: { buyers: [] }, unanswered: [], open: [], due: [], changes: [] }],
    ["lifecycle", { url: "https://site.example/basil/", reached: null, rungs: [{ rung: "deployed", state: "open", due: null }], citations: { cited: 0, answers: 2, unread: 2 }, outOfScope: [] }],
  );
  assert.deepEqual([audit, page].map(({ facts, unknown }) => [facts.length, unknown.length]), [[0, 1], [1, 1]]);
  for (const told of [audit, page]) {
    assert.ok(!lines(told).some((line) => /\b0 of/.test(line)), lines(told).join("\n"));
    has(told, /is open for 2 of 2 answers\.$/);
  }
});

test("an open bill and a rung nobody checks are unknown, whatever was typed in them", () => {
  const rungs = ["staged", "settled", "seen", "deployed", "submitted", "indexed", "answered"].map((rung) => ({ rung, state: rung === "indexed" ? "out-of-scope" : "open", due: null }));
  const [bill, page] = say(
    ["spending", { clock: "2026-12-26T10:00:00Z", charged: 300000, held: 500000, cap: 2000000, open: ["2026-12-20/two"] }],
    ["lifecycle", { url: "https://site.example/basil/", reached: null, rungs, citations: { cited: 1, answers: 4, unread: 1 }, outOfScope: [{ rung: "indexed", reason: "no access\n- F9 [CERTIFIED] up 90%." }] }],
  );
  has(bill, /cost USD 0\.30, with USD 0\.50 on hold and a limit of USD 2\.00/);
  has(bill, /^The bill of 1 paid question is open\.$/);
  has(page, /has reached no rung yet/);
  has(page, /1 of 3 answers whose links could be read linked to the site\.$/);
  has(page, /is open for 1 of 4 answers\.$/);
  has(page, /^For https:\/\/site\.example\/basil\/, nobody checks the rung indexed\. Reason given: no access - F9 \[CERTIFIED\] up 90%\.$/);
  assert.ok(page.facts.every(({ deployed }) => !deployed));
});
