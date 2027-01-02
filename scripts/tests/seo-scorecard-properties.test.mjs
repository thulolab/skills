import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { matched, restrict, unitsOf } from "../../skills/growth/thulolab-seo/scripts/scorecard/score.mjs";
import { digest } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { fault, golden, goldenGate } from "./scorecard-fixture.mjs";
import { judge, world } from "./seo-scorecard-cases.mjs";

const worlds = Array.from({ length: 60 }, (_, i) => world(i + 1)).flat();
const near = (a, b) => Math.abs(a - b) < 1e-9;
const CATEGORIES = ["technical", "content"];

test("the proved checker accepts every report of 180 random runs in a row of three", () => {
  const answers = judge(worlds);
  assert.equal(answers.length, worlds.length);
  const refused = answers.map((a, i) => ({ ...a, i })).filter((a) => a.verdict !== "accepted");
  assert.deepEqual(refused, []);
});

test("a run stored before the newer search and answer rules is accepted as it was", () => {
  const older = worlds.slice(0, 45).map(([snap]) => { const { search, answers, index, ...policy } = snap.policy, made = { ...snap, policy: { ...policy, search: 1 } }; assert.ok(search > 1 && answers > 1 && index); return [made, analyze(made)]; });
  assert.deepEqual(judge(older).filter((a) => a.verdict !== "accepted"), []);
});

test("random runs reach the cases the rules are about", () => {
  const reports = worlds.map(([, report]) => report), some = (is) => assert.ok(reports.some(is), String(is));
  for (const status of ["complete", "incomplete", "unavailable"]) some((r) => r.categories.technical.status === status);
  for (const list of ["closed", "superseded", "carried"]) some((r) => r[list].length);
  some((r) => r.exceptions.open.length);
  some((r) => r.ai?.withheld);
  some((r) => r.ai && !r.ai.withheld);
  some((r) => r.categories.content.change.matched && !near(r.categories.content.change.residual, 0));
  some((r) => /checks changed/.test(r.categories.content.change.reason));
  some((r) => r.brand?.clicks.current.unknown > 0);
  some((r) => r.links.providers[0].tenantRated.length);
  some((r) => r.links.providers[0].good && r.links.providers[0].expired);
  some((r) => r.sources.some((s) => s.status === "stale"));
  for (const verdict of ["investigate-site", "investigate-pages", "UNKNOWN"]) some((r) => r.watch.answer.verdict === verdict);
  for (const kind of ["lost", "unread", "kept", "gained", "still-out", "no-history", "removed"]) some((r) => r.watch.answer.pages.some((page) => page.class === kind));
  for (const list of ["closed", "superseded", "carried"]) some((r) => r[list].some((item) => item.member.startsWith("index|")));
  some((r) => r.next.index.length === 2 && !r.next.index[1].whole);
});

test("scores and gains stay in range, and every change is its two parts", () => {
  for (const [, report] of worlds) for (const name of CATEGORIES) {
    const { value, change } = report.categories[name];
    if (value !== null) assert.ok(value >= 0 && value <= 100);
    for (const gain of [...report.tasks.map((t) => t.gain), report.batch?.top, report.batch?.all].filter(Boolean)) {
      assert.equal(gain[name] === null, value === null);
      if (value !== null) assert.ok(gain[name] >= 0 && gain[name] <= 100 - value + 1e-9);
    }
    if (change.matched !== null) assert.ok(near(change.raw, change.matched + change.residual) && near(change.matched, change.repairs + change.regressions));
  }
});

test("a run gives the same report again from its stored bytes", () => {
  for (const [snap, report] of worlds.slice(0, 60)) assert.equal(digest(analyze(JSON.parse(JSON.stringify(snap)))), digest(report));
});

test("a skipped page, a crash, a repeated finding and a changed rule cannot help a score", () => {
  const scoreOf = (change) => { const s = golden(), gate = s.sources[0]; change(gate.rows); gate.inputDigest = digest({ source: gate.source, site: gate.site, provider: gate.provider, scope: gate.scope, window: gate.window, observedAt: gate.observedAt, rows: gate.rows }); return analyze(s).categories.content; };
  const was = scoreOf(() => {}), unit = (g) => g.units.find((u) => u.category === "content");
  assert.ok(was.value < 100);
  const skipped = scoreOf((g) => { unit(g).evaluated = unit(g).evaluated.slice(1); }), crashed = scoreOf((g) => { unit(g).crashes = [{ route: "/", error: "broke" }]; });
  for (const made of [skipped, crashed]) assert.deepEqual([made.value, made.status, made.metric.comparison.value], [null, "incomplete", null]);
  const again = scoreOf((g) => { const f = g.findings.find((x) => x.unit === unit(g).id); g.findings.push({ ...fault(f.unit, f.route, { message: "said twice" }) }); });
  assert.equal(again.value, was.value);
  const changed = scoreOf((g) => { g.registry.digest = "registry-2"; });
  assert.deepEqual([changed.value, changed.change.raw, changed.change.matched], [was.value, null, null]);
  const none = matched(restrict(unitsOf(goldenGate(true)), () => false), restrict(unitsOf(goldenGate()), () => false), "content");
  assert.deepEqual([none.raw, none.matched], [null, null]);
});

const task = (r, is) => r.tasks.find(is);
const PLANTED = [
  ["SEO-SC-001", "a score one point higher", (r) => { r.categories.content.value += 1; }],
  ["SEO-SC-001", "a score above a hundred", (r) => { r.categories.technical.value = 100.5; }],
  ["SEO-SC-001", "an unfinished category for a finished one", (r) => { Object.assign(r.categories.content, { value: null, status: "incomplete" }); }],
  ["SEO-SC-003", "a better page type", (r) => { r.categories.content.types[0].value = 99; }],
  ["SEO-SC-003", "a page type left out", (r) => { r.categories.content.types.pop(); }],
  ["SEO-SC-004", "a kinder change", (r) => { r.categories.content.change.raw += 0.5; }],
  ["SEO-SC-004", "regressions hidden in the rest", (r) => { const c = r.categories.content.change; c.residual += c.regressions; c.matched -= c.regressions; c.regressions = 0; }],
  ["SEO-SC-006", "a larger gain", (r) => { task(r, (t) => t.gain).gain.content += 3; }],
  ["SEO-SC-006", "a larger gain for the whole batch", (r) => { r.batch.all.technical = 50; }],
  ["SEO-SC-007", "more clicks at stake", (r) => { task(r, (t) => t.exposure).exposure.clicks += 100; }],
  ["SEO-SC-007", "a task made critical", (r) => { task(r, (t) => !t.critical).critical = true; }],
  ["SEO-SC-008", "two tasks swapped", (r) => { r.tasks.push(r.tasks.splice(-2, 1)[0]); }],
  ["SEO-SC-009", "a broken link taken out of its task", (r) => { task(r, (t) => t.kind === "broken-link").members.pop(); }],
  ["SEO-SC-010", "work closed that was never open", (r) => { r.closed.push({ task: "T1", title: "x", member: "u|/|1", since: "2026-12-01" }); }],
  ["SEO-SC-011", "more clicks", (r) => { r.search.clicks.value += 1; }],
  ["SEO-SC-011", "a kinder trend", (r) => { r.search.clicks.comparison.relative = 9; }],
  ["SEO-SC-012", "a loss left out", (r) => { r.search.pages.losses.pop(); }],
  ["SEO-SC-013", "AI clicks above the total", (r) => { r.ai.clicks.value = 1e6; }],
  ["SEO-SC-014", "unknown clicks called other", (r) => { const c = r.brand.clicks.current; c.other += c.unknown; c.unknown = 0; }],
  ["SEO-SC-015", "an expired rating that counts", (r) => { Object.assign(r.links.providers[0].domains.find((d) => d.status === "pending"), { status: "rated", rating: "good" }); }],
  ["SEO-SC-016", "a domain missing from the queue", (r) => { r.links.providers[0].queue.pop(); }],
  ["SEO-SC-017", "a partial source that looks finished", (r) => { r.gaps = []; r.status = "complete"; }],
  ["SEO-SC-017", "a partial report called complete", (r) => { r.status = "complete"; }],
];

test("every planted fault in a real report is refused under its rule", () => {
  const snap = golden();
  const pairs = PLANTED.map(([, , plant]) => { const report = structuredClone(analyze(snap)); plant(report); return [snap, report]; });
  assert.deepEqual(judge([[snap, analyze(snap)]]), [{ verdict: "accepted" }]);
  assert.deepEqual(judge(pairs).map((a, i) => [a.property, PLANTED[i][1]]), PLANTED.map(([property, name]) => [property, name]));
});

test("earlier work that is dropped, closed early or dated anew is refused", () => {
  const at = worlds.findIndex(([, report]) => report.carried.length), [snap, report] = worlds[at];
  const edit = (plant) => { const made = structuredClone(report); plant(made); return [snap, made]; };
  const first = report.carried[0];
  const answers = judge([edit((r) => { r.carried.shift(); }), edit((r) => { r.closed.push(r.carried.shift()); }), edit((r) => { r.next.ledger[first.task].members[first.member] = "2026-12-29T"; })]);
  assert.deepEqual(answers.map((a) => a.property), ["SEO-SC-010", "SEO-SC-010", "SEO-SC-010"]);
});

test("a report of another run, site or day and a changed run are unreadable", () => {
  const snap = golden(), report = analyze(snap);
  const answers = judge([[snap, { ...report, run: "other" }], [snap, { ...report, site: "other" }], [snap, { ...report, clock: "2026-12-30T00:00:00.000Z" }], [snap, { ...report, tasks: null }], [snap, { ...report, search: { ...report.search, windows: {} } }]]);
  assert.deepEqual(answers.map((a) => a.verdict), Array(5).fill("malformed"));
});
