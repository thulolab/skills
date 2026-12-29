import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { figures, renderReport } from "../../skills/growth/thulolab-seo/scripts/scorecard/render.mjs";
import { byType, category, gain, matched, unitsOf } from "../../skills/growth/thulolab-seo/scripts/scorecard/score.mjs";
import { digest } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { fault, gateRows, gateSource, golden, goldenGate, makeConfig, pageRows, ROUTES, searchRows, snapshot, source, unitRow } from "./scorecard-fixture.mjs";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const expected = (name, text) => {
  const path = join(import.meta.dirname, "expected", name);
  if (process.env.UPDATE_EXPECTED) writeFileSync(path, text);
  assert.equal(text, readFileSync(path, "utf8"));
};
const rowsFor = (faults, eligible = {}) => gateRows(["A", "B"].map((u) => unitRow(u, "content", eligible[u] ?? ROUTES.slice(0, u === "A" ? 40 : 10))), faults);
const planned = () => rowsFor([...ROUTES.slice(0, 10).map((r) => fault("A", r)), ...ROUTES.slice(0, 5).map((r) => fault("B", r))]);

test("the acceptance report reads as agreed, and every fraction leads back to records", () => {
  const shot = golden(), report = analyze(shot);
  expected("scorecard.txt", renderReport(report));
  const list = figures(report);
  expected("scorecard.json", JSON.stringify(list.map(({ evidence, ...f }) => ({ ...f, evidence: evidence.length, records: digest(evidence, 12) })), null, 1) + "\n");
  const gate = new Set(shot.sources[0].rows.findings.map((f) => f.id)), captures = new Set(shot.sources[5].rows.captures.map((c) => c.id));
  for (const f of list) {
    if (["technical", "content"].includes(f.id)) for (const e of f.evidence) assert.ok(gate.has(e));
    if (f.id.startsWith("answers.")) { assert.equal(f.evidence.length, f.denominator); for (const e of f.evidence) assert.ok(captures.has(e)); }
  }
  assert.equal(list.find((f) => f.id === "answers.chatgpt.retrieved").value, 0.636364);
});

test("a category is the mean of its checks, never pooled pages", () => {
  const units = unitsOf(planned()), c = category(units, "content");
  assert.deepEqual(c.units.map((u) => u.value), [75, 50]);
  near(c.value, 62.5);
  assert.equal(c.affected.length, 10);
  const ids = (u) => [...units.find((x) => x.id === u).failed.values()].flatMap((f) => f.ids);
  near(gain(units, ids("A")).content, 12.5);
  near(gain(units, ids("B")).content, 25);
  assert.equal(gain(units, ids("B")).technical, null);
});

test("two faults on one page clear it only together", () => {
  const twice = [fault("A", "/", { message: "first" }), fault("A", "/", { message: "second" })];
  const units = unitsOf(rowsFor([...twice, ...ROUTES.slice(1, 10).map((r) => fault("A", r))]));
  near(gain(units, [twice[0].id]).content, 0);
  near(gain(units, [twice[1].id]).content, 0);
  near(gain(units, twice.map((f) => f.id)).content, 1.25);
  assert.equal(category(units, "content").units[0].failed, 10);
});

test("pages that leave are exits, not repairs", () => {
  const eight = { A: ROUTES.slice(0, 8), B: [] }, ten = { A: ROUTES.slice(0, 10), B: [] };
  const m = matched(unitsOf(rowsFor([fault("A", ROUTES[8]), fault("A", ROUTES[9])], ten)), unitsOf(rowsFor([], eight)), "content");
  near(m.raw, 20);
  near(m.matched, 0);
  near(m.residual, 20);
  assert.equal(m.departures.length, 2);
  const none = matched(unitsOf(rowsFor([], { A: ["/"], B: [] })), unitsOf(rowsFor([], { A: ["/pricing"], B: [] })), "content");
  assert.equal(none.matched, null);
  assert.match(none.reason, /no page is eligible/);
});

test("a repair and a regression are both reported when they cancel", () => {
  const all = { A: ROUTES.slice(0, 10), B: [] };
  const m = matched(unitsOf(rowsFor([fault("A", "/")], all)), unitsOf(rowsFor([fault("A", "/pricing")], all)), "content");
  near(m.matched, 0);
  near(m.repairs, 10);
  near(m.regressions, -10);
});

test("a new failure never raises a score, and each check weighs the same", () => {
  const sizes = [1, 7, 40, 100], units = sizes.map((n, i) => unitRow("U" + i, "technical", ROUTES.slice(0, n)));
  const clean = category(unitsOf(gateRows(units, [])), "technical").value;
  near(clean, 100);
  sizes.forEach((n, i) => {
    let last = clean;
    for (const r of ROUTES.slice(0, n)) {
      const faults = ROUTES.slice(0, ROUTES.indexOf(r) + 1).map((x) => fault("U" + i, x));
      const now = category(unitsOf(gateRows(units, faults)), "technical").value;
      assert.ok(now < last);
      last = now;
    }
    near(clean - last, 100 / sizes.length);
  });
});

test("a crash or an untested page hides the category instead of dropping the check", () => {
  const rows = planned();
  rows.units.push(unitRow("C", "content", ROUTES.slice(0, 5), { crashes: [{ route: "/", error: "rule crashed: boom" }] }));
  const shot = snapshot([gateSource(rows)], { config: makeConfig({ search: null, links: null, answers: null, brand: null }) });
  const report = analyze(shot);
  assert.equal(report.categories.content.value, null);
  assert.match(renderReport(report), /Content\s+not scored\s+C \/: rule crashed: boom/);
  assert.ok(report.tasks.every((t) => t.gain === null || t.gain.content === null));
  rows.units[2] = unitRow("C", "content", ROUTES.slice(0, 5), { evaluated: [0, 1] });
  assert.equal(category(unitsOf(rows), "content").status, "incomplete");
  rows.units[2] = unitRow("C", "content", ["/"]);
  rows.findings.push(fault("C", "/pricing"));
  assert.equal(category(unitsOf(rows), "content").status, "incomplete");
});

test("warnings, known and mixed failures are counted apart, and empty categories say so", () => {
  const rows = rowsFor([fault("A", "/", { tolerated: true }), fault("A", "/", { message: "new" }), fault("A", "/pricing", { tolerated: true }), fault("A", "/guide-01"), fault("A", "/guide-02", { severity: "warn" }), fault("A", "/guide-03", { severity: "warn", tolerated: true })]);
  const [a] = category(unitsOf(rows), "content").units;
  assert.deepEqual([a.failed, a.known, a.fresh, a.mixed, a.warned], [3, 1, 1, 1, 2]);
  assert.equal(category(unitsOf(rows), "technical").status, "not-applicable");
  assert.equal(category(unitsOf(rowsFor([], { A: [], B: ["/"] })), "content").checks, 1);
});

test("page types are scored from their own records", () => {
  const types = byType(unitsOf(planned()), "content", (r) => (ROUTES.indexOf(r) < 5 ? "first" : "rest"));
  near(types.find((t) => t.type === "first").value, 0);
  near(types.find((t) => t.type === "rest").value, 100 * (1 - 5 / 35 + 1) / 2);
});

test("builds with different checks, or with moved pages, are not compared as if they were the same", () => {
  const quiet = { search: null, links: null, answers: null, brand: null };
  const prior = { gate: { rows: goldenGate(true), types: { other2: ["/guide-01"] }, run: "x" } };
  const moved = analyze(snapshot([gateSource(goldenGate())], { config: makeConfig(quiet), prior }));
  assert.deepEqual(moved.categories.content.reclassified, ["/guide-01", "/guide-02"]);
  assert.equal(moved.categories.content.types.find((t) => t.type === "guide").matched, null);
  prior.gate.rows.registry.digest = "older";
  const changed = analyze(snapshot([gateSource(goldenGate())], { config: makeConfig(quiet), prior }));
  assert.equal(changed.categories.technical.change.matched, null);
  assert.match(changed.categories.technical.change.reason, /checks changed/);
});

test("exposure is the larger period sum, and a tier with uneven coverage is not ranked by it", () => {
  const rows = rowsFor([fault("A", "/guide-05"), fault("A", "/guide-06"), fault("B", "/guide-07")], { A: ROUTES, B: ROUTES });
  const run = (current, previous) => analyze(snapshot([gateSource(rows), source("search", searchRows("overall", [500, 5000], [500, 5000], { pages: { current: pageRows(current), previous: pageRows(previous) } }))], { config: makeConfig({ links: null, answers: null, brand: null }) })).tasks;
  const even = run([["/guide-05", 0, 9], ["/guide-06", 90, 100], ["/guide-07", 300, 400]], [["/guide-05", 100, 120], ["/guide-06", 0, 9], ["/guide-07", 1, 9]]);
  assert.equal(even.find((t) => t.unit === "A").exposure.clicks, 100);
  assert.equal(even[0].unit, "B");
  const uneven = run([["/guide-05", 0, 9], ["/guide-06", 90, 100]], [["/guide-05", 100, 120], ["/guide-06", 0, 9]]);
  assert.ok(uneven.every((t) => !t.exposureRanked));
  assert.equal(uneven[0].unit, "A");
});
