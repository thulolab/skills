import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { saveRun, stateFor, writeHistory } from "../../skills/growth/thulolab-seo/scripts/scorecard/store.mjs";
import { stateOf } from "../../skills/growth/thulolab-seo/scripts/index-snapshot.mjs";
import { makeConfig } from "./scorecard-fixture.mjs";
import { change, inFolder, source } from "./seo-bundles.mjs";

const OLDER = "20261201T120000Z-aaaaaa", NEWER = "20261229T120000Z-bbbbbb";
const pages = (left) => Array.from({ length: 25 }, (_, index) => ({ url: `https://example.com/p${index}`, verdict: index < left ? "PASS" : "NEUTRAL", coverage: index < left ? "Submitted and indexed" : "Crawled - currently not indexed", robots: "ALLOWED", indexing: "INDEXING_ALLOWED", fetch: "SUCCESSFUL" }));
const windows = { current: { start: "2026-11-29", end: "2026-12-26" }, previous: { start: "2026-11-01", end: "2026-11-28" } };
const search = (more = {}) => ({ source: "search", method: "search-analytics-api", reasons: [], rows: { request: { property: "sc-domain:example.com", type: "web", country: null, device: null }, windows, totals: { current: { clicks: 900, impressions: 20000 }, previous: { clicks: 1000, impressions: 20000 } }, days: { current: { rows: [], missing: [] }, previous: { rows: [], missing: [] } }, ...more } });
const run = (id, day, sources) => ({ run: id, clock: `${day}T12:00:00.000Z`, sources });

const withRuns = (sources, work) => inFolder((home) => {
  const site = join(home, "site"), env = { ...process.env, SCORECARD_HOME: join(home, "state") }, out = join(home, "reading");
  mkdirSync(join(site, "seo"), { recursive: true });
  writeFileSync(join(site, "seo/scorecard.config.json"), JSON.stringify(makeConfig()));
  const state = stateFor("example", env);
  writeHistory(state, {});
  saveRun(state, run(OLDER, "2026-12-01", [{ source: "index", rows: pages(25), observedAt: "2026-12-01T12:00:00.000Z" }]));
  saveRun(state, run(NEWER, "2026-12-29", sources));
  const node = (...args) => spawnSync(process.execPath, args, { encoding: "utf8", env });
  return work({ out, take: (from = OLDER) => node(join(source, "index-snapshot.mjs"), "--site", site, "--from", from, "--out", out), read: (name) => JSON.parse(readFileSync(join(out, name), "utf8")) });
});

test("two stored runs become two readings, and pages that left the index are found", () => withRuns([search(), { source: "index", rows: pages(20), observedAt: "2026-12-29T12:00:00.000Z" }], ({ out, take, read }) => {
  const made = take();
  assert.equal(made.status, 0, made.stderr);
  assert.match(made.stdout, /Still to type: index in both files/);
  assert.deepEqual([read("baseline.json").traffic.clicks, read("current.json").traffic.clicks, read("current.json").index], [1000, 900, null]);
  const told = spawnSync("python3", ["-I", "-B", join(source, "index-loss.py"), out, "--site", "example.com", "--as-of", "2026-12-30"], { encoding: "utf8" });
  assert.equal(told.status, 0, told.stderr);
  const report = JSON.parse(told.stdout);
  assert.equal(report.verdict, "investigate-site");
  assert.equal(report.pages.filter((page) => page.class === "lost").length, 5);
  change(join(out, "baseline.json"), (value) => { value.index = { method: "typed", complete: true, indexed: 1, eligible: 1 }; });
  const again = take();
  assert.equal(again.status, 2);
  assert.match(again.stderr, /already holds baseline\.json/);
  assert.equal(read("baseline.json").index.method, "typed");
}));

test("an inspection that stopped and a period with gaps stay partial", () => withRuns([search({ days: { current: { rows: [], missing: ["2026-12-20"] }, previous: { rows: [], missing: [] } } }), { source: "index", rows: pages(25).slice(0, 9), observedAt: "2026-12-29T12:00:00.000Z" }], ({ out, take, read }) => {
  assert.equal(take().status, 0);
  assert.equal(read("current.json").traffic.complete, false);
  const { signals, verdict } = JSON.parse(spawnSync("python3", ["-I", "-B", join(source, "index-loss.py"), out, "--site", "example.com", "--as-of", "2026-12-30"], { encoding: "utf8" }).stdout);
  assert.deepEqual([verdict, signals.inspected.reason, signals.clicks.reason, signals.indexed.reason], ["UNKNOWN", "partial", "partial", "no-reading"]);
}));

test("a total nobody read is null, and an unknown run is refused", () => withRuns([search({ totals: { current: { clicks: null, impressions: null }, previous: { clicks: 5, impressions: 9 } } })], ({ take, read }) => {
  assert.match(take("20200101T000000Z-cccccc").stderr, /no run 20200101T000000Z-cccccc/);
  assert.equal(take().status, 0);
  assert.deepEqual([read("current.json").traffic, read("current.json").pages], [null, null]);
}));

test("Google's answers map to one state each", () => {
  const states = [
    [{ verdict: "PASS", coverage: "Indexed, not submitted in sitemap" }, "indexed"], [{ verdict: null }, "not-read"], [{ verdict: "VERDICT_UNSPECIFIED" }, "not-read"],
    [{ verdict: "NEUTRAL", coverage: "Discovered - currently not indexed" }, "discovered"], [{ verdict: "NEUTRAL", coverage: "URL is unknown to Google" }, "unknown-to-google"],
    [{ verdict: "NEUTRAL", robots: "DISALLOWED" }, "blocked"], [{ verdict: "NEUTRAL", indexing: "BLOCKED_BY_META_TAG", coverage: "Excluded by 'noindex' tag" }, "blocked"],
    [{ verdict: "FAIL", fetch: "NOT_FOUND" }, "broken"], [{ verdict: "NEUTRAL", fetch: "SUCCESSFUL", coverage: "Page with redirect" }, "broken"],
    [{ verdict: "NEUTRAL", coverage: "Duplicate without user-selected canonical" }, "duplicate"], [{ verdict: "NEUTRAL", coverage: "Entdeckt" }, "other"],
  ];
  for (const [row, state] of states) assert.equal(stateOf(row), state, JSON.stringify(row));
});
