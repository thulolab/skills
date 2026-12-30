import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { classifier, classifyQueries, split } from "../../skills/growth/thulolab-seo/scripts/scorecard/brand.mjs";
import { configProblems } from "../../skills/growth/thulolab-seo/scripts/scorecard/config.mjs";
import { exitCode } from "../../skills/growth/thulolab-seo/scripts/scorecard/commands.mjs";
import { renderReport } from "../../skills/growth/thulolab-seo/scripts/scorecard/render.mjs";
import { change } from "../../skills/growth/thulolab-seo/scripts/scorecard/search.mjs";
import { client, hosts, readCredential, requestKey } from "../../skills/growth/thulolab-seo/scripts/scorecard/search-api.mjs";
import { collectSearch, inspectUrls } from "../../skills/growth/thulolab-seo/scripts/scorecard/search-collect.mjs";
import { datesIn } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { searchWindows, windowsEnding } from "../../skills/growth/thulolab-seo/scripts/scorecard/windows.mjs";
import { gateSource, goldenGate, makeConfig, NOW, searchRows, snapshot, source, WINDOWS } from "./scorecard-fixture.mjs";

const quiet = { links: null, answers: null };
const reply = (status, body) => ({ ok: status === 200, status, json: async () => body });
const DATA = { overall: { current: [1620, 84000], previous: [600, 40000] }, generativeAi: { current: [80, 4000], previous: [40, 2500] } };
const row = (keys, [clicks, impressions]) => ({ keys, clicks, impressions, ctr: 0, position: 3 });

function google(override = () => null, windows = WINDOWS) {
  const seen = [];
  const send = async (url, { body }) => {
    const b = JSON.parse(body);
    seen.push({ url, ...b });
    const special = override(b, url);
    if (special) return special;
    const dimension = b.dimensions?.[0], period = b.startDate === windows.previous.start ? "previous" : "current", total = DATA[b.scope][period];
    if (b.dataState === "all") return reply(200, { rows: [], metadata: { first_incomplete_date: "2026-12-26" } });
    if (!dimension) return reply(200, { rows: [row([], total)], responseAggregationType: "byProperty" });
    if (dimension === "date") return reply(200, { rows: datesIn(windows[period]).map((d, i) => row([d], i ? [0, 0] : total)) });
    if (dimension === "brandedClassification") return reply(200, { rows: period === "current" ? [row(["BRANDED"], [150, 6000]), row(["NON_BRANDED"], [1350, 70000])] : [row(["BRANDED"], [120, 5000]), row(["NON_BRANDED"], [480, 30000])] });
    if (dimension === "page") return reply(200, { rows: b.startRow ? [] : [row(["https://example.com/pricing"], [5, 50])] });
    return reply(200, { rows: [row(["calm lock"], [5, 50])] });
  };
  return { seen, connect: async () => client({ property: "sc-domain:example.com", token: "t", at: hosts(""), send }) };
}
const live = makeConfig({ ...quiet, search: { ...makeConfig().search, credentials: { env: "X" } } });
const collect = async (fake, config = live, now = NOW) => Object.fromEntries((await collectSearch({ config, base: "/nowhere", now, connect: fake.connect })).map((e) => [e.source, e]));
const report = (sources, config = live) => analyze(snapshot([gateSource(goldenGate()), ...Object.values(sources)], { config }));

test("windows are two adjacent 28-day blocks of settled Pacific days", () => {
  assert.deepEqual(searchWindows("2026-12-29T05:00:00Z", 3).current, { start: "2026-11-28", end: "2026-12-25" });
  assert.equal(searchWindows("2026-12-29T09:00:00Z", 3).current.end, "2026-12-26");
  assert.equal(searchWindows(NOW, 3, "2026-12-24").current.end, "2026-12-23");
  const { current, previous } = WINDOWS;
  assert.deepEqual([datesIn(current).length, datesIn(previous).length, previous.end], [28, 28, "2026-11-27"]);
});

test("the API gives totals, AI as a subset, and a brand split with its own coverage", async () => {
  const fake = google(), r = report(await collect(fake));
  assert.equal(r.search.clicks.value, 1620);
  assert.equal(r.ai.clicks.value, 80);
  assert.equal(r.brand.method, "native");
  assert.equal(r.brand.clicks.current.unknown, 120);
  assert.equal(r.brand.clicks.current.share, 0.1);
  assert.equal(r.brand.clicks.previous.share, 0.2);
  assert.equal(r.brand.clicks.branded.relative, 0.25);
  assert.match(renderReport(r), /Search\s+84,000 impressions\s+1,620 clicks/);
  for (const q of fake.seen.filter((q) => q.startRow !== undefined && !q.dimensions)) assert.equal(q.aggregationType, "byProperty");
  assert.ok(fake.seen.filter((q) => q.scope === "generativeAi").every((q) => ["page", "date", "country", "device", undefined].includes(q.dimensions?.[0])));
});

test("the same request in two scopes is never answered from one cache entry", async () => {
  const body = { startDate: "2026-12-01", endDate: "2026-12-02" };
  assert.notEqual(requestKey("p", body), requestKey("p", { ...body, scope: "generativeAi" }));
  assert.equal(requestKey("p", body), requestKey("p", { ...body, scope: "overall" }));
  assert.notEqual(requestKey("p", body), requestKey("p", { ...body, aggregationType: "byPage" }));
  const fake = google(), api = await fake.connect(), base = { startDate: WINDOWS.current.start, endDate: WINDOWS.current.end };
  const [a, b] = [await api.query(base), await api.query({ ...base, scope: "generativeAi" })];
  assert.deepEqual([a.rows[0].clicks, b.rows[0].clicks], [1620, 80]);
  await api.query(base);
  assert.equal(fake.seen.length, 2);
});

test("windows before a start date give a reason and no zero", async () => {
  const early = "2026-07-08T12:00:00Z", windows = searchWindows(early, 3);
  assert.ok(windows.previous.start < "2026-05-18" && windows.current.start > "2026-05-18");
  const fake = google((b) => (b.dataState === "all" ? reply(200, { rows: [] }) : null), windows);
  const got = await collect(fake, live, early);
  assert.deepEqual(got.ai.rows.totals.previous, { clicks: null, impressions: null });
  assert.equal(got.ai.rows.totals.current.clicks, 80);
  assert.ok(got.ai.reasons.some((r) => r.code === "before-start"));
  assert.ok(!fake.seen.some((q) => q.scope === "generativeAi" && q.startDate < "2026-05-18"));
  const old = "2026-03-30T12:00:00Z", then = searchWindows(old, 3);
  const brandless = await collect(google((b) => (b.dataState === "all" ? reply(200, { rows: [] }) : null), then), live, old);
  assert.equal(brandless.ai.status, "unavailable");
  assert.equal(brandless.brand.rows.native.previous, null);
  const both = analyze(snapshot([gateSource(goldenGate(), { observedAt: old, collectedAt: old }), ...Object.values(brandless)], { config: live, clock: old }));
  assert.match(renderReport(both), /Brand clicks.*aliases/);
  assert.match(both.brand.method, /^aliases-v1-/);
  assert.notEqual(both.brand.clicks.previous, null);
});

test("absent rows, an unsupported scope and measured zeros stay different", async () => {
  const absent = await collect(google((b) => (b.scope === "generativeAi" && !b.dimensions ? reply(200, { rows: [] }) : null)));
  assert.equal(absent.ai.rows.totals.current.clicks, null);
  assert.match(absent.ai.reasons[0].text, /does not prove zero/);
  const refused = google((b) => (b.scope === "generativeAi" ? reply(400, { error: { message: "scope not supported" } }) : null)), got = await collect(refused);
  assert.equal(got.ai.status, "unavailable");
  assert.equal(got.ai.reasons[0].code, "unsupported");
  assert.equal(got.search.status, "complete");
  assert.equal(report(got).search.clicks.value, 1620);
  const zero = report(await collect(google((b) => (b.scope === "generativeAi" && !b.dimensions ? reply(200, { rows: [row([], [0, 900])], responseAggregationType: "byProperty" }) : null))));
  assert.equal(zero.ai.clicks.value, 0);
  assert.equal(zero.ai.ctr.value, 0);
});

test("AI above the total, or aggregated another way, is withheld and the total stays", async () => {
  const above = report(await collect(google((b) => (b.scope === "generativeAi" && !b.dimensions ? reply(200, { rows: [row([], [1700, 90000])], responseAggregationType: "byProperty" }) : null))));
  assert.equal(exitCode(above, live, false), 1);
  assert.equal(above.sources.find((s) => s.source === "ai").status, "invalid");
  assert.match(above.ai.withheld, /more than the/);
  assert.equal(above.ai.clicks.value, null);
  assert.equal(above.search.clicks.value, 1620);
  assert.equal(above.brand.clicks.current.branded, 150);
  assert.ok(above.gaps.some((g) => g.reasons.some((r) => r.code === "reconcile")));
  const other = report(await collect(google((b) => (b.scope === "generativeAi" && !b.dimensions ? reply(200, { rows: [row([], [80, 4000])], responseAggregationType: "byPage" }) : null))));
  assert.match(other.ai.withheld, /aggregated/);
});

test("quota, access and network faults are named with what to do next, and leak no token", async () => {
  for (const [status, body, code] of [[429, {}, "quota"], [403, { error: { errors: [{ reason: "quotaExceeded" }], message: "x" } }, "quota"], [401, { error: { message: "Bearer abcdefghijklmnopqrstuvwxyz" } }, "auth"], [403, { error: { message: "no permission" } }, "auth"]]) {
    const got = await collect(google(() => reply(status, body)));
    assert.equal(got.search.status, "unavailable");
    assert.equal(got.search.reasons[0].code, code);
    assert.doesNotMatch(JSON.stringify(got), /abcdefghijkl/);
  }
  const down = await collect({ connect: async () => client({ property: "p", token: "t", at: hosts(""), send: async () => { throw new TypeError("fetch failed"); } }) });
  assert.equal(down.search.reasons[0].code, "network");
  assert.throws(() => hosts("https://evil.example"), /only point at this machine/);
  assert.throws(() => readCredential({ env: "NOT_SET" }, {}), /NOT_SET/);
  const late = await collect(google((b) => (b.dimensions?.[0] === "page" ? reply(429, {}) : null)));
  assert.equal(late.search.status, "partial");
  assert.equal(late.search.rows.totals.current.clicks, 1620);
});

test("inspection stops at the quota and keeps what it read", async () => {
  let n = 0;
  const connect = async () => client({ property: "p", token: "t", at: hosts(""), send: async () => (++n > 2 ? reply(429, {}) : reply(200, { inspectionResult: { indexStatusResult: { verdict: "PASS", coverageState: "Submitted and indexed" } } })) });
  const got = await inspectUrls({ config: live, now: NOW, urls: ["https://example.com/a", "https://example.com/b", "https://example.com/c"], connect });
  assert.equal(got.status, "partial");
  assert.equal(got.rows.length, 2);
});

test("brand names match whole tokens in order, and unclear names stay unknown", () => {
  const { classify } = classifier({ aliases: [{ text: "Calm Lock" }, { text: "focus", ambiguous: true }, { text: "🦉 app" }, { text: "c++ lock" }], exclude: ["calm lock and key"] }, "en");
  const want = { "calm lock": "branded", "  CALM  LOCK?": "branded", "lock calm": "other", "calmlock": "other", "calm locksmith": "other", "calm lock and key": "other", "calm lock and key calm lock": "branded", "focus timer": "unknown", "🦉 app": "branded", "c lock": "other", "best c++ lock": "branded" };
  for (const [query, kind] of Object.entries(want)) assert.equal(classify(query), kind, query);
  const rows = [{ query: "caf\u00e9 calm lock", clicks: 1, impressions: 2 }, { query: "cafe\u0301 calm lock ", clicks: 2, impressions: 3 }];
  assert.deepEqual(classifyQueries(rows, makeConfig().brand, "en").branded, { queries: 1, clicks: 3, impressions: 5 });
  assert.match(configProblems(makeConfig({ brand: { aliases: [{ text: "Calm" }, { text: "calm " }], exclude: [] } })).join(), /twice/);
  assert.match(configProblems(makeConfig({ brand: { aliases: [{ text: "Calm" }], exclude: ["calm"] } })).join(), /both a brand alias and an exclusion/);
});

test("the split keeps omitted queries unknown and refuses a negative rest", () => {
  assert.equal(split(1620, 150, 1350).unknown, 120);
  assert.equal(split(100, 60, 50).reason.code, "negative-residual");
  assert.equal(split(100, 60, null).reason.code, "missing-class");
  assert.equal(split(0, 0, 0).share, null);
  assert.equal(change(5, 0).note, "new");
  assert.equal(change(5, 0).relative, null);
  const only = report({ search: source("search", searchRows("overall", [1620, 84000], [600, 40000])), brand: source("brand", { native: { current: { branded: { clicks: 150, impressions: 10 }, other: { clicks: null, impressions: null } }, previous: null }, exports: { current: null, previous: null } }) }, makeConfig({ ...quiet, brand: { aliases: [], exclude: [] } }));
  assert.equal(only.brand, null);
});

const csv = (head, rows) => [head, ...rows.map((r) => r.join(","))].join("\n") + "\n";
function exports(list) {
  const base = mkdtempSync(join(tmpdir(), "scorecard-imports-")), folder = join(base, "seo/scorecard/search");
  mkdirSync(folder, { recursive: true });
  list.forEach(({ total, window = WINDOWS.current, cells = null, extra = {}, drop = 0 }, i) => {
    writeFileSync(join(folder, `Dates-${i}.csv`), csv("Date,Clicks,Impressions,CTR,Position", datesIn(window).slice(drop).map((d, k) => [d, ...(cells?.(k) ?? (k ? [0, 0] : [`"${total[0].toLocaleString("en-US")}"`, `"${total[1].toLocaleString("en-US")}"`])), "1%", "3"])));
    writeFileSync(join(folder, `Pages-${i}.csv`), csv("Top pages,Clicks,Impressions,CTR,Position", [["https://example.com/pricing", 5, 50, "10%", 3]]));
    writeFileSync(join(folder, `x${i}.import.json`), JSON.stringify({ version: 1, kind: "search", property: "sc-domain:example.com", scope: "overall", type: "web", country: null, device: null, aggregation: "byProperty", dataState: "final", brand: null, window, exportedAt: "2026-12-29T10:00:00Z", files: { dates: `Dates-${i}.csv`, pages: `Pages-${i}.csv` }, ...extra }));
  });
  return base;
}
const offline = makeConfig(quiet);
const load = async (list, now = NOW) => { const base = exports(list); return { base, ...Object.fromEntries((await collectSearch({ config: offline, base, now, offline: true })).map((e) => [e.source, e])) }; };
const pair = (scope, extra = {}) => ["current", "previous"].map((p) => ({ total: DATA[scope][p], window: WINDOWS[p], extra: { scope, ...extra } }));
const branded = (brand, now, then) => [{ total: now, extra: { brand } }, { total: then, window: WINDOWS.previous, extra: { brand } }];

test("exports and the API give the same totals and split", async () => {
  const got = await load([...pair("overall"), ...branded("branded", [150, 6000], [120, 5000]), ...branded("other", [1350, 70000], [480, 30000])]);
  const { base, ...sources } = got, fromFile = report(sources, offline), fromApi = report(await collect(google()));
  assert.equal(got.search.status, "complete");
  for (const m of ["clicks", "impressions", "ctr"]) assert.deepEqual(fromFile.search[m], fromApi.search[m]);
  assert.deepEqual(fromFile.brand.clicks, fromApi.brand.clicks);
  assert.deepEqual(got.search.rows.pages.current.rows, (await collect(google())).search.rows.pages.current.rows);
  const python = spawnSync("python3", ["-I", join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/opportunities.py"), join(base, "seo/scorecard/search/Pages-0.csv"), join(base, "seo/scorecard/search/Dates-0.csv")], { encoding: "utf8" });
  assert.equal(python.status, 0, python.stderr);
  assert.equal(JSON.parse(python.stdout).pages[0].clicks, got.search.rows.pages.current.rows[0].clicks);
});

test("a zero, ~ or - in an AI export is unclear, and a valid count beside it still shows", async () => {
  const cells = (k) => [k === 3 ? "~" : k === 4 ? "-" : k === 5 ? "0" : "4", "100"];
  const got = await load([...pair("overall"), { total: [0, 0], cells, extra: { scope: "generativeAi" } }]);
  assert.equal(got.ai.status, "partial");
  assert.deepEqual([got.ai.rows.totals.current.clicks, got.ai.rows.totals.current.impressions], [null, 2800]);
  assert.deepEqual(got.ai.rows.days.current.rows[3].unclear.clicks, { cell: "~", reason: "zero or unavailable" });
  const r = report({ search: got.search, ai: got.ai, brand: got.brand }, offline);
  assert.equal(r.ai.impressions.value, 2800);
  assert.equal(r.ai.ctr.value, null);
  assert.equal(r.ai.clicks.comparison.value, null);
  assert.equal(r.gate.verdict, "FAIL");
});

test("wrong or unfit exports are refused with the reason", async () => {
  const one = (extra, more = {}) => load([{ total: [10, 100], extra, ...more }]);
  const cases = [[{ country: "usa" }, /same filters/], [{ property: "sc-domain:other.com" }, /property is/], [{ aggregation: "byPage" }, /byProperty/], [{ dataState: "all" }, /final/], [{ window: { start: "2026-12-01", end: "2026-12-25" } }, /exactly 28 days/], [{ exportedAt: "2027-01-05T00:00:00Z" }, /future/], [{ files: { dates: "../../x.csv" } }, /outside its folder/], [{ totals: { clicks: 11 } }, /add up to 10/]];
  for (const [extra, pattern] of cases) { const got = await one(extra); assert.equal(got.search.status, "invalid"); assert.match(got.search.reasons[0].text, pattern); }
  assert.match((await one({}, { drop: 1 })).search.reasons[0].text, /no row for 2026-11-28/);
  assert.match((await one({}, { cells: () => ["9", "3"] })).search.reasons[0].text, /more clicks than impressions/);
  assert.equal((await one({ scope: "unknown" })).search.status, "unavailable");
  const lonely = await one({});
  assert.equal(lonely.search.status, "partial");
  assert.equal(report({ search: lonely.search }, offline).search.clicks.comparison.value, null);
});

test("importing an old window today does not make it fresh", async () => {
  const old = windowsEnding("2026-11-30"), got = await load([{ total: [10, 100], window: old.current }]);
  const r = report({ search: got.search }, offline);
  assert.equal(r.sources.find((s) => s.source === "search").status, "stale");
  assert.equal(r.search.clicks.value, 10);
  assert.deepEqual(r.drops, []);
});

test("a damaged subset export leaves overall search intact", async () => {
  for (const [source, extra] of [["ai", { scope: "generativeAi" }], ["brand", { brand: "other" }]]) {
    const { base, ...sources } = await load([...pair("overall"), { total: [1, 20], drop: 1, extra }]);
    const r = report(sources, offline);
    assert.equal(r.search?.clicks.value, 1620);
    assert.equal(sources[source].status, "invalid");
    assert.equal(exitCode(r, offline, false), 1);
  }
});

test("impossible previous brand impressions fail the run but leave current counts", async () => {
  const { base, ...sources } = await load([...pair("overall"), ...branded("branded", [1, 10], [2, 40000]), ...branded("other", [3, 20], [4, 10])]);
  const r = report(sources, offline);
  assert.equal(r.brand.clicks.current.branded, 1);
  assert.equal(r.brand.impressions.share.value, null);
  assert.match(r.gaps.find((g) => g.source === "brand")?.reasons[0].text ?? "", /previous.*impressions/);
  assert.equal(exitCode(r, offline, false), 1);
  const old = snapshot([gateSource(goldenGate()), ...Object.values(sources)], { config: offline });
  old.policy = { ...old.policy, search: 1 };
  const replay = analyze(old);
  assert.equal(replay.policy.search, 1);
  assert.equal(replay.status, "partial");
  assert.equal(replay.sources.find((s) => s.source === "brand").status, "complete");
  assert.equal(exitCode(replay, offline, false), 0);
});
