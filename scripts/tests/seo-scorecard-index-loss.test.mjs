import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { baseline, followed } from "../../skills/growth/thulolab-seo/scripts/scorecard/index-watch.mjs";
import { renderDetail, renderReport } from "../../skills/growth/thulolab-seo/scripts/scorecard/render.mjs";
import { analyzeSearch, inspectionList } from "../../skills/growth/thulolab-seo/scripts/scorecard/search.mjs";
import { gateRows, gateSource, makeConfig, pageRows, searchRows, snapshot, source } from "./scorecard-fixture.mjs";
import { A, B, HOME, setHistory, site } from "./scorecard-site.mjs";
import { addDays, certifier } from "./seo-bundles.mjs";
import { judge } from "./seo-scorecard-cases.mjs";

const url = (n) => `https://example.com/guide-${String(n).padStart(2, "0")}`;
const NUMBERS = Array.from({ length: 24 }, (_, i) => i + 1), LOST = url(7), TODAY = "2026-12-29";
const config = makeConfig({ brand: null, links: null, answers: null, search: { ...makeConfig().search, inspect: 40 } });
const row = (address, out) => ({ url: address, verdict: out ? "NEUTRAL" : "PASS", coverage: out ? "Crawled - currently not indexed" : "Submitted and indexed", robots: "ALLOWED", indexing: "INDEXING_ALLOWED", fetch: "SUCCESSFUL" });
const indexed = (out = [], numbers = NUMBERS) => source("index", numbers.map((n) => row(url(n), out.includes(url(n)))), { window: null, scope: "url-inspection" });
const stopped = (numbers) => source("index", numbers.map((n) => row(url(n))), { window: null, scope: "url-inspection", status: "partial", reasons: [{ code: "quota", text: "stopped", recovery: "Wait." }] });
const pages = pageRows(NUMBERS.map((n) => [`/guide-${String(n).padStart(2, "0")}`, 20, 900])), steady = [480, 21600];
const search = (now = steady) => source("search", searchRows("overall", now, steady, { pages: { current: pages, previous: pages } }));
const gate = (retired = {}) => { const rows = gateRows([], []); return gateSource({ ...rows, publication: { ...rows.publication, retired } }); };
const shifted = (seen, days) => Object.fromEntries(Object.entries(seen ?? {}).map(([page, { read, indexed: last }]) => [page, { read: addDays(read, -days), indexed: last && addDays(last, -days) }]));
const later = (report, days = 28) => ({ ledger: report.next.ledger, seen: shifted(report.next.seen, days), index: report.next.index.map((seen) => ({ ...seen, day: addDays(seen.day, -days) })) });
const run = (index, prior = {}, { retired, clicks, with: used = config } = {}) => { const snap = JSON.parse(JSON.stringify(snapshot([gate(retired), search(clicks), ...(index ? [index] : [])], { config: used, prior }))); return [snap, analyze(snap)]; };
const taskOf = (report) => report.tasks.find((task) => task.kind === "index-loss");
const accepted = (...pairs) => assert.deepEqual(judge(pairs), pairs.map(() => ({ verdict: "accepted" })));

test("indexed, then lost, with clicks unchanged: the page is in the report, the certificate and the work list", () => {
  const first = run(indexed()), second = run(indexed([LOST]), later(first[1])), report = second[1];
  assert.deepEqual([first[1].watch.earlier, first[1].watch.answer.verdict, taskOf(first[1])], [null, "UNKNOWN", undefined]);
  assert.match(renderReport(first[1]), /Google index\s+UNKNOWN\s+no earlier inspection to compare with/);
  assert.equal(report.search.clicks.comparison.value, 0);
  assert.deepEqual(report.drops, []);
  assert.equal(report.watch.answer.verdict, "investigate-pages");
  assert.deepEqual(report.watch.answer.pages.filter((page) => page.class === "lost"), [{ url: LOST, class: "lost", step: "investigate" }]);
  const task = taskOf(report);
  assert.deepEqual([task.verdict, task.unknown, task.members, task.routes], ["investigate-pages", { indexed: "no-reading" }, [`index|${LOST}`], ["/guide-07"]]);
  const text = renderReport(report);
  assert.match(text, /Google index\s+investigate-pages\s+1 page left since Dec 1/);
  assert.match(text, /not known\s+indexed count not read/);
  assert.match(text, /cause not known\)\n  https:\/\/example\.com\/guide-07   now crawled/);
  assert.ok(text.indexOf("Google index") < text.indexOf("Fix first"));
  assert.match(text, /P1  Google index   1 page left the index/);
  assert.match(renderDetail(report), /guide-07 crawled, lost, next investigate/);
  accepted(first, second);
});

test("a missing or part inspection reads as UNKNOWN with its reason, in the work list too", () => {
  const first = run(indexed()), prior = later(first[1]);
  for (const [index, reason, unread] of [[stopped(NUMBERS.slice(0, 9)), "partial", 15], [null, "no-reading", 24], [source("index", null, { status: "unavailable", reasons: [{ code: "quota", text: "none", recovery: "Wait." }] }), "no-reading", 24]]) {
    const made = run(index, prior), task = taskOf(made[1]);
    assert.deepEqual([made[1].watch.answer.verdict, made[1].watch.answer.signals.inspected], ["UNKNOWN", { status: "UNKNOWN", reason }]);
    assert.deepEqual([task.verdict, task.unknown.inspected, task.members, task.routes.length], ["UNKNOWN", reason, [], unread]);
    assert.match(renderReport(made[1]), new RegExp(`Google index\\s+UNKNOWN.*${unread} followed pages not read`));
    assert.doesNotMatch(renderReport(made[1]), /steady/);
    accepted(made);
    const next = run(indexed([LOST]), later(made[1]));
    assert.equal(next[1].watch.answer.verdict, "investigate-pages");
    accepted(next);
  }
});

test("a lost page stays open until it is read as indexed or listed as retired", () => {
  const first = run(indexed()), second = run(indexed([LOST]), later(first[1])), prior = later(second[1]), since = { [`index|${LOST}`]: "2026-12-01" };
  Object.values(prior.ledger)[0].members = since;
  const still = run(indexed([LOST]), prior), unread = run(null, prior), back = run(indexed(), prior), moved = run(indexed([LOST]), prior, { retired: { "/guide-07": "/guide-08" } });
  assert.deepEqual([still[1].watch.answer.verdict, taskOf(still[1]).members], ["UNKNOWN", [`index|${LOST}`]]);
  assert.deepEqual(Object.values(still[1].next.ledger)[0].members, since);
  assert.deepEqual([unread[1].carried.length, Object.values(unread[1].next.ledger).some((task) => task.members[`index|${LOST}`] === "2026-12-01")], [1, true]);
  assert.deepEqual([back[1].closed.length, back[1].carried.length, taskOf(back[1])], [1, 0, undefined]);
  assert.deepEqual([moved[1].superseded.length, moved[1].watch.removed, taskOf(moved[1])], [1, [LOST], undefined]);
  assert.equal(LOST in moved[1].next.index.at(-1).pages, false);
  accepted(still, unread, back, moved);
  const off = run(null, prior, { with: { ...config, search: null } });
  assert.deepEqual([off[1].watch, off[1].carried.length], [undefined, 1]);
  accepted(off);
});

test("a page once read as indexed is named when it is gone, whatever reading lies between", () => {
  const more = [...NUMBERS, 30], NEW = url(30), small = { ...config, search: { ...config.search, inspect: 24 } }, week = [...NUMBERS.slice(0, 23), 30];
  const part = run(source("index", week.map((n) => row(url(n))), { window: null, scope: "url-inspection", status: "partial", reasons: [{ code: "quota", text: "stopped", recovery: "Wait." }] }), later(run(indexed())[1], 7));
  const morning = run(indexed([], more), later(run(indexed())[1], 7)), crowded = run(indexed([], week), {}, { with: small });
  const cases = [run(indexed([NEW], more), later(part[1], 7)), run(indexed([NEW], more), { ledger: morning[1].next.ledger, index: morning[1].next.index, seen: morning[1].next.seen }), run(indexed([NEW], week), later(crowded[1], 7), { with: small })];
  assert.equal(NEW in crowded[1].next.index[0].pages, false);
  for (const [, report] of cases) {
    assert.deepEqual(taskOf(report)?.members, [`index|${NEW}`]);
    assert.match(renderReport(report), /Google index.*1 page that was read as indexed is out/);
  }
  const away = run(null, later(cases[0][1], 7)), back = run(indexed([], more), later(away[1], 7));
  assert.equal(away[1].carried.length, 1);
  assert.equal(taskOf(back[1]), undefined);
  const moved = run(indexed([NEW], more), later(part[1], 7), { retired: { "/guide-30": "/guide-01" } });
  assert.deepEqual([taskOf(moved[1]), NEW in moved[1].next.seen], [undefined, false]);
  accepted(part, morning, crowded, ...cases, away, back, moved);
  const forged = [(r) => { delete r.next.seen[NEW]; }, (r) => { r.next.seen[NEW].indexed = null; }].map((plant) => { const made = structuredClone(cases[0][1]); plant(made); return [cases[0][0], made]; });
  assert.deepEqual(judge(forged).map((a) => a.property), ["SEO-SC-021", "SEO-SC-021"]);
});

test("released pages that were not inspected are counted as UNKNOWN, with the age of the oldest reading", () => {
  const first = run(indexed()), second = run(indexed([], NUMBERS.slice(0, 20)), later(first[1], 7)), all = gateRows([], []).routes.length;
  assert.deepEqual(first[1].watch.gap, { of: all, pages: all - 24, never: all - 24, oldest: null });
  assert.deepEqual(second[1].watch.gap, { of: all, pages: all - 20, never: all - 24, oldest: addDays(TODAY, -7) });
  assert.match(renderReport(second[1]), new RegExp(`not inspected\\s+${all - 20} of ${all} released pages, UNKNOWN\\s+${all - 24} never read, the others not for up to 7 days`));
  accepted(first, second);
  const forged = [(r) => { r.watch.gap.pages = 0; }, (r) => { r.watch.gap.never -= 1; }, (r) => { r.watch.gap.oldest = TODAY; }, (r) => { r.watch.gap = null; }].map((plant) => { const made = structuredClone(second[1]); plant(made); return [second[0], made]; });
  assert.deepEqual(judge(forged).map((a) => a.property), Array(4).fill("SEO-SC-018"));
});

test("a fall in clicks raises the alarm on the first run, with every page still indexed", () => {
  const made = run(indexed(), {}, { clicks: [300, 21600] });
  assert.deepEqual([made[1].watch.answer.verdict, taskOf(made[1]).verdict, taskOf(made[1]).members], ["investigate-site", "investigate-site", []]);
  assert.match(renderReport(made[1]), /investigate-site.*clicks 480 to 300/);
  accepted(made);
});

const PLANTED = [
  ["SEO-SC-018", "the index section left out", (r) => { delete r.watch; r.tasks = r.tasks.filter((t) => t.kind !== "index-loss"); }],
  ["SEO-SC-018", "the verdict called steady", (r) => { r.watch.answer.verdict = "steady"; }],
  ["SEO-SC-018", "the lost page called kept", (r) => { Object.assign(r.watch.answer.pages.find((p) => p.class === "lost"), { class: "kept", step: "none" }); }],
  ["SEO-SC-018", "the reason for UNKNOWN changed", (r) => { r.watch.answer.signals.indexed.reason = "too-small"; }],
  ["SEO-SC-020", "the lost page missing from the work list", (r) => { taskOf(r).members = []; }],
  ["SEO-SC-020", "no task at all", (r) => { r.tasks = r.tasks.filter((t) => t.kind !== "index-loss"); }],
  ["SEO-SC-020", "a task without the reason", (r) => { taskOf(r).unknown = {}; }],
  ["SEO-SC-020", "a task with a kinder verdict", (r) => { taskOf(r).verdict = "UNKNOWN"; }],
  ["SEO-SC-020", "a lost page closed that was never open", (r) => { r.closed.push({ task: "T1", title: "x", member: `index|${url(3)}`, since: TODAY }); }],
  ["SEO-SC-021", "a page dropped from the next comparison", (r) => { delete r.next.index.at(-1).pages[url(3)]; }],
  ["SEO-SC-021", "the lost page remembered as indexed", (r) => { r.next.index.at(-1).pages[LOST] = "indexed"; }],
  ["SEO-SC-021", "the earlier reading forgotten", (r) => { r.next.index.shift(); }],
];

test("every planted fault in the index section is refused under its rule", () => {
  const first = run(indexed()), [snap, report] = run(indexed([LOST]), later(first[1]));
  const pairs = PLANTED.map(([, , plant]) => { const made = structuredClone(report); plant(made); return [snap, made]; });
  assert.deepEqual(judge(pairs).map((a, i) => [a.property, PLANTED[i][1]]), PLANTED.map(([property, name]) => [property, name]));
  const told = (plant) => { const made = structuredClone(report); plant(made); return [snap, made]; };
  const answers = judge([told((r) => { r.watch.read[LOST] = "indexed"; }), told((r) => { r.watch.removed = [LOST]; }), told((r) => { r.watch.read = null; })]);
  assert.deepEqual(answers.map((a) => a.verdict), Array(3).fill("malformed"));
  const [part, half] = run(stopped(NUMBERS.slice(0, 9)), later(first[1])), whole = structuredClone(half);
  whole.next.index.at(-1).whole = true;
  assert.equal(judge([[part, whole]])[0].property, "SEO-SC-021");
});

test("a run from before this check replays as it was and says it did not look", () => {
  const [snap] = run(indexed([LOST])), { index, ...policy } = snap.policy, old = { ...snap, policy }, report = analyze(old);
  assert.ok(index);
  assert.deepEqual([report.watch, "index" in report.next], [undefined, false]);
  assert.match(renderReport(report), /Google index\s+UNKNOWN\s+this run is older/);
  accepted([old, report]);
});

test("the earlier reading is the newest whole one of an earlier day", () => {
  const seen = (day, whole) => ({ day, whole, pages: {} });
  assert.equal(baseline(null, TODAY), null);
  assert.equal(baseline([seen(TODAY, true)], TODAY), null);
  assert.equal(baseline([seen("2026-12-01", true), seen("2026-12-20", false)], TODAY).day, "2026-12-01");
  assert.equal(baseline([seen("2026-12-01", false), seen("2026-12-20", false)], TODAY).day, "2026-12-20");
  const [, first] = run(indexed()), again = run(indexed([LOST]), { ledger: first.next.ledger, index: first.next.index });
  assert.deepEqual([again[1].watch.earlier, again[1].next.index.length], [null, 1]);
  accepted(again);
});

test("followed pages are inspected first, a quarter is left for new ones, and retired pages are left out", () => {
  const small = { ...config, search: { ...config.search, inspect: 8 } }, [, first] = run(indexed([], NUMBERS.slice(0, 8)), {}, { with: small });
  const kept = Object.keys(first.next.index[0].pages);
  assert.equal(kept.length, 6);
  const follow = followed({ ledger: { T: { members: { [`index|${url(20)}`]: TODAY } } }, index: first.next.index }, "2027-01-05");
  const list = inspectionList(analyzeSearch(search().rows, { config: small }), small, { follow, retired: { "/guide-02": "/guide-01" } });
  assert.equal(list.length, 8);
  assert.equal(list[0], url(20));
  assert.ok(kept.filter((address) => address !== url(2)).every((address) => list.includes(address)));
  assert.equal(list.includes(url(2)), false);
});

test("the command finds the lost page between two runs, and its certificate names it", async () => {
  const s = site([HOME, A, B]), state = join(s.repo, "google.json"), origin = JSON.parse(readFileSync(join(s.site, "seo/scorecard.config.json"), "utf8")).origins[0];
  const urls = ["/", "/a/", "/b/"].map((path) => origin + path), google = (value) => writeFileSync(state, JSON.stringify({ pages: urls, out: [], refuse: false, ...value }));
  google({});
  const server = spawn(process.execPath, [join(import.meta.dirname, "seo-google-fixture.mjs"), state], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    const port = await new Promise((resolve) => { server.stdout.once("data", (data) => resolve(String(data).trim())); });
    Object.assign(s.env, { SCORECARD_GOOGLE_API: `http://127.0.0.1:${port}`, SEARCH_TOKEN: "planted" });
    s.set((c) => { c.search = { type: "web", country: null, device: null, lagDays: 3, credentials: { env: "SEARCH_TOKEN" }, imports: "seo/scorecard/search", inspect: 8 }; });
    const weekPasses = () => setHistory(s, (history) => { for (const seen of history.index) seen.day = addDays(seen.day, -7); });
    const first = s.go("run");
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /Google index\s+UNKNOWN\s+no earlier inspection/);
    weekPasses();
    google({ out: [urls[1]] });
    const second = s.go("run");
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /Google index\s+investigate-pages\s+1 page left/);
    assert.match(second.stdout, /P1  Google index/);
    const told = certifier()("explain", "--bundle", join(s.state, "reports", JSON.parse(readFileSync(join(s.state, "history.json"), "utf8")).store.latest));
    assert.equal(told.status, 0, told.stderr);
    assert.match(told.stdout, /Google's index: investigate-pages\. Not known: indexed no-reading, inspected too-small\. Left the index: \S+\/a\/\./);
    weekPasses();
    google({ refuse: true });
    const third = s.go("run");
    assert.equal(third.status, 0, third.stderr);
    assert.match(third.stdout, /Google index\s+UNKNOWN.*3 followed pages not read/);
    assert.match(third.stdout, /1 earlier item could not be checked again and stays open/);
    assert.match(third.stdout, /not inspected\s+3 of 3 released pages, UNKNOWN\s+not for up to/);
    const { seen } = JSON.parse(readFileSync(join(s.state, "history.json"), "utf8"));
    assert.deepEqual(urls.map((page) => [Boolean(seen[page].read), Boolean(seen[page].indexed)]), Array(3).fill([true, true]));
    assert.equal(s.go("replay", "--run", "latest").status, 0);
  } finally { server.kill(); }
});
