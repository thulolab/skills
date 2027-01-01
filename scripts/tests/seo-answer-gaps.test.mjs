import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { edit } from "./answer-fixture.mjs";
import { NOW, again, audit, buyer, certify, ok, refused, silence, today } from "./seo-answer-audits.mjs";
import { addDays } from "./seo-bundles.mjs";

const settle = (h, more) => edit(h.at("review.json"), (r) => { r.checks[2].recommended = "yes"; r.resolutions = more ? [{ capture: r.checks[2].capture, measure: "recommended", reason: "read again", ...more }] : []; });

const claim = (h, more = {}) => writeFileSync(h.at("facts.json"), JSON.stringify({ version: 1, assertions: [{ capture: JSON.parse(readFileSync(h.at("audit.json"), "utf8")).captures[0].id, span: "several focus apps", citations: [], truth: { status: "unchecked" }, ...more }] }));
const read = { status: "correct", evidenceUrl: "https://example.com/", date: "2026-12-21" };

const broken = {
  "a claim without any source": ["SEO-AEO-006", (h) => claim(h)],
  "a claim whose only source nobody opened": ["SEO-AEO-006", (h) => claim(h, { citations: [{ url: "https://example.com/", support: "unchecked" }] })],
  "a claim with a source and no day": ["SEO-AEO-006", (h) => claim(h, { truth: { ...read, date: null } })],
  "a number of checked claims that is too high": ["SEO-AEO-006", (h) => edit(h.at("answer-audit.json"), (r) => { r.claims += 1; })],
  "a buyer prompt two readers disagree about": ["SEO-AEO-014", (h) => settle(h)],
  "a dispute settled for another measure": ["SEO-AEO-014", (h) => settle(h, { measure: "named", value: "yes" })],
  "an audit whose terms name no buyer prompt": ["SEO-AEO-014", (h) => edit(h.at("answer-audit.json"), (r) => { r.terms.buyers = []; })],
  "buyer prompts that nobody asked": ["SEO-AEO-013", (h) => silence(h, buyer)],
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

test("an audit without facts.json is refused, and the number of checked claims is told", () => {
  const none = audit((h) => rmSync(h.at("facts.json")));
  refused(none.produce(), 2, /facts\.json is missing[\s\S]*"assertions":\[\]/);
  const told = (setup) => { const h = audit(setup); ok(h.produce()); return [h, certify("explain", "--bundle", join(h.dir, NOW)).stdout]; };
  assert.match(told()[1], /0 claims checked against a dated source/);
  const page = [{ url: "https://example.com/", passage: "Several focus apps exist", support: "supported", date: "2026-12-21" }];
  for (const more of [{ truth: read }, { citations: page }]) assert.match(told((h) => claim(h, more))[1], /1 claim checked against a dated source/);
  const [h] = told();
  rmSync(h.at("facts.json"));
  assert.notEqual(h.check().status, 0);
  assert.notEqual(h.issue().status, 0);
});

const shipped = (h, ship, recheck, more = {}) => edit(h.at("fixes.json"), (f) => { Object.assign(f.fixes[0], { ship, recheck, ...more }); });
const LATER = "answers-2026-12-28";
const later = (h, change = () => {}, day = "2026-12-28") => {
  const to = join(h.dir, LATER), ids = JSON.parse(readFileSync(h.at("audit.json"), "utf8")).captures.map(({ id }) => id);
  cpSync(join(h.dir, NOW), to, { recursive: true });
  for (const entry of readdirSync(to, { recursive: true, withFileTypes: true }).filter((one) => one.isFile())) {
    const path = join(entry.parentPath, entry.name);
    writeFileSync(path, ids.reduce((text, id) => text.replaceAll(id, `new-${id}`), readFileSync(path, "utf8")).replaceAll("2026-12-20", day));
  }
  change(to);
};

test("a re-ask day that passed is refused until an audit asked the same prompts again", () => {
  const overdue = audit((h) => shipped(h, "2026-12-12", "2026-12-26")), told = overdue.produce();
  refused(told, 1, /f1: its re-ask day 2026-12-26 has passed and no audit asked p07, p08, p09, p10 again\. Run make scorecard-refresh AUDIT=<date>/);
  assert.doesNotMatch(told.stdout, /CERTIFIED/);
  const faults = {
    "no later audit": () => {},
    "a later audit without one prompt": (h) => later(h, (to) => edit(join(to, "audit.json"), (a) => { a.captures = a.captures.filter(({ prompt }) => prompt !== "p10"); })),
    "a later audit 13 days after the fix": (h) => later(h, () => {}, "2026-12-25"),
    "a later audit in a chat with history": (h) => later(h, (to) => edit(join(to, "audit.json"), (a) => { for (const one of a.captures) one.context = "follow-up"; })),
  };
  for (const [name, setup] of Object.entries(faults)) {
    const h = audit(), asked = name === "no later audit" ? {} : { asked: LATER };
    ok(h.produce());
    setup(h);
    shipped(h, "2026-12-12", "2026-12-26", asked);
    assert.match(h.issue().stderr, /FAIL SEO-AEO-008[\s\S]*scorecard-refresh/, name);
    assert.equal(h.produce().status, 1, name);
  }
  const copied = audit((h) => cpSync(join(h.dir, NOW), join(h.dir, LATER), { recursive: true }));
  ok(copied.produce());
  edit(join(copied.dir, LATER, "audit.json"), (a) => { for (const one of a.captures) one.capturedAt = "2026-12-28T10:00:00Z"; });
  shipped(copied, "2026-12-12", "2026-12-26", { asked: LATER });
  refused(copied.issue(), 1, /FAIL SEO-AEO-008/);
});

test("an audit in the window, a later one and a day still ahead are accepted, and the day is named", () => {
  const inside = audit((h) => shipped(h, "2026-12-01", "2026-12-20")), asked = audit((h) => { later(h); shipped(h, "2026-12-12", "2026-12-26", { asked: LATER }); });
  for (const h of [inside, asked]) {
    ok(h.produce());
    assert.deepEqual(JSON.parse(readFileSync(h.at("answer-audit.json"), "utf8")).due, []);
  }
  const text = join(asked.dir, LATER, "chatgpt/p07.md");
  writeFileSync(text, `${readFileSync(text, "utf8")} `);
  refused(asked.check(), 3, /inputs/);
  const day = addDays(today, 14), ahead = audit((h) => shipped(h, today, day));
  ok(ahead.produce());
  assert.match(certify("explain", "--bundle", join(ahead.dir, NOW)).stdout, new RegExp(`Ask again: f1 on ${day}`));
  edit(ahead.at("answer-audit.json"), (r) => { r.due = []; });
  refused(ahead.check(), 1, /FAIL SEO-AEO-008/);
  refused(audit((h) => shipped(h, "2026-12-12", "2026-12-26", { asked: "../elsewhere" })).produce(), 1, /asked must name an answers folder/);
});

test("the check names a dispute nobody settled and a config without buyer prompts", () => {
  const open = audit((h) => settle(h)).produce();
  refused(open, 1, /chatgpt\/p08: two readers disagree whether it recommends you\. Settle it in resolutions/);
  assert.doesNotMatch(open.stdout, /CERTIFIED/);
  refused(audit((h) => edit(h.config, (c) => { c.answers.buyers = []; })).produce(), 1, /answers\.buyers names no buyer prompt/);
  const h = audit();
  ok(h.produce());
  settle(h);
  refused(h.issue(), 1, /FAIL SEO-AEO-014[\s\S]*Not settled: chatgpt p08/);
});

test("a loss seen only in a repeat and a first answer nobody could judge are open by name", () => {
  const h = audit((h) => { again(h, "p01", "no"); again(h, "p01", "no", 3); again(h, "p02", "yes"); again(h, "p07", "no"); again(h, "p12", "no"); settle(h, { value: "unknown" }); }), made = h.produce();
  ok(made);
  const told = /Open: chatgpt p08 not judged, chatgpt p01 lost in a repeat[.\n]/;
  assert.match(made.stdout, told);
  assert.match(certify("explain", "--bundle", join(h.dir, NOW)).stdout, told);
  const { open, lost } = JSON.parse(readFileSync(h.at("answer-audit.json"), "utf8"));
  assert.deepEqual(open.map(({ prompt, why }) => [prompt, why]), [["p08", "not judged"], ["p01", "lost in a repeat"], ["p01", "lost in a repeat"]]);
  assert.deepEqual(lost.map(({ prompt }) => prompt), ["p07", "p09", "p10"]);
  for (const at of [0, 1]) {
    const left = readFileSync(h.at("answer-audit.json"), "utf8");
    edit(h.at("answer-audit.json"), (r) => { r.open.splice(at, 1); });
    refused(h.check(), 1, /FAIL SEO-AEO-014/);
    writeFileSync(h.at("answer-audit.json"), left);
  }
});

test("a prompt without an answer is UNKNOWN by name, and no answer to any buyer prompt is refused", () => {
  const h = audit((h) => silence(h, ({ prompt }) => ["p01", "p12"].includes(prompt))), made = h.produce();
  ok(made);
  assert.match(made.stdout, /9 of 10 buyer prompts answered on chatgpt\nUNKNOWN without a first answer: chatgpt p01, p12/);
  assert.match(certify("explain", "--bundle", join(h.dir, NOW)).stdout, /9 of 10 buyer prompts answered on chatgpt[\s\S]*UNKNOWN without a first answer: chatgpt p01, p12/);
  assert.deepEqual(JSON.parse(readFileSync(h.at("answer-audit.json"), "utf8")).unanswered, [{ engine: "chatgpt", prompt: "p01" }, { engine: "chatgpt", prompt: "p12" }]);
  edit(h.at("answer-audit.json"), (r) => { r.unanswered.shift(); });
  refused(h.check(), 1, /FAIL SEO-AEO-013/);
  refused(audit((h) => silence(h, buyer)).produce(), 1, /no buyer prompt has a first answer/);
});
