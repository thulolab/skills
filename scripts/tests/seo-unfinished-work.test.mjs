import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { compareAudits } from "../../skills/growth/thulolab-seo/scripts/scorecard/answers.mjs";
import { exitCode } from "../../skills/growth/thulolab-seo/scripts/scorecard/commands.mjs";
import { envelope, POLICY } from "../../skills/growth/thulolab-seo/scripts/scorecard/contract.mjs";
import { answerRows, gateSource, goldenGate, makeConfig, mark, NOW, prompts, snapshot } from "./scorecard-fixture.mjs";

test("another model behind the same name is not compared, and a model nobody recorded is named as such", () => {
  const list = prompts(4, 0), marks = () => mark("yes", "yes", "no", "no"), by = (model, audit) => { const rows = answerRows(marks, { list, audit }); rows.captures.forEach((c) => { c.model = model; }); return rows; };
  const then = by("sonnet-a", "2026-11-20");
  assert.match(compareAudits(by("sonnet-b", "2026-12-20"), then, "chatgpt").reason, /the model changed from sonnet-a to sonnet-b/);
  assert.equal(compareAudits(by("sonnet-a", "2026-12-20"), then, "chatgpt").model, "sonnet-a");
  const silent = compareAudits(by(null, "2026-12-20"), then, "chatgpt");
  assert.deepEqual([silent.reason, silent.model], [null, null]);
  assert.equal("model" in compareAudits(by("sonnet-b", "2026-12-20"), then, "chatgpt", 1), false);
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
