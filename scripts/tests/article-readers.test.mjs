import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { article, caught, run, script, swap } from "./article-fixture.mjs";

test("an independent editor can hold a well written page", () => {
  caught({ readings: (all) => { delete all["editor-1.json"]; } }, /no editor\*\.json/);
  caught({ readings: (all) => { all["editor-1.json"].by = "writer"; } }, /the editor is the writer/);
  caught({ readings: (all) => { all["editor-1.json"].questions[1].score = 2; } }, /coverage: 2 of 3: "Why does it die/);
  caught({ readings: (all) => { all["editor-1.json"].questions[0].where = "nowhere in this article"; } }, /is not in the text where the editor says/);
  caught({ readings: (all) => { all["editor-1.json"].questions.pop(); } }, /fewer than 3 questions/);
  caught({ readings: (all) => { all["editor-1.json"].contribution = {}; } }, /contribution: the editor found nothing/);
  caught({ readings: (all) => { all["editor-1.json"].blockers = ["the headline promises a cure"]; } }, /blocker: the headline promises a cure/);
  caught({ readings: (all) => { all["editor-1.json"].ratings.evidence = 0; } }, /rates evidence 0 of 4/);
  caught({ readings: (all) => { delete all["questions-1.json"]; } }, /before seeing the draft/);
  caught({ readings: (all) => { all["questions-1.json"].questions.push({ question: "What pests come?", critical: true }); } }, /dropped after reading the draft: "What pests come/);
  caught({ readings: (all) => { all["visitor-1.json"].remember = ""; } }, /could not name a line/);
  caught({ readings: (all) => { all["visitor-2.json"].send = "nobody"; } }, /would send it to nobody/);
});

test("only the readers' own files count, for this exact text", () => {
  caught({ readings: (all) => { all["facts-1.json"].by = "writer"; } }, /facts: the reader is the writer/);
  caught({ readings: (all) => { all["facts-1.json"].wrong.pop(); } }, /missed a planted mistake/);
  caught({ readings: (all) => { all["facts-1.json"].wrong.push({ quote: "If yours keeps dying" }); } }, /still in the text: "If yours keeps dying"/);
  caught({ readings: (all) => { all["facts-1.json"].text = all["visitor-1.json"].text; } }, /facts: read another text/);
  caught({ readings: (all) => { delete all["visitor-1.json"]; } }, /1 visitors read this exact text/);
  caught({ readings: (all) => { all["visitor-2.json"].mark = 9.25; } }, /9, 9.25 on this text/);
  caught({ readings: (all) => { all["visitor-2.json"].text = "0123456789abcdef"; } }, /visitor: read another text/);
  caught({ readings: (all) => { all["visitor-2.json"].by = "reader two"; } }, /1 visitors read this exact text/);
});

test("the editor cannot replace the brief or count a question twice", () => {
  caught({ readings: (all) => { all["questions-1.json"].questions = []; } }, /brief needs 3 distinct/);
  caught({ readings: (all) => { all["questions-1.json"].by = "writer"; } }, /author who is not the writer/);
  caught({ readings: (all) => { for (const key of ["questions-1.json", "editor-1.json"]) all[key].questions[1].question = " When do I water "; } }, /duplicate question/);
  caught({ readings: (all) => { all["editor-1.json"].ratings.economy = 3.5; } }, /rates economy/);
});

test("whoever wrote the questions judges nothing else", () => {
  caught({ readings: (all) => { all["questions-1.json"].by = " Editor"; } }, /editor: the editor wrote the questions/);
  caught({ readings: (all) => { all["facts-1.json"].by = all["questions-1.json"].by; } }, /facts: the fact reader wrote the questions/);
  caught({ readings: (all) => { all["visitor-1.json"].by = all["questions-1.json"].by; } }, /independent visitor/);
  caught({ readings: (all) => { all["person-1.json"].by = all["questions-1.json"].by; } }, /person: someone who has not worked on the page/);
});

test("one person cannot be both the listener and the intended reader", () => {
  caught({ readings: (all) => { all["person-1.json"].by = ` ${all["listener-1.json"].by.toUpperCase()}`; } }, /person: someone who has not worked on the page/);
});

test("the fact reader meets one wrong context and one overstatement", () => {
  caught({ record: (one) => { delete one.planted[0].kind; } }, /facts: plant one wrong context and one overstatement/);
  caught({ record: (one) => { one.planted[1].kind = "context"; } }, /facts: plant one wrong context and one overstatement/);
  caught({ record: (one) => { one.planted[0].kind = "typo"; } }, /facts: plant one wrong context and one overstatement/);
});

test("the visitors come with different situations", () => {
  caught({ readings: (all) => { all["visitor-2.json"].task.scenario = " Dry topsoil"; } }, /visitor: every visitor came with the same situation/);
});

test("an editor who read another revision is refused", () => {
  caught({ readings: (all) => { all["editor-1.json"].text = "0123456789abcdef"; } }, /editor: read another text \(0123456789abcdef\)/);
});

test("an editorial hold outweighs a high score", () => {
  caught({ readings: (all) => { all["editor-1.json"].verdict = "HOLD FOR VERIFICATION"; } }, /HOLD FOR VERIFICATION/);
  caught({ readings: (all) => { delete all["editor-1.json"].verdict; } }, /READY FOR EDITOR/);
  caught({ readings: (all) => { delete all["editor-1.json"].blockers; } }, /explicit blockers/);
});

test("each visitor must be independent and mark out of ten", () => {
  caught({ readings: (all) => { all["editor-1.json"].by = "Sam Lee"; all["facts-1.json"].by = "sam  lee"; } }, /fact reader is the editor/);
  caught({ readings: (all) => { all["facts-1.json"].by = "Editor"; } }, /fact reader is the editor/);
  caught({ readings: (all) => { all["visitor-1.json"].by = " Writer "; } }, /independent visitor/);
  caught({ readings: (all) => { all["visitor-1.json"].mark = 90; } }, /0 to 10/);
  caught({ readings: (all) => { all["visitor-3.json"] = all["visitor-2.json"]; } }, /duplicate visitor/);
});

test("adequate scores, repeated answers and unsupported praise cannot clear the gate", () => {
  caught({ readings: (all) => { const e = all["editor-1.json"]; for (const key in e.ratings) e.ratings[key] = 3; } }, /75 of 100.*90/);
  caught({ readings: (all) => { const e = all["editor-1.json"]; e.questions.forEach(q => { q.where = e.questions[0].where; }); } }, /one passage/);
  caught({ readings: (all) => { delete all["editor-1.json"].reasons; } }, /justify promise/);
  caught({ readings: (all) => { const e = all["editor-1.json"]; e.reasons.payoff = e.reasons.promise; } }, /reused reason/);
  caught({ readings: (all) => { all["editor-1.json"].reasons.evidence.quote = "a claim outside the draft"; } }, /justify evidence/);
  caught({ readings: (all) => { all["editor-1.json"].exception.outcome = ""; } }, /exception walkthrough/);
  caught({ readings: (all) => { all["editor-1.json"].ordinary.passed = false; } }, /ordinary walkthrough/);
});

test("a strong average cannot hide a failed reader task", () => {
  caught({ readings: (all) => { all["visitor-1.json"].mark = 7; all["visitor-2.json"].mark = 10; all["visitor-3.json"] = { ...all["visitor-2.json"], by: "extra" }; } }, /individual floor/);
  caught({ readings: (all) => { all["visitor-1.json"].task.passed = false; } }, /visitor task/);
  caught({ readings: (all) => { all["visitor-1.json"].mark = 8; all["visitor-2.json"].mark = 9; } }, /bar for all of them together is 9.25/);
});

test("boundary scores pass and short claims can carry proof", () => {
  const boundary = run({ readings: (all) => { all["editor-1.json"].ratings.limits = 3; } });
  assert.equal(boundary.code, 0, boundary.out);
  assert.match(boundary.out, /editor: 90 of 100/);
  caught(swap("How to Grow Basil on a Windowsill", "We tested 30 basil pots"), /nobody checked: "We tested 30/);
  const table = swap("See [pots]", "| Trial | 30% |\n\nSee [pots]");
  caught(table, /nobody checked: "30%"/);
  const supported = run({ ...table, record: (one) => { one.claims.push({ quote: "30%", opened: "Trial data row 3", says: "3 of 10 pots", against: "checked the denominator", verdict: "confirmed" }); } });
  assert.equal(supported.code, 0, supported.out);
});

test("the bar is 9.25, the target is 10, and the bar cannot be lowered", () => {
  const marks = (one, two, extra) => ({ readings: (all) => { all["visitor-1.json"].mark = one; all["visitor-2.json"].mark = two; extra?.(all); } });
  caught(marks(9, 9.4), /bar for all of them together is 9.25/);
  const passes = run(marks(9, 9.5));
  assert.equal(passes.code, 0, passes.out);
  assert.match(passes.out, /9\.25 \(bar 9\.25, target 10\)\. Passes, but below the target/);
  assert.doesNotMatch(run(marks(10, 10)).out, /below the target/);
  const path = join(mkdtempSync(join(tmpdir(), "bar-")), "draft.md");
  writeFileSync(path, article);
  const lowered = spawnSync("node", [script, path, "--mark", "8"], { encoding: "utf8" });
  assert.equal(lowered.status, 1);
  assert.match(lowered.stdout, /can only be raised/);
});

test("the final score comes from an editor who has not scored the page before", () => {
  caught({ readings: (all) => { all["editor-2.json"] = all["editor-1.json"]; } }, /scored an earlier version/);
  const fresh = run({ readings: (all) => { all["editor-2.json"] = { ...all["editor-1.json"], by: "second editor" }; } });
  assert.equal(fresh.code, 0, fresh.out);
});

test("a reader who copies the prompt's own [life] tag into a part's name has still answered for it", () => {
  const tagged = (tag) => run({ readings: (all) => { for (const one of all["person-1.json"].parts) one.part += tag; } });
  assert.equal(tagged(" [life]").code, 0, tagged(" [life]").out);
  assert.match(tagged(" and soil").out, /nobody answered for/);
});
