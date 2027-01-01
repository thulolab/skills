import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { compareAudits } from "../../skills/growth/thulolab-seo/scripts/scorecard/answers.mjs";
import { fixesOf, review } from "../../skills/growth/thulolab-seo/scripts/scorecard/answers-read.mjs";
import { exitCode } from "../../skills/growth/thulolab-seo/scripts/scorecard/commands.mjs";
import { envelope, POLICY } from "../../skills/growth/thulolab-seo/scripts/scorecard/contract.mjs";
import { answerRows, gateSource, goldenGate, makeConfig, mark, NOW, prompts, snapshot } from "./scorecard-fixture.mjs";

test("another model behind the same name is not compared, and two audits without a model are named as such", () => {
  const list = prompts(4, 0), marks = () => mark("yes", "yes", "no", "no"), by = (model, audit) => { const rows = answerRows(marks, { list, audit }); rows.captures.forEach((c) => { c.model = model; }); return rows; };
  const then = by("sonnet-a", "2026-11-20");
  assert.match(compareAudits(by("sonnet-b", "2026-12-20"), then, "chatgpt").reason, /the model changed from sonnet-a to sonnet-b/);
  assert.equal(compareAudits(by("sonnet-a", "2026-12-20"), then, "chatgpt").model, "sonnet-a");
  const silent = compareAudits(by(null, "2026-12-20"), by(null, "2026-11-20"), "chatgpt");
  assert.deepEqual([silent.reason, silent.model], [null, null]);
  assert.equal("model" in compareAudits(by("sonnet-b", "2026-12-20"), then, "chatgpt", 1), false);
});

test("audits are compared by every model their answers show, as the answer certificate does", () => {
  const list = prompts(4, 0), made = (audit, model, change = () => {}) => { const rows = answerRows(() => mark("yes", "yes", "no", "no"), { list, audit }); rows.captures.forEach((c) => { c.model = model; }); change(rows); return rows; };
  const then = made("2026-11-20", "sonnet-a"), why = (now, before = then, policy) => compareAudits(now, before, "chatgpt", policy).reason;
  assert.match(why(made("2026-12-20", null)), /the model changed from sonnet-a to one nobody recorded/);
  assert.match(why(made("2026-12-20", "sonnet-a"), made("2026-11-20", null)), /the model changed from one nobody recorded to sonnet-a/);
  const again = made("2026-12-20", "sonnet-a", (rows) => rows.captures.push({ ...rows.captures[0], id: "again-2", sample: 2, model: "sonnet-b" }));
  assert.match(why(again), /the model changed from sonnet-a to sonnet-a and sonnet-b/);
  const alias = made("2026-12-20", "sonnet-a", (rows) => { rows.engines.chatgpt.model = "sonnet"; });
  assert.equal(why(alias), null);
  assert.equal(why(made("2026-12-20", null), then, 2), null);
  assert.match(why(alias, then, 2), /settings changed/);
});

const CAPTURES = Array.from({ length: 5 }, (_, i) => ({ id: `capture-${i}`, engine: "chatgpt" }));
const reviewed = (change) => {
  const folder = mkdtempSync(join(tmpdir(), "scorecard-review-")), file = { version: 1, reviewer: "Ana Rai", freshContext: true, date: "2026-12-21", labels: Object.fromEntries(CAPTURES.map(({ id }) => [id, { named: "yes", recommended: "no" }])), checks: CAPTURES.map(({ id }) => ({ capture: id, by: "ben", named: "yes", recommended: "no" })), resolutions: [] };
  change(file);
  writeFileSync(join(folder, "review.json"), JSON.stringify(file));
  return review(folder, CAPTURES);
};

test("the first of two resolutions for one answer counts, as in the answer certificate", () => {
  const settle = (...values) => reviewed((file) => { file.checks[0].named = "no"; file.resolutions = values.map((value) => ({ capture: "capture-0", measure: "named", value, reason: "read again" })); }).labels["capture-0"].named;
  assert.deepEqual([settle("yes", "no"), settle("no", "yes"), settle("no")], ["yes", "no", "no"]);
});

test("one reader written in two ways is not a second reader", () => {
  const by = (name) => reviewed((file) => { for (const check of file.checks) check.by = name; }).pending;
  for (const same of ["Ana Rai", "ana rai", " Ana  Rai ", "ANA\u00a0RAI"]) assert.match(by(same), /0 of 5 labels/, same);
  for (const nobody of ["", "  ", null]) assert.match(by(nobody), /0 of 5 labels/);
  assert.equal(by("Ben"), null);
  assert.match(reviewed((file) => { file.reviewer = "  "; }).problems[0], /needs a reviewer/);
});

test("a blank reason is not a reason to leave a lost prompt", () => {
  const folder = mkdtempSync(join(tmpdir(), "scorecard-fixes-")), read = (reason) => { writeFileSync(join(folder, "fixes.json"), JSON.stringify({ version: 1, fixes: [], reasons: [{ prompt: "p09", reason }] })); return fixesOf(folder, new Map([["p09", {}]])).problems.length; };
  assert.deepEqual([read("not our market"), read("  "), read("")], [0, 1, 1]);
});

test("a lost buyer prompt without a fix or a reason is a gap, and a run from before the rule replays as it was", () => {
  const rows = answerRows((i) => mark("yes", "yes", "yes", i < 8 ? "yes" : "no")), quiet = makeConfig({ search: null, links: null, brand: null });
  const report = (more, policy = POLICY) => analyze({ ...snapshot([gateSource(goldenGate()), envelope({ source: "answers", site: "example", provider: "fixture", scope: "frozen-panel", collectedAt: NOW, observedAt: NOW, method: "fixture", rows: { ...rows, ...more } })], { config: quiet }), policy });
  const open = report({ excuses: [{ prompt: "p09", reason: "not our market" }] });
  assert.equal(open.status, "partial");
  assert.match(open.gaps.find((g) => g.source === "answers").reasons[0].text, /1 lost buyer prompt without a fix or a reason: p10/);
  assert.equal(open.sources.find((s) => s.source === "answers").status, "complete");
  assert.equal(exitCode(open, quiet, true), 1);
  assert.equal(exitCode(open, quiet, false), 0);
  assert.deepEqual(report({ excuses: ["p09", "p10"].map((prompt) => ({ prompt, reason: "not our market" })) }).gaps, []);
  assert.deepEqual(report({}, { ...POLICY, answers: 1 }).gaps, []);
});

test("a stale source fails the run only when it is required, and a partial one only under strict", () => {
  const report = (status) => ({ sources: [{ source: "gate", status: "complete" }, { source: "links", status }], gaps: [{}] }), config = (required) => ({ ...makeConfig({ search: null, brand: null, answers: null }), required });
  assert.equal(exitCode(report("stale"), config(["gate", "links"]), false), 1);
  assert.equal(exitCode(report("stale"), config(["gate"]), false), 0);
  assert.equal(exitCode(report("partial"), config(["gate", "links"]), false), 0);
  assert.equal(exitCode(report("partial"), config(["gate", "links"]), true), 1);
});
