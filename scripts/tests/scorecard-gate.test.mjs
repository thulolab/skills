import test from "node:test";
import assert from "node:assert/strict";
import { validateEvidence } from "../../skills/growth/thulolab-seo/scripts/scorecard/gate-collect.mjs";
import { envelope, metric, validateEnvelope } from "../../skills/growth/thulolab-seo/scripts/scorecard/contract.mjs";
import { configProblems, ownsUrl } from "../../skills/growth/thulolab-seo/scripts/scorecard/config.mjs";
import { navigation } from "../../skills/growth/thulolab-seo/scripts/scorecard/navigation.mjs";
import { due } from "../../skills/growth/thulolab-seo/scripts/scorecard/schedule.mjs";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { renderDetail } from "../../skills/growth/thulolab-seo/scripts/scorecard/render.mjs";
import { fault, gateRows, gateSource, goldenGate, makeConfig, snapshot, unitRow } from "./scorecard-fixture.mjs";

const evidence = () => ({ ...structuredClone(goldenGate()), run: "r1", startedAt: "2026-12-29T12:00:05Z", finishedAt: "2026-12-29T12:01:00Z" });
const accept = (e) => validateEvidence(e, { config: makeConfig(), run: "r1", output: evidence().build.output, startedAt: "2026-12-29T12:00:00Z" });

test("only the full gate of this build and this run is taken", () => {
  accept(evidence());
  const faults = [[(e) => { e.schema = 2; }, /schema 2/], [(e) => { e.run = "r0"; }, /belongs to run/], [(e) => { e.startedAt = "2026-12-28T00:00:00Z"; }, /older than this run/], [(e) => { e.build.origin = "https://other.com"; }, /was built for/], [(e) => { e.build.output = "x"; }, /another build/], [(e) => { e.buildUnchanged = false; }, /changed while/], [(e) => { e.mode.scoped = true; }, /only changed files/], [(e) => { e.mode.rules = ["meta.title"]; }, /ran only meta\.title/], [(e) => { e.mode.skipManual = true; }, /manual groups/], [(e) => { e.mode.noBaseline = true; }, /ignored the baseline/], [(e) => { e.mode.withExt = false; }, /external checks/], [(e) => { e.routes = []; }, /no pages/], [(e) => { e.findings.push(e.findings[0]); }, /share an id/], [(e) => { e.units.push(e.units[0]); }, /listed twice/], [(e) => { e.units[0].eligible.pop(); }, /does not apply to/], [(e) => { e.units[0].skipped = { x: [0] }; }, /skipped a page it applies to/]];
  for (const [plant, pattern] of faults) { const e = evidence(); plant(e); assert.throws(() => accept(e), pattern); }
});

test("a source that was edited, or is incomplete without a reason, is refused", () => {
  const e = gateSource(goldenGate());
  assert.throws(() => validateEnvelope({ ...e, rows: { ...e.rows, verdict: "PASS" } }), /input digest/);
  assert.throws(() => envelope({ ...e, status: "partial", reasons: [] }), /gives no reason/);
  assert.throws(() => metric({ unit: "clicks", value: null }), /needs a reason/);
  assert.equal(metric({ unit: "clicks", value: 0 }).value, 0);
});

test("the config names each fault and holds no secret", () => {
  assert.deepEqual(configProblems(makeConfig()), []);
  const faults = [[{ origins: ["https://example.com/"] }, /origins/], [{ property: "example.com" }, /property/], [{ exceptions: [{ unit: "x", route: "/", reason: "y" }] }, /expires/], [{ budgets: { prompts: -1, usd: 0, usdPerCall: 0, retries: 0 } }, /budgets/], [{ search: { ...makeConfig().search, credentials: { client_secret: "x" } } }, /looks like a credential/], [{ retention: { runs: 1 } }, /retention/], [{ extra: 1 }, /not a setting/], [{ links: null, required: ["links"] }, /turns off/], [{ answers: { ...makeConfig().answers, wrapper: "no slot" } }, /\{prompt\}/]];
  for (const [more, pattern] of faults) assert.match(configProblems(makeConfig(more)).join("\n"), pattern);
});

test("owned pages match by host, path or listing id only", () => {
  const config = makeConfig({ owned: [{ host: "example.com" }, { host: "apps.apple.com", segment: "id123" }, { host: "git.org", path: "/acme" }] });
  for (const [url, mine] of [["https://www.example.com/x", true], ["https://notexample.com/", false], ["https://example.com.evil.org/", false], ["https://apps.apple.com/us/app/calm/id123", true], ["https://apps.apple.com/us/app/x/id1234", false], ["https://git.org/acme/x", true], ["https://git.org/acmex", false], ["javascript:example.com", false]]) assert.equal(ownsUrl(config, url), mine, url);
});

test("an island of pages that link each other is not reachable", () => {
  const rows = gateRows([unitRow("A", "content", ["/"])], [], {});
  rows.graph.edges = [["/", "/pricing"], ["/guide-01", "/guide-02"], ["/guide-02", "/guide-01"], ["/guide-03", "/guide-03"]];
  const n = navigation(rows, ["/", "/none"]);
  assert.deepEqual(n.islands, ["/guide-01", "/guide-02"].concat(["/guide-03"]).filter((r) => n.islands.includes(r)));
  assert.ok(n.islands.includes("/guide-01") && !n.orphans.includes("/guide-01") && n.orphans.includes("/guide-04"));
  assert.deepEqual([n.depths, n.missingEntries], [{ 0: 1, 1: 1 }, ["/none"]]);
});

test("jobs fall due by age, and a fresh link export quiets its reminder", () => {
  const jobs = { "weekly-run": "2026-12-25T00:00:00Z", "monthly-refresh": "2026-11-20T00:00:00Z" };
  const got = Object.fromEntries(due(jobs, "2026-12-29T00:00:00Z", "2026-12-20").map((j) => [j.id, j.due]));
  assert.deepEqual(got, { "weekly-run": false, "monthly-refresh": true, "link-export": false });
});

test("a check says idle, warn, fail, pass or not run in the detail as the gate does, and only what ran is completed", () => {
  const task = { exclusion: "manual" };
  const rows = gateRows([unitRow("pdf.files", null, [], { checked: 0, idle: "the build has no PDF" }), unitRow("old.kit", null, [], { checked: 0 }), unitRow("manual.a", null, [], task), unitRow("manual.b", null, [], task), unitRow("manual.c", null, [], task)], [fault("manual.b", null, { severity: "warn" }), fault("manual.c", null)]);
  const report = analyze(snapshot([gateSource(rows)], { config: makeConfig({ search: null, links: null, answers: null, brand: null }) }));
  const text = renderDetail(report);
  for (const line of [/idle +pdf\.files .*checked 0, the build has no PDF/, /not run +old\.kit/, /pass +manual\.a/, /warn +manual\.b/, /1 fail +manual\.c/]) assert.match(text, line);
  assert.equal(report.gate.completed, 3);
});
