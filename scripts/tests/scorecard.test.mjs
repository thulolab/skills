import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { hostname } from "node:os";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { digest, stable } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { makeSite, put, urlFile, page } from "../../skills/growth/thulolab-website/tests/gate-fixture.mjs";

const CLI = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/scorecard.mjs");
const HOME = { url: "/", body: '<a href="/a/">First example</a> <a href="/b/">Second example</a>' };
const A = { url: "/a/", title: "First example page to read" }, B = { url: "/b/", title: "Second example page to read" };
const GONE = '<a href="/gone/">Old guide</a>';

function site(pages = [HOME, A, B], more = {}) {
  const made = makeSite(pages, more);
  put(made.site, "scripts/build.mjs", "");
  const path = join(made.site, "seo/scorecard.config.json");
  const set = (fn) => { const c = JSON.parse(readFileSync(path, "utf8")); fn(c); writeFileSync(path, JSON.stringify(c)); };
  set((c) => Object.assign(c, { search: null, brand: null, links: null, answers: null }));
  const env = { ...process.env, SITE_CACHE: join(made.repo, "cache"), SCORECARD_HOME: join(made.repo, "state") };
  delete env.SITE_CONFIG_FILE;
  const { site: id } = JSON.parse(readFileSync(path, "utf8"));
  const go = (...args) => { const r = spawnSync(process.execPath, [CLI, ...args, "--site", made.site], { encoding: "utf8", env }); return { ...r, json: r.stdout.startsWith("{") ? JSON.parse(r.stdout) : null }; };
  return { ...made, go, set, env, state: join(made.repo, "state", id), draw: (p) => put(made.site, urlFile(p.url), page(p)) };
}
const runsOf = (s) => readdirSync(join(s.state, "runs")).sort();
const shape = (s) => readdirSync(s.state, { recursive: true }).sort().map((f) => { try { return [f, digest(readFileSync(join(s.state, f), "latin1"))]; } catch { return [f, "folder"]; } });
const rewrite = (s, fn, seal = true) => {
  const name = runsOf(s).filter((f) => f.endsWith(".json.gz")).at(-1), path = join(s.state, "runs", name), stored = JSON.parse(gunzipSync(readFileSync(path)));
  fn(stored.snapshot);
  if (seal) stored.digest = digest(stored.snapshot);
  chmodSync(path, 0o600);
  writeFileSync(path, gzipSync(stable(stored)));
};

test("a run with gate defects is a valid report, strict asks for more, and usage faults are 2", () => {
  const s = site(), out = s.go("run", "--json");
  assert.equal(out.status, 0, out.stderr);
  assert.equal(out.json.gate.verdict, "FAIL");
  assert.equal(out.json.status, "complete");
  assert.match(out.stderr, /building and testing/);
  assert.equal(s.go("run", "--strict").status, 0);
  s.set((c) => { c.links = { imports: "seo/scorecard/links", ratings: "seo/scorecard/r.json", sharedHosts: [] }; });
  assert.equal(s.go("run").status, 0);
  assert.equal(s.go("run", "--strict").status, 1);
  s.set((c) => { c.required = ["gate", "links"]; });
  assert.equal(s.go("run").status, 1);
  for (const args of [["frob"], [], ["run", "--nope"], ["replay"], ["run", "--task", "x"], ["replay", "--run", "../../x"], ["run", "--config", "none.json"]]) assert.equal(s.go(...args).status, 2, args.join(" "));
  s.set((c) => { c.required = ["gate"]; c.version = 9; });
  assert.equal(s.go("run").status, 1);
  assert.match(spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" }).stdout, /examples/);
});

test("credentials in the config are refused by name", () => {
  const s = site();
  s.set((c) => { c.access_token = "ya29.abcdefghijklmnop"; });
  const out = s.go("run");
  assert.equal(out.status, 1);
  assert.match(out.stderr, /access_token looks like a credential/);
  assert.doesNotMatch(out.stderr, /ya29/);
});

test("replay and detail need no site build, change nothing, and give the same report", () => {
  const s = site([{ ...HOME, body: HOME.body + GONE }, { ...A, description: "short" }, B]), first = s.go("run"), json = s.go("replay", "--run", "latest", "--json");
  renameSync(join(s.site, "dist"), join(s.site, "gone"));
  const before = shape(s), again = s.go("replay", "--run", "latest", "--offline");
  assert.equal(again.status, 0, again.stderr);
  assert.equal(again.stdout, first.stdout);
  assert.deepEqual(s.go("replay", "--run", json.json.run, "--json").stdout, json.stdout);
  assert.match(first.stdout, /P1\s+\/gone\/\s+Broken from 1 page/);
  const unit = s.go("detail", "--run", "latest", "--unit", "meta.description");
  assert.match(unit.stdout, /2 pass, 1 fail of 3/);
  const task = json.json.tasks.find((t) => t.unit === "meta.description");
  assert.match(s.go("detail", "--run", "latest", "--task", task.id).stdout, new RegExp(task.findings[0]));
  assert.equal(s.go("detail", "--run", "latest", "--task", "T00000000").status, 2);
  assert.deepEqual(shape(s), before);
});

test("a shared fault opens one task, and only a new test closes it", () => {
  const nav = (p) => ({ ...p, body: (p.body ?? "") + '<a href="/gone/">Old guide</a>' }), s = site([nav(HOME), nav(A), B]);
  assert.equal(s.go("run", "--json").json.tasks.find((t) => t.title === "/gone/").members.length, 2);
  s.draw(A);
  const half = s.go("run", "--json").json;
  assert.ok(half.closed.some((c) => c.member === "link|/a/|/gone/"));
  assert.ok(half.tasks.some((t) => t.title === "/gone/"));
  s.draw(HOME);
  const done = s.go("run", "--json").json;
  assert.ok(!done.tasks.some((t) => t.title === "/gone/"));
  assert.ok(done.closed.some((c) => c.member === "link|/|/gone/"));
});

test("repairs show against the build before, and the same build is stored once in history", () => {
  const s = site([HOME, { ...A, description: "short" }, B]);
  s.go("run");
  s.go("run");
  const history = () => JSON.parse(readFileSync(join(s.state, "history.json"), "utf8"));
  assert.equal(history().gate.length, 1);
  s.draw(A);
  const { change } = s.go("run", "--json").json.categories.content;
  assert.ok(change.matched > 0);
  assert.equal(change.regressions, 0);
  assert.equal(history().gate.length, 2);
  assert.equal(runsOf(s).length, 3);
});

test("a page that leaves takes its task along as superseded, not as repaired", () => {
  const s = site([HOME, { ...A, description: "short" }, B]);
  s.go("run");
  renameSync(join(s.site, "dist/a"), join(s.repo, "moved"));
  const out = s.go("run", "--json").json;
  assert.ok(out.superseded.some((x) => x.member.startsWith("meta.description|/a/")));
  assert.ok(!out.closed.some((x) => x.member.startsWith("meta.description|/a/")));
});

test("a crashed check, a failed build and a silent gate hide scores and keep open work open", () => {
  const s = site([HOME, { ...A, description: "short" }, B]);
  s.go("run");
  const rules = join(s.site, "scripts/lib/seo/rules-page-head.ts"), source = readFileSync(rules, "utf8");
  writeFileSync(rules, source.replace(/(id: "meta\.description"[\s\S]*?run[^{]*\{)/, '$1 throw new Error("planted"); '));
  const crashed = s.go("run", "--json");
  assert.equal(crashed.status, 0);
  assert.equal(crashed.json.categories.content.value, null);
  assert.notEqual(crashed.json.categories.technical.value, null);
  assert.ok(crashed.json.carried.some((c) => c.member.startsWith("meta.description|/a/")));
  writeFileSync(rules, source);
  put(s.site, "scripts/build.mjs", 'console.error("no such module"); process.exit(3);');
  const unbuilt = s.go("run");
  assert.equal(unbuilt.status, 1);
  assert.match(unbuilt.stdout, /no build tested\s+Gate UNKNOWN/);
  assert.match(unbuilt.stdout, /does not show that the site is clean/);
  assert.match(unbuilt.stdout, /no such module/);
  put(s.site, "scripts/build.mjs", "");
  put(s.site, "scripts/check-seo.ts", "process.exit(1);");
  assert.match(s.go("run").stdout, /wrote no report/);
  assert.equal(JSON.parse(readFileSync(join(s.state, "history.json"), "utf8")).gate.length, 1);
});

test("an external check that crashes leaves the report partial", () => {
  const s = site([HOME, A, B], { external: [["boom", "throw new Error('Bearer abcdefghijklmnopqrstuvwxyz')"]] }), out = s.go("run", "--json");
  assert.equal(out.json.status, "partial");
  assert.ok(out.json.gaps[0].reasons.some((r) => r.code === "external-crash"));
  assert.equal(s.go("run", "--strict").status, 1);
});

test("baselines stay as they were, and known debt still counts against the score", () => {
  const s = site([HOME, { ...A, description: "short" }, { ...B, description: "short" }]);
  const found = s.go("run", "--json").json, before = found.categories.content.value;
  const fault = found.tasks.find((t) => t.unit === "meta.description").fix;
  put(s.site, "seo/baseline.json", JSON.stringify({ _adopted: [{ by: "the owner", on: "2026-12-01", rules: { "meta.description": 1 } }], "meta.description": { [fault]: [A.url, B.url] } }));
  const text = readFileSync(join(s.site, "seo/baseline.json"), "utf8"), out = s.go("run", "--json").json;
  assert.equal(out.categories.content.value, before);
  assert.equal(out.categories.content.units.find((u) => u.unit === "meta.description").known, 2);
  assert.equal(readFileSync(join(s.site, "seo/baseline.json"), "utf8"), text);
});

test("secrets reach neither the stored run nor any output", () => {
  const s = site([{ ...HOME, body: '<a href="/x?access_token=abcdef1234567890">Bearer abcdefghijklmnopqrstuvwxyz</a>' }, A], { external: [["leaky", "console.log('client_secret=abcdef1234567890 ya29.abcdefghijklmnop ana@example.com'); process.exit(1)"]] });
  const all = [s.go("run"), s.go("run", "--json"), s.go("detail", "--run", "latest"), s.go("replay", "--run", "latest", "--json")].map((r) => r.stdout + r.stderr).join("") + runsOf(s).map((f) => gunzipSync(readFileSync(join(s.state, "runs", f)))).join("");
  for (const secret of ["abcdef1234567890", "abcdefghijklmnopqrstuvwxyz", "ya29.abc", "ana@example.com"]) assert.ok(!all.includes(secret), secret);
  assert.ok(all.includes("[redacted"));
});

test("a changed run, an unknown policy and a half-written file are caught", () => {
  const s = site();
  s.go("run");
  put(s.state, "runs/20260101T000000Z-abcdef.json.gz.partial-1", "half");
  assert.equal(s.go("replay", "--run", "latest").status, 0);
  rewrite(s, (x) => { x.clock = "2027-01-01T00:00:00.000Z"; }, false);
  assert.match(s.go("replay", "--run", "latest").stderr, /changed after it was stored/);
  rewrite(s, (x) => { x.policy.version = 99; });
  assert.match(s.go("replay", "--run", "latest").stderr, /policy 99/);
  rewrite(s, (x) => { x.policy.version = 1; x.reportDigest = "0"; });
  const moved = s.go("replay", "--run", "latest");
  assert.equal(moved.status, 1);
  assert.match(moved.stderr, /does not give the same report/);
});

test("two runs at once: one works, the other says so, and a dead lock is taken over", async () => {
  const s = site();
  put(s.site, "scripts/build.mjs", "await new Promise((r) => setTimeout(r, 900));");
  const start = () => new Promise((done) => { const c = spawn(process.execPath, [CLI, "run", "--site", s.site], { env: s.env }); let text = ""; c.stderr.on("data", (d) => { text += d; }); c.on("close", (code) => done({ code, text })); });
  const both = await Promise.all([start(), start()]);
  assert.deepEqual(both.map((r) => r.code).sort(), [0, 1]);
  assert.match(both.find((r) => r.code === 1).text, /another scorecard for this site is running/);
  assert.equal(runsOf(s).length, 1);
  const { pid } = spawnSync(process.execPath, ["-e", ""]);
  put(s.state, "lock", JSON.stringify({ pid, host: hostname(), since: "2026-01-01" }));
  assert.equal(s.go("run").status, 0);
  assert.ok(!existsSync(join(s.state, "lock")));
  put(s.state, "lock", JSON.stringify({ pid: process.pid, host: hostname(), since: "2026-01-01" }));
  const tick = s.go("schedule", "--tick");
  assert.equal(tick.status, 1);
  assert.match(tick.stdout, /Skipped, and still due: another scorecard/);
});

test("the schedule shows its plan without acting, and a tick runs what is due once", () => {
  const s = site(), plan = s.go("schedule");
  assert.equal(plan.status, 0, plan.stderr);
  assert.match(plan.stdout, /due now\s+weekly-run[\s\S]*due now\s+monthly-refresh[\s\S]*link-export/);
  assert.match(plan.stdout, /Nothing was installed or run\. Paid calls allowed by the config: none/);
  assert.match(plan.stdout, /15 7 \* \* \* PATH='.*' SCORECARD_HOME='.*state' '/);
  assert.equal(runsOf(s).length, 0);
  assert.match(s.go("schedule", "--tick", "--dry-run").stdout, /due now/);
  assert.equal(s.go("schedule", "--tick").status, 0);
  assert.equal(runsOf(s).length, 1);
  assert.match(s.go("schedule", "--tick").stdout, /Nothing else is due/);
  assert.equal(runsOf(s).length, 1);
});

test("a run never pays, whatever the budget says, and old runs go only when asked", () => {
  const s = site(), calls = join(s.repo, "calls"), fake = join(s.repo, "claude");
  writeFileSync(fake, `#!/bin/sh\necho x >> '${calls}'\n`, { mode: 0o755 });
  mkdirSync(join(s.repo, "aeo"));
  s.set((c) => { c.budgets = { prompts: 40, usd: 50, usdPerCall: 0.5, retries: 0 }; c.answers = { dir: "../aeo", engines: ["claude"], buyers: [], repeats: 0, locale: "en-US", wrapper: "{prompt}", panel: { unbranded: [35, 90], branded: 5 }, competitors: [] }; c.retention.runs = 2; });
  s.env.SCORECARD_CLAUDE = fake;
  for (let i = 0; i < 3; i++) assert.equal(s.go("run").status, 0);
  assert.ok(!existsSync(calls));
  assert.ok(runsOf(s).length <= 3);
});

test("a scheduled run that fails stays due", () => {
  const s = site();
  put(s.site, "scripts/build.mjs", "process.exit(3);");
  assert.equal(s.go("schedule", "--tick").status, 1);
  assert.match(s.go("schedule").stdout, /due now\s+weekly-run/);
});

test("a refresh keeps the rating a reviewer typed, and a broken review file fails the command and stays", () => {
  const s = site(), review = join(s.site, "seo/scorecard/link-review.json");
  s.set((c) => { c.links = { imports: "seo/scorecard/links", ratings: "seo/scorecard/link-ratings.json", sharedHosts: [] }; });
  const { property } = JSON.parse(readFileSync(join(s.site, "seo/scorecard.config.json"), "utf8"));
  put(s.site, "seo/scorecard/links/top.csv", "Site,Linking pages,Target pages\nother.org,3,2\n");
  put(s.site, "seo/scorecard/links/a.import.json", JSON.stringify({ version: 1, kind: "links", provider: "google-search-console", property, observedAt: new Date().toISOString().slice(0, 10), files: { sites: "top.csv" } }));
  const first = s.go("refresh");
  assert.equal(first.status, 0, first.stdout + first.stderr);
  const typed = JSON.parse(readFileSync(review, "utf8"));
  Object.assign(typed.queue[0].rating, { rating: "ok", reason: "a neutral listing" });
  writeFileSync(review, JSON.stringify(typed));
  assert.equal(s.go("refresh").status, 0);
  assert.equal(JSON.parse(readFileSync(review, "utf8")).queue[0].rating.reason, "a neutral listing");
  writeFileSync(review, "{ half");
  const broken = s.go("refresh");
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /was left as it is/);
  assert.equal(readFileSync(review, "utf8"), "{ half");
});

test("detail refuses an unknown task in every format", () => {
  const s = site();
  s.go("run");
  for (const args of [["--task", "T00000000"], ["--unit", "no.such"]]) assert.equal(s.go("detail", "--run", "latest", "--json", ...args).status, 2, args.join(" "));
  assert.match(s.go("detail", "--run", "latest").stdout, /Outside both scores/);
});

test("a run that closed a shared fault replays to the same report", () => {
  const gone = (p) => ({ ...p, body: (p.body ?? "") + GONE }), many = ["/verses/", "/verses-calm/", "/verses-rest/"].map((url) => ({ url, title: `Example page about ${url.replaceAll("/", "")}` }));
  const s = site([gone(HOME), ...many.map(gone)]);
  s.go("run");
  for (const p of [HOME, ...many]) s.draw(p);
  const last = s.go("run", "--json"), again = s.go("replay", "--run", "latest", "--json");
  assert.ok(last.json.closed.length >= 4);
  assert.equal(again.status, 0, again.stderr);
  assert.equal(again.stdout, last.stdout);
});
