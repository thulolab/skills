import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { analyze } from "../../skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs";
import { budget } from "../../skills/growth/thulolab-seo/scripts/scorecard/budget.mjs";
import { configProblems } from "../../skills/growth/thulolab-seo/scripts/scorecard/config.mjs";
import { envelope } from "../../skills/growth/thulolab-seo/scripts/scorecard/contract.mjs";
import { collectLinks, ratingProblems } from "../../skills/growth/thulolab-seo/scripts/scorecard/links-import.mjs";
import { analyzeLinks } from "../../skills/growth/thulolab-seo/scripts/scorecard/links.mjs";
import { publication } from "../../skills/growth/thulolab-seo/scripts/scorecard/navigation.mjs";
import { renderReport } from "../../skills/growth/thulolab-seo/scripts/scorecard/render.mjs";
import { client, hosts } from "../../skills/growth/thulolab-seo/scripts/scorecard/search-api.mjs";
import { brandChoice } from "../../skills/growth/thulolab-seo/scripts/scorecard/search-collect.mjs";
import { inspectionList } from "../../skills/growth/thulolab-seo/scripts/scorecard/search.mjs";
import { advance, listRuns, loadRun, lock, newRunId, priorFor, retain, saveRun } from "../../skills/growth/thulolab-seo/scripts/scorecard/store.mjs";
import { exposureOf, rank } from "../../skills/growth/thulolab-seo/scripts/scorecard/triage.mjs";
import { digest, holdsSecret, redactText, stable, Unavailable } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { AI_SINCE, BRAND_SINCE, covers } from "../../skills/growth/thulolab-seo/scripts/scorecard/windows.mjs";
import { fault, gateRows, gateSource, linkRows, makeConfig, NOW, rating, snapshot, unitRow } from "./scorecard-fixture.mjs";

const folder = () => mkdtempSync(join(tmpdir(), "scorecard-faults-"));
const quiet = { search: null, brand: null, links: null, answers: null };
const oneFault = (more = {}) => gateRows([unitRow("meta.title", "content", ["/", "/pricing"])], [fault("meta.title", "/pricing")], more);
const report = (rows, { config = makeConfig(quiet), prior } = {}) => analyze(snapshot([gateSource(rows)], { config, prior }));
const look = (rows, more = {}) => analyzeLinks(rows, { config: makeConfig({ links: { ...makeConfig().links, ...more } }), now: NOW, prior: null }).providers[0];
const tenants = (ratings) => look(linkRows([["big.org", 1, { source: "https://big.org/@anna/1", target: "https://example.com/" }]], ratings), { sharedHosts: ["big.org"] });
const scoped = (source, value = "good", date = "2026-12-01") => rating("x", value, date, { scope: { source } });

function links(files, ratings = null, config = makeConfig()) {
  const base = folder(), dir = join(base, "seo/scorecard/links");
  mkdirSync(dir, { recursive: true });
  files.forEach(([csv, more], i) => {
    writeFileSync(join(dir, `${i}.csv`), csv);
    writeFileSync(join(dir, `${i}.import.json`), JSON.stringify({ version: 1, kind: "links", provider: "feed", property: "sc-domain:example.com", observedAt: "2026-12-20", files: { links: `${i}.csv` }, ...more }));
  });
  if (ratings) writeFileSync(join(base, "seo/scorecard/link-ratings.json"), JSON.stringify({ version: 1, ratings }));
  return collectLinks({ config, base, now: NOW });
}

test("the start dates count from their own day", () => {
  for (const [since, day, before] of [[AI_SINCE, "2026-05-18", "2026-05-17"], [BRAND_SINCE, "2026-02-21", "2026-02-20"]]) {
    assert.equal(covers(since, { start: day, end: "2026-12-01" }), true);
    assert.equal(covers(since, { start: before, end: "2026-12-01" }), false);
  }
});

test("the cap holds over retries, a dearer price and other audits", () => {
  const dir = folder(), at = (name) => join(dir, name), clock = () => NOW;
  const first = budget(at("a.json"), { prompts: 9, usd: 2, usdPerCall: 0.5, retries: 1, acceptOverrun: true }, clock);
  assert.equal(first.begin("p1").ok, true);
  first.finish("p1", { usd: 0.5, ok: false, outcome: "no" });
  const dearer = budget(at("a.json"), { prompts: 9, usd: 2, usdPerCall: 1.8, retries: 1, acceptOverrun: true }, clock);
  assert.equal(dearer.begin("p1").code, "usd");
  const other = budget(at("b.json"), { prompts: 9, usd: 1.5, usdPerCall: 0.5, retries: 0, acceptOverrun: true }, clock);
  assert.equal(other.begin("q1").ok, true);
  other.finish("q1", { usd: 0.5, ok: true, outcome: "answered" });
  assert.equal(other.begin("q2").code, "usd");
  assert.equal(budget(at("c.json"), { prompts: 2, usd: 99, usdPerCall: 0.5, retries: 0, acceptOverrun: true }, clock).begin("r1").code, "prompts");
});

test("a call that never started is not counted", () => {
  const path = join(folder(), "a.json"), ledger = budget(path, { prompts: 1, usd: 1, usdPerCall: 1, retries: 0, acceptOverrun: true });
  ledger.begin("p1");
  ledger.release("p1", "did not start");
  assert.equal(ledger.committed(), 0);
  assert.equal(ledger.begin("p2").ok, true);
});

test("an exception hides a task and does not call it repaired", () => {
  const first = report(oneFault()), config = makeConfig({ ...quiet, exceptions: [{ unit: "meta.title", route: "/pricing", reason: "agreed", expires: "2027-02-01" }] });
  const next = report(oneFault(), { config, prior: { ledger: first.next.ledger } });
  assert.deepEqual([next.closed.length, next.exceptions.open.length, next.tasks.length], [0, 1, 0]);
  const later = report(oneFault(), { prior: { ledger: next.next.ledger } });
  assert.equal(later.tasks.length, 1);
});

test("a blocked page that was deleted is superseded", () => {
  const blocked = gateRows([unitRow("site.noindex", null, [])], [fault("site.noindex", "/pricing", { blocker: true, message: "is noindex" })]);
  const first = report(blocked), gone = gateRows([unitRow("site.noindex", null, [])], []);
  gone.routes = gone.routes.filter((r) => r.route !== "/pricing");
  gone.publication.retired = { "/pricing": "/" };
  const next = report(gone, { prior: { ledger: first.next.ledger } });
  assert.ok(next.superseded.some((x) => x.member.startsWith("site.noindex|/pricing")));
  assert.equal(next.closed.length, 0);
});

test("an incomplete run never says that no task is open", () => {
  const clean = gateRows([unitRow("meta.title", "content", ["/"])], []);
  assert.match(renderReport(report(clean)), /No task is open/);
  const rows = analyze(snapshot([gateSource(clean, { status: "partial", reasons: [{ code: "external-crash", text: "one check did not finish", recovery: "Run it." }] })], { config: makeConfig(quiet) }));
  assert.doesNotMatch(renderReport(rows), /No task is open/);
});

test("clicks decide the order only when every page has data", () => {
  const task = (id, clicks, whole, routes) => ({ id, tier: 1, critical: false, routes, exposure: { clicks, whole, coverage: "same words" } });
  assert.deepEqual(rank([task("a", 1, true, ["/x"]), task("b", 9, true, ["/y"])]).map((t) => t.id), ["b", "a"]);
  assert.deepEqual(rank([task("a", 1, false, ["/x", "/z"]), task("b", 9, true, ["/y"])]).map((t) => t.id), ["a", "b"]);
});

test("a known address the site serves is not a missing page", () => {
  const rows = oneFault();
  rows.publication.known = ["/", "/rss.xml", "/lost/"];
  rows.publication.unserved = ["/lost/"];
  assert.deepEqual(publication(rows, makeConfig()).missing, ["/lost/"]);
});

test("a tenant clears a shared host only with its own current rating", () => {
  assert.equal(tenants([scoped("https://big.org/@anna")]).pending, 0);
  for (const bad of [[scoped("https://big.org/@ann")], [scoped("https://big.org/@anna", "good", "2026-05-01")], [scoped("https://big.org/@anna", "unrated")], [scoped("https://big.org/@anna"), scoped("https://big.org/@anna", "bad")]]) assert.equal(tenants(bad).pending, 1);
  assert.equal(look(linkRows([["one.github.io", 1]], [rating("one.github.io", "ok")]), { sharedHosts: ["github.io"] }).reviewed, 1);
});

test("a link import takes plain addresses, owned paths and one file for each day", () => {
  const csv = "Source URL,Target URL\na.org/post,https://example.com/\nhttps://git.org/acme/x,https://example.com/\n";
  const got = links([[csv]], [rating("A.org", "ok")], makeConfig({ owned: [{ host: "example.com" }, { host: "git.org", path: "/acme" }] }));
  assert.equal(got.status, "complete", got.reasons[0]?.text);
  assert.deepEqual(got.rows.providers[0].owned, ["git.org"]);
  assert.equal(look(got.rows).ok, 1);
  assert.equal(links([["Source URL,Target URL\nhttp://[bad,https://example.com/\n"]]).status, "invalid");
  assert.match(links([[csv], [csv]]).reasons[0].text, /two import files/);
  assert.match(ratingProblems(rating("a.org", "ok", "2027-01-05"), NOW).join(), /future/);
});

test("stored data is redacted at the door, and ordinary words are left alone", () => {
  const e = envelope({ source: "search", site: "x", provider: "p", scope: "overall", method: "m", collectedAt: NOW, observedAt: NOW, rows: { queries: ["mail ana@example.com", "ya29.abcdefghijklmnop"] } });
  assert.doesNotMatch(JSON.stringify(e), /ana@|ya29/);
  for (const text of ["basic introduction to focus", "/guides/sk-learn-for-beginners-guide"]) assert.equal(redactText(text), text);
  for (const text of ["Bearer abcdefghijklmnopqrstuvwxyz", "Basic dXNlcjpwYXNzd29yZA==", "sk-ant-Api03abcDEF1234567"]) assert.match(redactText(text), /redacted/);
  assert.equal(holdsSecret("Password: choose a long one"), false);
});

test("a damaged Google reply is an outage, and a full reply is marked as cut off", async () => {
  const reply = (json) => ({ ok: true, status: 200, json });
  const broken = client({ property: "p", token: "t", at: hosts(""), send: async () => reply(async () => { throw new SyntaxError("cut"); }) });
  await assert.rejects(broken.query({ startDate: "a" }), Unavailable);
  const rows = Array.from({ length: 25000 }, () => ({ keys: ["q"], clicks: 0, impressions: 1 }));
  const full = client({ property: "p", token: "t", at: hosts(""), send: async (url, { body }) => reply(async () => ({ rows: JSON.parse(body).startRow < 50000 ? rows : [] })) });
  const got = await full.query({ startDate: "a" });
  assert.deepEqual([got.rows.length, got.truncated], [50000, true]);
});

test("a brand split with one window beats names that cover one window", () => {
  const whole = { branded: { clicks: 1 }, other: { clicks: 2 } }, rows = { native: { current: whole, previous: null }, exports: { current: null, previous: null } };
  assert.equal(brandChoice(rows, { current: {}, previous: null }, true).method, "native");
  assert.equal(brandChoice(rows, { current: {}, previous: {} }, true).method, "aliases");
});

test("an address that is already encoded is asked for as it is", () => {
  const config = makeConfig({ routes: { intended: [], entries: ["/"], priority: ["/a%26b", "/caf\u00e9"] } });
  assert.deepEqual(inspectionList(null, config), ["https://example.com/a%26b", "https://example.com/caf%C3%A9"]);
});

test("a page type may mention passwords, and a source that is off cannot be required", () => {
  assert.deepEqual(configProblems(makeConfig({ types: { "password-tips": ["/guide-01"] } })), []);
  assert.match(configProblems(makeConfig({ search: null, brand: null, required: ["ai"] })).join(), /turns off/);
});

test("history keeps a build that came back, and a lost run does not stop the next", () => {
  const state = folder(), empty = { gate: [], answers: [], links: null, ledger: null, jobs: {} };
  mkdirSync(join(state, "runs"));
  let history = empty;
  const builds = [oneFault(), gateRows([unitRow("meta.title", "content", ["/", "/pricing"])], []), oneFault()];
  builds.forEach((rows, i) => {
    const at = `2026-12-2${i + 1}T12:00:00.000Z`, run = `2026122${i + 1}T120000Z-abcdef`, snap = snapshot([gateSource(rows, { observedAt: at, collectedAt: at })], { config: makeConfig(quiet), run });
    saveRun(state, snap);
    history = advance(history, snap, analyze(snap));
  });
  assert.equal(history.gate.length, 3);
  const next = [gateSource(builds[1])];
  assert.equal(priorFor(state, history, next).gate.run, "20261223T120000Z-abcdef");
  history.gate.at(-1).run = "20261224T120000Z-abcdef";
  assert.match(priorFor(state, history, next).lost.gate, /missing or damaged/);
});

test("a lock file with no readable holder is not taken over", () => {
  const state = folder();
  writeFileSync(join(state, "lock"), "");
  assert.equal(lock(state).ok, false);
  assert.equal(readFileSync(join(state, "lock"), "utf8"), "");
});

test("pages without a search row have unknown clicks, not zero", () => {
  const pages = { listed: ["current", "previous"], rows: { "/a": { current: { clicks: 1 }, previous: null } } };
  assert.equal(exposureOf(["/lost/"], pages), null);
  assert.equal(exposureOf(["/a", "/lost/"], pages).whole, false);
});

test("runs stored in the same second keep the order they were stored in", () => {
  const state = folder(), runs = [];
  mkdirSync(join(state, "runs"));
  for (let i = 0; i < 20; i++) {
    const clock = `2027-01-01T03:36:50.${String(i * 7).padStart(3, "0")}Z`, run = newRunId(clock, ["example", i]);
    saveRun(state, { run, clock });
    runs.push(run);
  }
  assert.deepEqual(listRuns(state), runs);
  assert.equal(loadRun(state, listRuns(state).at(-1)).run, runs.at(-1));
  assert.deepEqual(retain(state, 3, { gate: [], answers: [] }).gone, runs.slice(0, -3));
  assert.deepEqual(listRuns(state), runs.slice(-3));
});

test("runs from before places were kept still load and sort by their second", () => {
  const state = folder(), old = "20261229T120000Z-ffffff";
  mkdirSync(join(state, "runs"));
  const before = newRunId("2026-12-29T11:59:59.999Z", "a"), after = newRunId("2026-12-29T12:00:01.000Z", "b");
  for (const run of [after, old, before]) writeFileSync(join(state, "runs", `${run}.json.gz`), gzipSync(stable({ digest: digest({ run }), snapshot: { run } })));
  assert.deepEqual(listRuns(state), [before, old, after]);
  assert.equal(loadRun(state, old).run, old);
});
