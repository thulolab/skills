import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CHECK, edit, filled, label } from "./answer-fixture.mjs";
import { certifier } from "./seo-bundles.mjs";

const NOW = "answers-2026-12-20", THEN = "answers-2026-11-25";
const fix = (more = {}) => ({ id: "f1", type: "OWN", prompts: ["p07", "p08", "p09", "p10"], action: "say the price", evidence: "no price on the page", owner: "ana", ship: null, recheck: null, ...more });
const certify = certifier();
const run = (folder, ...args) => spawnSync(process.execPath, [CHECK, folder, ...args], { encoding: "utf8" });

const made = await filled();
label(made);
const settings = { ...made.config, answers: { ...made.config.answers, dir: made.dir } };
writeFileSync(join(made.dir, NOW, "fixes.json"), JSON.stringify({ version: 1, fixes: [fix()], reasons: [] }));
let copies = 0;

const audit = (setup = () => {}) => {
  const dir = join(made.root, `copy-${copies += 1}`), config = join(made.root, `config-${copies}.json`);
  cpSync(made.dir, dir, { recursive: true });
  writeFileSync(config, JSON.stringify(settings));
  const at = (name) => join(dir, NOW, name);
  const h = {
    dir, at, config,
    produce: (...more) => run(dir, "--answers", NOW, "--config", config, "--certify", "example.com", ...more),
    issue: () => certify("issue", "--kind", "answer-audit", "--bundle", join(dir, NOW), "--site", "example.com", "--run", "2026-12-20"),
    check: () => certify("check", "--kind", "answer-audit", "--bundle", join(dir, NOW)),
  };
  setup(h);
  return h;
};

const ok = (answer) => assert.equal(answer.status, 0, answer.stdout + answer.stderr);
const refused = (answer, code, pattern) => {
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  assert.match(answer.stderr, pattern);
};
const first = (h) => JSON.parse(readFileSync(h.at("audit.json"), "utf8")).captures[0];

test("a reviewed audit is certified, explained and checked again", () => {
  const h = audit();
  const made = h.produce();
  ok(made);
  assert.match(made.stdout, /CERTIFIED seo\.answer-audit/);
  ok(h.check());
  const report = JSON.parse(readFileSync(h.at("answer-audit.json"), "utf8"));
  assert.deepEqual(report.totals.find((one) => one.panel === "unbranded" && one.measure === "retrieved"), { engine: "chatgpt", panel: "unbranded", measure: "retrieved", yes: 14, no: 8, unknown: 13 });
  assert.deepEqual(report.lost.map(({ prompt, fix }) => [prompt, fix]), [["p07", "f1"], ["p08", "f1"], ["p09", "f1"], ["p10", "f1"]]);
  const told = certify("explain", "--bundle", join(h.dir, NOW)).stdout;
  assert.match(told, /40 prompts, chatgpt \(model not shown\), 4 lost buyer prompts, \$0\.00 charged\. Not compared/);
  assert.match(told, /Not claimed: that an engine will answer the same way again/);
});

const broken = {
  "a planned answer with neither a capture nor a reason": ["SEO-AEO-001", (h) => edit(h.at("audit.json"), (a) => { a.captures.pop(); })],
  "an answer that is captured and also excused": ["SEO-AEO-001", (h) => edit(h.at("audit.json"), (a) => { a.missing.push({ engine: "chatgpt", prompt: "p01", sample: 1, reason: "not run" }); })],
  "a gap without a reason": ["SEO-AEO-001", (h) => edit(h.at("audit.json"), (a) => { a.missing.push({ engine: "chatgpt", prompt: a.captures.pop().prompt, sample: 1, reason: " " }); })],
  "a prompt id that stands twice": ["SEO-AEO-002", (h) => { const text = readFileSync(h.at("prompts.md"), "utf8"); writeFileSync(h.at("prompts.md"), text.replace("| p02 |", "| p01 |")); }],
  "a question reworded after it was asked": ["SEO-AEO-002", (h) => { const text = readFileSync(h.at("prompts.md"), "utf8"); writeFileSync(h.at("prompts.md"), text.replace("question number 1 about", "question number one about")); }],
  "one capture id on two answers": ["SEO-AEO-002", (h) => edit(h.at("audit.json"), (a) => { a.captures[1].id = a.captures[0].id; })],
  "an answer file of another capture": ["SEO-AEO-002", (h) => { const [a, b] = JSON.parse(readFileSync(h.at("audit.json"), "utf8")).captures; const one = readFileSync(h.at(a.file), "utf8"), two = readFileSync(h.at(b.file), "utf8"); writeFileSync(h.at(a.file), two.replace("question number 2 about", "question number 1 about")); writeFileSync(h.at(b.file), one.replace("question number 1 about", "question number 2 about")); }],
  "a stub": ["SEO-AEO-002", (h) => { const one = first(h); writeFileSync(h.at(one.file), `# question number 1 about focus\n\ncapture ${one.id}\n\nYes.\n`); }],
  "a total that is one too high": ["SEO-AEO-003", (h) => edit(h.at("answer-audit.json"), (r) => { r.totals[0].yes += 1; })],
  "an unknown counted as a no": ["SEO-AEO-003", (h) => edit(h.at("answer-audit.json"), (r) => { r.totals[0].no += r.totals[0].unknown; r.totals[0].unknown = 0; })],
  "a model the answers did not show": ["SEO-AEO-003", (h) => edit(h.at("answer-audit.json"), (r) => { r.engines[0].models = ["another"]; })],
  "an absence on half a trace": ["SEO-AEO-004", (h) => edit(h.at("audit.json"), (a) => { a.captures[20].trace.complete = false; })],
  "a chat with earlier context": ["SEO-AEO-004", (h) => edit(h.at("audit.json"), (a) => { a.captures[0].context = "follow-up"; })],
  "three checked labels": ["SEO-AEO-005", (h) => edit(h.at("review.json"), (r) => { r.checks = r.checks.slice(0, 3); })],
  "a reviewer who checks himself": ["SEO-AEO-005", (h) => edit(h.at("review.json"), (r) => { for (const one of r.checks) one.by = " ANA "; })],
  "a label that is missing": ["SEO-AEO-005", (h) => edit(h.at("review.json"), (r) => { delete r.labels[Object.keys(r.labels)[39]]; })],
  "a label from a chat with history": ["SEO-AEO-005", (h) => edit(h.at("review.json"), (r) => { r.freshContext = false; })],
  "a recommended app nobody named": ["SEO-AEO-005", (h) => edit(h.at("review.json"), (r) => { r.labels[Object.keys(r.labels)[0]].named = "no"; })],
  "a dispute counted as the first reader says": ["SEO-AEO-004", (h) => edit(h.at("review.json"), (r) => { r.checks[0].recommended = "no"; })],
  "a claim the answer does not make": ["SEO-AEO-006", (h) => writeFileSync(h.at("facts.json"), JSON.stringify({ assertions: [{ capture: first(h).id, span: "It costs 40 dollars", truth: { status: "unchecked" } }] }))],
  "a wrong fact without a correction": ["SEO-AEO-006", (h) => writeFileSync(h.at("facts.json"), JSON.stringify({ assertions: [{ capture: first(h).id, span: "several focus apps", truth: { status: "wrong", evidenceUrl: "https://example.com/", date: "2026-12-21" } }] }))],
  "a citation without its passage": ["SEO-AEO-006", (h) => writeFileSync(h.at("facts.json"), JSON.stringify({ assertions: [{ capture: first(h).id, span: "several focus apps", citations: [{ url: "https://example.com/", support: "supported", date: "2026-12-21" }], truth: { status: "unchecked" } }] }))],
  "a lost buyer prompt without a fix": ["SEO-AEO-007", (h) => edit(h.at("fixes.json"), (f) => { f.fixes[0].prompts = ["p07", "p08", "p09"]; })],
  "a lost buyer prompt left out of the report": ["SEO-AEO-007", (h) => edit(h.at("answer-audit.json"), (r) => { r.lost.pop(); })],
  "a recheck after 13 days": ["SEO-AEO-008", (h) => edit(h.at("fixes.json"), (f) => { Object.assign(f.fixes[0], { ship: "2026-12-22", recheck: "2027-01-04" }); })],
  "a recheck after 29 days": ["SEO-AEO-008", (h) => edit(h.at("fixes.json"), (f) => { Object.assign(f.fixes[0], { ship: "2026-12-22", recheck: "2027-01-20" }); })],
  "a recheck date before the fix ships": ["SEO-AEO-008", (h) => edit(h.at("fixes.json"), (f) => { f.fixes[0].recheck = "2027-01-04"; })],
  "a fix without an owner": ["SEO-AEO-008", (h) => edit(h.at("fixes.json"), (f) => { delete f.fixes[0].owner; })],
  "a fix for a prompt nobody asked": ["SEO-AEO-008", (h) => edit(h.at("fixes.json"), (f) => { f.fixes[0].prompts.push("p99"); })],
  "a comparison with nothing": ["SEO-AEO-009", (h) => edit(h.at("answer-audit.json"), (r) => { r.changes = [{ engine: "chatgpt", refused: null, moves: [] }]; })],
  "a paid answer without its ask": ["SEO-AEO-010", (h) => edit(h.at("audit.json"), (a) => { a.engines.chatgpt.method = "claude -p"; })],
};

for (const [name, [property, harm]] of Object.entries(broken)) {
  test(`${name} is refused by ${property}, before and after certification`, () => {
    const h = audit();
    ok(h.produce());
    harm(h);
    refused(h.check(), 1, new RegExp(`FAIL ${property}`));
    refused(h.issue(), 1, new RegExp(`FAIL ${property}`));
  });
}

test("the edges of the recheck window and a reason in place of a fix are accepted", () => {
  for (const recheck of ["2027-01-05", "2027-01-19"]) ok(audit((h) => edit(h.at("fixes.json"), (f) => { Object.assign(f.fixes[0], { ship: "2026-12-22", recheck }); })).produce());
  ok(audit((h) => writeFileSync(h.at("fixes.json"), JSON.stringify({ version: 1, fixes: [], reasons: ["p07", "p08", "p09", "p10"].map((prompt) => ({ prompt, reason: "another kind of app" })) }))).produce());
});

test("a reason for one assistant does not cover the loss on another", () => {
  const left = (engine) => audit((h) => { writeFileSync(h.at("fixes.json"), JSON.stringify({ version: 1, fixes: [fix()], reasons: [] })); ok(h.produce()); edit(h.at("answer-audit.json"), (r) => { for (const one of r.lost) one.fix = null; }); writeFileSync(h.at("fixes.json"), JSON.stringify({ version: 1, fixes: [], reasons: ["p07", "p08", "p09", "p10"].map((prompt) => ({ prompt, engine, reason: "another kind of app" })) })); });
  for (const engine of ["chatgpt", null, undefined]) ok(left(engine).issue());
  refused(left("claude").issue(), 1, /FAIL SEO-AEO-007/);
  refused(left(" ").issue(), 2, /the assistant a reason is for must be filled/);
});

test("an unreadable file, a hand-made audit and a missing ledger issue nothing", () => {
  const h = audit();
  ok(h.produce());
  edit(h.at("review.json"), (r) => { r.labels[Object.keys(r.labels)[0]].cited = "yes"; });
  refused(h.issue(), 2, /the links decide cited/);
  const hand = audit((h) => unlinkSync(h.at("review.json")));
  assert.notEqual(hand.produce().status, 0);
  assert.equal(existsSync(hand.at("certificate.json")), false);
  const paid = audit((h) => edit(h.at("audit.json"), (a) => { a.engines.chatgpt.method = "claude -p"; }));
  refused(paid.produce("--ledger", join(paid.dir, "none.json")), 2, /Pass the ledger of this audit/);
  const other = audit();
  refused(certify("issue", "--kind", "answer-audit", "--bundle", join(other.dir, NOW), "--site", "example.com", "--run", "x"), 5, /missing/);
  refused(run(other.dir, "--answers", NOW, "--config", other.config, "--certify", "rival.example"), 2, /terms\.owned does not hold rival\.example/);
});

const ledger = (h, change = () => {}) => {
  const { captures } = JSON.parse(readFileSync(h.at("audit.json"), "utf8"));
  const calls = Object.fromEntries(captures.map((c) => [`chatgpt/${c.prompt}/${c.sample}`, { settled: true, reserved: 500000, attempts: [{ startedAt: c.capturedAt, finishedAt: c.capturedAt, charge: 20000, hold: 500000, outcome: "answered" }] }]));
  change(calls);
  const path = join(h.dir, "ledger.json");
  writeFileSync(path, JSON.stringify({ version: 2, calls }));
  return path;
};
const paid = () => audit((h) => edit(h.at("audit.json"), (a) => { a.engines.chatgpt.method = "claude -p"; }));

test("paid answers need one settled ask each, and an answer that was paid for is kept", () => {
  const h = paid();
  ok(h.produce("--ledger", ledger(h, (calls) => { calls["chatgpt/p01/1"].attempts.unshift({ charge: 10000, hold: 500000, outcome: "timeout" }, { charge: null, hold: 0, outcome: "refused", free: true }); })));
  assert.equal(JSON.parse(readFileSync(h.at("answer-audit.json"), "utf8")).spent, 810000);
  assert.match(certify("explain", "--bundle", join(h.dir, NOW)).stdout, /\$0\.81 charged/);
  const faults = {
    "an open ask": (calls) => { calls["chatgpt/p02/1"].attempts[0].charge = null; },
    "a paid answer nobody asked for": (calls) => { delete calls["chatgpt/p03/1"]; },
    "an answer bought twice": (calls) => { calls["chatgpt/p04/1"].attempts.push({ ...calls["chatgpt/p04/1"].attempts[0] }); },
    "an answer paid for and lost": (calls) => { calls["chatgpt/p04/2"] = calls["chatgpt/p04/1"]; },
  };
  for (const change of Object.values(faults)) {
    const one = paid();
    refused(one.produce("--ledger", ledger(one, change)), 1, /FAIL SEO-AEO-010/);
  }
});

const withEarlier = (change = () => {}) => audit((h) => {
  const before = join(h.dir, THEN);
  cpSync(join(h.dir, NOW), before, { recursive: true });
  const ids = JSON.parse(readFileSync(h.at("audit.json"), "utf8")).captures.map(({ id }) => id);
  const older = (text) => ids.reduce((all, id) => all.replaceAll(id, `old-${id}`), text).replaceAll("2026-12-20", "2026-11-25").replaceAll("2026-12-21", "2026-11-26");
  const files = readdirSync(before, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
  for (const path of files) writeFileSync(path, older(readFileSync(path, "utf8")));
  change(h, before);
  h.before = () => run(h.dir, "--answers", THEN, "--config", h.config, "--certify", "example.com");
});

test("a re-ask compares the same questions, and rests on the earlier certificate", () => {
  const h = withEarlier((h, before) => edit(join(before, "review.json"), (r) => { const [one] = Object.keys(r.labels); r.labels[one] = { named: "no", recommended: "no" }; r.checks[0] = { ...r.checks[0], named: "no", recommended: "no" }; }));
  edit(join(h.dir, THEN, "fixes.json"), (f) => { f.fixes[0].prompts.push("p01"); });
  refused(h.produce("--earlier", THEN), 2, /Certify the earlier audit first/);
  ok(h.before());
  ok(h.produce("--earlier", THEN));
  const [change] = JSON.parse(readFileSync(h.at("answer-audit.json"), "utf8")).changes;
  assert.equal(change.refused, null);
  assert.deepEqual(change.moves[3], { measure: "recommended", joint: 35, before: 5, after: 6, gained: 1, lost: 0 });
  assert.match(certify("explain", "--bundle", join(h.dir, NOW)).stdout, /Compared with answers-2026-11-25: chatgpt compared/);
  const report = readFileSync(h.at("answer-audit.json"), "utf8");
  edit(h.at("answer-audit.json"), (r) => { r.changes[0].moves[3].gained = 2; });
  refused(h.check(), 1, /FAIL SEO-AEO-009/);
  writeFileSync(h.at("answer-audit.json"), report);
  ok(h.check());
  rmSync(join(h.dir, THEN, "certificate.json"));
  refused(h.check(), 3, /FAIL SEO-AEO-009[\s\S]*certificate\.json is missing/);
});

test("another model, setting or wrapper is named and not compared", () => {
  for (const [refusal, change] of Object.entries({
    model: (a) => { for (const one of a.captures) one.model = "model-a"; },
    settings: (a) => { a.engines.chatgpt.signedIn = true; },
  })) {
    const h = withEarlier((h, before) => edit(join(before, "audit.json"), change));
    ok(h.before());
    ok(h.produce("--earlier", THEN));
    assert.deepEqual(JSON.parse(readFileSync(h.at("answer-audit.json"), "utf8")).changes, [{ engine: "chatgpt", refused: refusal, moves: [] }]);
    edit(h.at("answer-audit.json"), (r) => { r.changes[0].refused = null; });
    refused(h.issue(), 1, /FAIL SEO-AEO-009/);
  }
});

test("an earlier capture used again and a later audit named as the earlier one are refused", () => {
  const h = withEarlier((h, before) => {
    const old = JSON.parse(readFileSync(join(before, "audit.json"), "utf8")).captures[0].id, id = first(h).id;
    for (const name of ["audit.json", "review.json", first(h).file]) writeFileSync(h.at(name), readFileSync(h.at(name), "utf8").replaceAll(id, old));
  });
  ok(h.before());
  refused(h.produce("--earlier", THEN), 1, /FAIL SEO-AEO-009[\s\S]*same capture/);
  const later = audit();
  renameSync(join(later.dir, NOW), join(later.dir, "answers-2027-02-01"));
  cpSync(join(later.dir, "answers-2027-02-01"), join(later.dir, NOW), { recursive: true });
  const ahead = (...more) => run(later.dir, "--answers", "answers-2027-02-01", "--config", later.config, "--certify", "example.com", ...more);
  ok(ahead());
  refused(later.produce("--earlier", "answers-2027-02-01"), 2, /is not an earlier audit than answers-2026-12-20/);
});

test("random audits: the written report and the proved checker agree on every row, total and lost prompt", () => {
  let seed = 20270101;
  const pick = (list) => list[(seed = (seed * 48271) % 2147483647) % list.length];
  const seen = new Set();
  for (let round = 0; round < 12; round += 1) {
    const h = audit();
    edit(h.at("audit.json"), (a) => {
      for (const c of a.captures) {
        c.trace = { complete: pick([true, false]), urls: pick([[], ["https://example.com/a"], ["https://notexample.com/"], ["https://app.example.com/x", "https://other.org/"]]) };
        c.links = pick([null, [], ["https://example.com/"], ["https://example.com.rival.org/"]]);
        c.model = pick([null, null, "model-a", "model-b"]);
        if (!pick([0, 1, 2, 3, 4, 5, 6, 7])) c.context = "follow-up";
      }
    });
    edit(h.at("review.json"), (r) => {
      for (const one of Object.values(r.labels)) { one.named = pick(["yes", "no", "unknown"]); one.recommended = one.named === "yes" ? pick(["yes", "no", "unknown"]) : pick(["no", "unknown"]); }
      ["yes", "no", "unknown"].forEach((value, index) => { r.labels[r.checks[index].capture] = { named: value, recommended: value }; });
      for (const one of r.checks) { const first = r.labels[one.capture]; one.named = first.named; one.recommended = pick([first.recommended, "no", "unknown"]); }
      r.resolutions = [{ capture: r.checks[0].capture, measure: "recommended", value: "no", reason: "read again" }];
    });
    edit(h.at("fixes.json"), (f) => { f.fixes[0].prompts = ["p01", "p02", "p03", "p04", "p05"]; f.reasons = ["p06", "p07", "p08", "p09", "p10"].map((prompt) => ({ prompt, reason: "another kind of app" })); });
    ok(h.produce());
    const report = JSON.parse(readFileSync(h.at("answer-audit.json"), "utf8"));
    for (const row of report.rows) for (const key of ["retrieved", "cited", "recommended"]) seen.add(`${key} ${row[key]}`);
    const total = pick(report.totals), way = pick(["yes", "no", "unknown"]);
    edit(h.at("answer-audit.json"), (r) => { r.totals.find((one) => one.panel === total.panel && one.measure === total.measure)[way] += 1; });
    refused(h.issue(), 1, /FAIL SEO-AEO-003/);
  }
  assert.equal(seen.size, 9);
});
