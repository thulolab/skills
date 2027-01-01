import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addDays, certifier, change, inFolder, source } from "./seo-bundles.mjs";

const SITE = "site.example", TODAY = "2026-12-31";
const url = (name) => `https://${SITE}/${name}`;
const page = (name, state = "indexed", published = null) => ({ url: url(name), state, published });
const list = (count, state, name = "old") => Array.from({ length: count }, (_, index) => page(`${name}-${index}`, state));
const counted = (indexed, eligible = 100) => ({ method: "Page indexing, all submitted pages", complete: true, indexed, eligible });
const scope = { source: "Search Console", type: "web", country: "all", device: "all" };
const period = (start, clicks, impressions = 20000, days = 28) => ({ scope, complete: true, start, end: addDays(start, days - 1), clicks, impressions });
const steady = () => ({
  baseline: { site: SITE, date: "2026-12-01", index: counted(100), pages: { method: "URL Inspection", readings: list(40) }, traffic: period("2026-11-03", 1000) },
  current: { site: SITE, date: TODAY, index: counted(100), pages: { method: "URL Inspection", readings: list(40) }, traffic: period("2026-12-01", 1000) },
  changes: { removed: [], events: [], recovery: null },
});

const withSite = (edit, work, asOf = TODAY) => inFolder((dir) => {
  const files = steady(), certify = certifier();
  edit(files);
  for (const [name, value] of Object.entries(files)) writeFileSync(join(dir, `${name}.json`), JSON.stringify(value));
  const made = spawnSync("python3", ["-I", "-B", join(source, "index-loss.py"), dir, "--site", SITE, "--as-of", asOf], { encoding: "utf8" });
  writeFileSync(join(dir, "index-loss.json"), made.stdout);
  return work({
    made, dir, report: made.status === 0 ? JSON.parse(made.stdout) : null, at: (name) => join(dir, name),
    issue: (site = SITE) => certify("issue", "--kind", "index-loss", "--bundle", dir, "--site", site, "--run", "r1", "--as-of", asOf),
    check: () => certify("check", "--bundle", dir, "--kind", "index-loss"), explain: () => certify("explain", "--bundle", dir),
  });
});
const decide = (edit) => withSite(edit, ({ made, report }) => { assert.equal(made.status, 0, made.stderr); return report; });
const line = (report, name) => report.pages.find((entry) => entry.url === url(name));
const refused = (answer, code, pattern) => { assert.equal(answer.status, code, answer.stdout + answer.stderr); assert.match(answer.stderr, pattern); };
const lose = (files, count, state = "discovered") => files.current.pages.readings.splice(0, count, ...list(count, state));

test("early click loss opens the site investigation while the index still holds", () => withSite((files) => { files.current.traffic = period("2026-12-01", 150); }, ({ report, issue, check, explain }) => {
  assert.equal(report.verdict, "investigate-site");
  assert.equal(report.severe, true);
  assert.equal(report.signals.indexed.status, "steady");
  assert.equal(report.signals.inspected.status, "steady");
  assert.equal(issue().status, 0);
  assert.equal(check().status, 0);
  assert.match(explain().stdout, /The verdict is investigate-site[\s\S]*Not claimed: why anything fell, that it will come back/);
}));

test("a hundred indexed pages that became one are never told to wait", () => {
  const report = decide((files) => { files.current.index.indexed = 1; lose(files, 40); files.current.pages.readings.push(page("fresh", "discovered", "2026-12-20")); });
  assert.equal(report.verdict, "investigate-site");
  assert.equal(report.pages.filter((entry) => entry.class === "lost" && entry.step === "investigate").length, 40);
  assert.deepEqual([line(report, "fresh").class, line(report, "fresh").step], ["new", "site-first"]);
  assert.equal(report.pages.some((entry) => entry.step === "wait"), false);
  assert.equal(report.cause, "UNKNOWN");
});

test("one page that left is investigated, and a new page on the same steady site waits", () => {
  const report = decide((files) => { lose(files, 1, "crawled"); files.current.pages.readings.push(page("fresh", "discovered", "2026-12-20"), page("thin", "crawled", "2026-12-20"), page("undated", "discovered")); });
  assert.equal(report.verdict, "investigate-pages");
  assert.deepEqual(["old-0", "fresh", "thin", "undated"].map((name) => line(report, name).step), ["investigate", "wait", "fix-page", "find-history"]);
});

const gaps = {
  "no earlier count": ["indexed", "no-reading", (f) => { f.baseline.index = null; }],
  "a count read in part": ["indexed", "partial", (f) => { f.current.index.complete = false; }],
  "a count of other pages": ["indexed", "unlike", (f) => { f.current.index.method = "All known pages"; }],
  "no inspection": ["inspected", "no-reading", (f) => { f.current.pages = null; }],
  "a page that failed to load": ["inspected", "partial", (f) => { f.current.pages.readings[3].state = "not-read"; }],
  "a page left out this time": ["inspected", "partial", (f) => { f.current.pages.readings.pop(); }],
  "a page unread before": ["inspected", "partial", (f) => { f.baseline.pages.readings[3].state = "not-read"; }],
  "a sample of 19 pages": ["inspected", "too-small", (f) => { for (const name of ["baseline", "current"]) f[name].pages.readings = list(19); }],
  "traffic with missing days": ["clicks", "partial", (f) => { f.current.traffic.complete = false; }],
  "another country": ["clicks", "unlike", (f) => { f.current.traffic.scope = { ...scope, country: "usa" }; }],
  "a week against a month": ["clicks", "unlike", (f) => { f.current.traffic = period("2026-12-22", 1000, 20000, 7); }],
  "27 days": ["clicks", "unlike", (f) => { f.baseline.traffic = period("2026-11-03", 1000, 20000, 27); f.current.traffic = period("2026-12-01", 1000, 20000, 27); }],
  "periods that share a day": ["clicks", "unlike", (f) => { f.baseline.traffic = period("2026-11-04", 1000); }],
  "traffic from last month": ["clicks", "old-period", (f) => { f.baseline.traffic = period("2026-10-20", 1000); f.current.traffic = period("2026-11-23", 1000); }],
  "99 clicks": ["clicks", "too-small", (f) => { f.baseline.traffic.clicks = 99; f.current.traffic.clicks = 99; }],
  "no clicks before": ["clicks", "too-small", (f) => { f.baseline.traffic.clicks = 0; }],
  "pages nobody listed as removed": ["indexed", "hidden", (f) => { f.current.index = counted(85, 80); }],
  "many unread new pages": ["indexed", "hidden", (f) => { f.current.index = counted(100, 130); }],
  "more pages read as indexed than counted": ["indexed", "disagree", (f) => { f.current.index = counted(0); f.current.pages.readings.push(page("fresh", "indexed", "2026-12-20")); }],
};

for (const [name, [signal, reason, edit]] of Object.entries(gaps)) {
  test(`${name} gives UNKNOWN with its reason, and a report that says steady is refused`, () => withSite(edit, ({ report, at, issue }) => {
    assert.deepEqual(report.signals[signal], { status: "UNKNOWN", reason });
    assert.equal(report.verdict, "UNKNOWN");
    change(at("index-loss.json"), (value) => { value.verdict = "steady"; });
    refused(issue(), 1, /FAIL SEO-IL-001/);
    change(at("index-loss.json"), (value) => { value.signals[signal] = { status: "steady", severe: false, before: { low: 1, high: 1 }, now: { low: 1, high: 1 } }; });
    refused(issue(), 1, /FAIL SEO-IL-00[245]/);
  }));
}

test("each alarm starts at its limit and not one below", () => {
  const cases = [["indexed", 91, 90, 75, (f, n) => { f.current.index.indexed = n; }], ["clicks", 751, 750, 500, (f, n) => { f.current.traffic.clicks = n; }], ["impressions", 15001, 15000, 10000, (f, n) => { f.current.traffic.impressions = n; }], ["inspected", 37, 36, 30, (f, n) => lose(f, 40 - n)]];
  for (const [signal, calm, warning, severe, edit] of cases) {
    assert.equal(decide((f) => edit(f, calm)).signals[signal].status, "steady", signal);
    const first = decide((f) => edit(f, warning)), worst = decide((f) => edit(f, severe));
    assert.deepEqual([first.verdict, first.signals[signal].status, first.severe], ["investigate-site", "falling", false], signal);
    assert.deepEqual([worst.signals[signal].severe, worst.severe], [true, true], signal);
  }
});

test("an indexed count that fell inside its limit is never steady, though every inspected page looks fine", () => {
  const [fell, held] = [91, 100].map((n) => decide((f) => { f.current.index.indexed = n; }));
  assert.deepEqual([fell.verdict, fell.signals.indexed.status, fell.signals.inspected.status, fell.severe], ["investigate-pages", "steady", "steady", false]);
  assert.equal(held.verdict, "steady");
});

test("pages removed on purpose are set apart, when somebody read them before and after", () => {
  const removed = (f, state) => {
    f.current.index = counted(80, 80);
    f.changes.removed = list(20).map((entry) => ({ url: entry.url, date: "2026-12-10", reason: "merged into one page" }));
    f.current.pages.readings.splice(0, 20, ...list(20, state));
  };
  const clean = decide((f) => removed(f, "broken"));
  assert.equal(clean.verdict, "steady");
  assert.deepEqual(clean.signals.indexed, { status: "steady", severe: false, before: { low: 80, high: 80 }, now: { low: 80, high: 80 } });
  assert.equal(line(clean, "old-3").class, "removed");
  assert.equal(decide((f) => { removed(f, "indexed"); }).signals.indexed.status, "falling");
  assert.deepEqual(decide((f) => { removed(f, "not-read"); }).signals.indexed, { status: "UNKNOWN", reason: "hidden" });
});

test("new pages cannot fill the hole that lost pages leave", () => {
  const report = decide((f) => { f.current.index = counted(100, 130); f.current.pages.readings.push(...list(30, "indexed", "new").map((entry) => ({ ...entry, published: "2026-12-10" }))); });
  assert.equal(report.signals.indexed.status, "falling");
  assert.deepEqual(report.signals.indexed.now, { low: 70, high: 70 });
});

const plan = (more = {}) => ({ change: [url("old-0")], hold: [url("old-1")], hypothesis: "UNKNOWN. Testing a worked example", start: "2027-01-05", review: "2027-02-02", ...more });
const names = (from, count) => Array.from({ length: count }, (_, index) => url(`old-${from + index}`));

test("a recovery test on a few lost pages is certified", () => withSite((f) => { lose(f, 20); f.changes.recovery = plan({ change: names(0, 10), hold: names(10, 10) }); }, ({ issue, check }) => {
  assert.equal(issue().status, 0);
  assert.equal(check().status, 0);
}));

for (const [name, more] of Object.entries({
  "eleven pages at once": { change: names(0, 11), hold: names(11, 11) },
  "no page left alone": { hold: [] },
  "a page on both sides": { hold: [url("old-0")] },
  "a page that never left": { change: [url("old-39")] },
  "a review after a week": { review: "2027-01-12" },
  "a start before the reading": { start: "2026-12-30" },
})) {
  test(`a recovery test with ${name} is refused`, () => withSite((f) => { lose(f, 30); f.changes.recovery = plan(more); }, ({ made, at, issue }) => {
    refused(made, 2, /SEO-IL-009/);
    change(at("changes.json"), (value) => { value.recovery = null; });
    const clean = spawnSync("python3", ["-I", "-B", join(source, "index-loss.py"), at("."), "--site", SITE, "--as-of", TODAY], { encoding: "utf8" });
    writeFileSync(at("index-loss.json"), clean.stdout);
    change(at("changes.json"), (value) => { value.recovery = plan(more); });
    refused(issue(), 1, /FAIL SEO-IL-009/);
  }));
}

test("readings of another site, in the wrong order, from the future or too old are refused", () => {
  for (const edit of [(f) => { f.baseline.site = "other.example"; }, (f) => { f.baseline.date = TODAY; }, (f) => { f.current.date = "2027-01-01"; }, (f) => { f.current.traffic.end = "2027-01-02"; }, (f) => { f.current.traffic.clicks = 30000; }, (f) => { f.changes.removed = [{ url: url("old-1"), date: "2027-01-01", reason: "later" }]; }]) withSite(edit, ({ made }) => refused(made, 2, /SEO-IL-010/));
  withSite(() => {}, ({ made }) => refused(made, 2, /SEO-IL-010/), "2027-01-15");
  withSite(() => {}, ({ made }) => assert.equal(made.status, 0, made.stderr), "2027-01-14");
  withSite(() => {}, ({ issue }) => refused(issue("other.example"), 2, /is not a page of other\.example/));
});

test("an edited report or reading is refused", () => withSite((f) => { lose(f, 1); f.changes.events = [{ date: "2026-12-16", topic: "google-update", what: "Core update started" }]; }, ({ at, issue, check }) => {
  assert.equal(issue().status, 0);
  const report = readFileSync(at("index-loss.json"), "utf8");
  for (const [property, edit] of [
    ["SEO-IL-006", (r) => { r.pages[0].step = "wait"; }], ["SEO-IL-006", (r) => { r.pages.shift(); }], ["SEO-IL-001", (r) => { r.verdict = "steady"; }],
    ["SEO-IL-011", (r) => { r.cause = "the core update"; }], ["SEO-IL-011", (r) => { r.events = []; }], ["SEO-IL-010", (r) => { r.recheck = "2027-06-01"; }], ["SEO-IL-005", (r) => { r.signals.indexed.now.high = 99; }],
  ]) {
    change(at("index-loss.json"), edit);
    refused(check(), 1, new RegExp(`FAIL ${property}`));
    writeFileSync(at("index-loss.json"), report);
  }
  change(at("current.json"), (value) => { value.index.indexed = 99; });
  refused(check(), 1, /FAIL SEO-IL-005/);
}));

test("unreadable readings are named and refused", () => {
  for (const edit of [(f) => { f.current.index.indexed = 9.5; }, (f) => { f.current.index.indexed = -1; }, (f) => { f.current.pages.readings.push(page("old-1")); }, (f) => { f.current.pages.readings[0].state = "gone"; }, (f) => { f.current.pages.readings[0].url = "https://rival.example/a"; }, (f) => { delete f.current.traffic; }, (f) => { f.changes.removed = [{ url: url("old-1"), date: "2026-12-10", reason: "" }]; }, (f) => { f.changes.events = [{ date: TODAY, topic: "moon", what: "x" }]; }, (f) => { f.current.date = "31 December"; }]) {
    withSite(edit, ({ made }) => { assert.equal(made.status, 2, made.stdout); assert.doesNotMatch(made.stderr, /Traceback/); });
  }
});

test("random sites: steady is never said when the old pages really fell, and a fall is never invented", () => {
  let seed = 20270101;
  const pick = (limit) => (seed = (seed * 48271) % 2147483647) % limit;
  const seen = new Set();
  for (let round = 0; round < 24; round += 1) {
    const keep = 60 + pick(41), gone = pick(20), added = pick(30), blind = pick(3) === 0;
    const was = list(100), now = was.map((entry, index) => page(`old-${index}`, index < keep ? "indexed" : "crawled"));
    const removed = was.slice(0, gone), fresh = list(added, "indexed", "new").map((entry) => ({ ...entry, published: "2026-12-10", state: pick(2) ? "indexed" : "discovered" }));
    const left = now.map((entry, index) => index < gone ? { ...entry, state: pick(4) ? "broken" : "indexed" } : entry);
    const today = [...left, ...fresh], survivors = left.slice(gone).filter((entry) => entry.state === "indexed").length, fell = 10 * survivors <= 9 * (100 - gone);
    const report = decide((f) => {
      f.baseline.index = counted(100, 100);
      f.current.index = counted(today.filter((entry) => entry.state === "indexed").length, 100 - gone + added);
      f.baseline.pages.readings = blind ? was.slice(gone) : was;
      f.current.pages.readings = blind ? today.filter((entry) => !entry.url.includes("new-") && !removed.some((old) => old.url === entry.url)) : today;
      f.changes.removed = removed.map((entry) => ({ url: entry.url, date: "2026-12-10", reason: "merged" }));
    });
    const { status } = report.signals.indexed;
    if (status === "steady") assert.equal(fell, false, `round ${round}`);
    if (status === "falling") assert.equal(fell, true, `round ${round}`);
    if (!blind) assert.notEqual(status, "UNKNOWN", `round ${round}`);
    seen.add(status);
  }
  assert.equal(seen.size, 3);
});
