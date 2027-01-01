import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { gunzipSync } from "node:zlib";
import { A, B, HOME, runsOf, shape, site } from "./scorecard-site.mjs";
import { certifier } from "./seo-bundles.mjs";

const certify = certifier();
const bundle = (s) => join(s.state, "reports", readdirSync(join(s.state, "reports")).at(-1));
const edit = (path, change) => { const value = JSON.parse(readFileSync(path, "utf8")); change(value); writeFileSync(path, JSON.stringify(value)); };
const sealed = (s) => JSON.parse(gunzipSync(readFileSync(join(s.state, "runs", runsOf(s).at(-1))))).snapshot;
const claiming = (s, verdict, status) => {
  const bin = join(s.repo, "bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, "python3"), `#!/bin/sh\necho '${JSON.stringify({ verdict, property: "SEO-SC-001", message: "planted" })}'\nexit ${status}\n`);
  chmodSync(join(bin, "python3"), 0o755);
  s.env.PATH = bin + delimiter + s.env.PATH;
  return () => { s.env.PATH = s.env.PATH.slice(bin.length + 1); };
};

test("a run leaves a certified report and history, and an edit to either is found", () => {
  const s = site();
  assert.equal(s.go("run").status, 0);
  const report = bundle(s);
  assert.equal(certify("check", "--kind", "scorecard", "--bundle", report).status, 0);
  assert.match(certify("explain", "--bundle", report).stdout, /gains[^]*Not claimed/);
  assert.equal(certify("check", "--kind", "history", "--bundle", s.state).status, 0);
  assert.match(certify("explain", "--bundle", s.state).stdout, /Covers the stored runs/);
  edit(join(report, "report.json"), (r) => { r.categories.content.value = 12; });
  const broken = certify("check", "--bundle", report);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /SEO-SC-001/);
  edit(join(s.state, "history.json"), (h) => { h.jobs["weekly-run"] = new Date(Date.now() + 1000).toISOString(); });
  const claimed = certify("check", "--bundle", s.state);
  assert.equal(claimed.status, 1);
  assert.match(claimed.stderr, /SEO-RUN-12/);
  for (const args of [["schedule"], ["schedule", "--tick"]]) {
    const refused = s.go(...args);
    assert.deepEqual([refused.status, refused.stdout], [1, ""]);
    assert.match(refused.stderr, /was edited by hand[^]*scorecard\.mjs rebuild/);
  }
  assert.equal(runsOf(s).length, 1);
  assert.equal(s.go("rebuild").status, 0);
  assert.equal(s.go("schedule").status, 0);
});

test("a report that names the address of another site is refused", () => {
  const s = site();
  assert.equal(s.go("run").status, 0);
  const report = bundle(s);
  edit(join(report, "report.json"), (r) => { r.origin = "https://elsewhere.example"; });
  const broken = certify("check", "--bundle", report);
  assert.equal(broken.status, 2);
  assert.match(broken.stderr, /another address than the site of the run/);
});

test("a refused report is neither printed nor stored, and the run exits 1", () => {
  const s = site();
  assert.equal(s.go("run").status, 0);
  const before = runsOf(s), history = readFileSync(join(s.state, "history.json"), "utf8"), restore = claiming(s, "rejected", 1);
  const out = s.go("run");
  assert.deepEqual([out.status, out.stdout], [1, ""]);
  assert.match(out.stderr, /was refused, so it is not shown or stored[^]*planted/);
  assert.deepEqual(runsOf(s), before);
  assert.equal(readFileSync(join(s.state, "history.json"), "utf8"), history);
  const files = shape(s);
  for (const command of ["replay", "detail"]) {
    const again = s.go(command, "--run", "latest", "--json");
    assert.deepEqual([again.status, again.stdout], [1, ""]);
  }
  assert.deepEqual(shape(s), files);
  restore();
  assert.equal(s.go("run").status, 0);
  assert.equal(readdirSync(join(s.state, "reports")).length, 2);
});

test("a history certificate from an older checker is renewed when the rules still hold", () => {
  const s = site(), path = join(s.state, "certificate.json");
  s.go("run");
  edit(path, (c) => { c.checker.digest = "0".repeat(64); });
  assert.equal(certify("check", "--bundle", s.state).status, 3);
  assert.equal(s.go("schedule").status, 0);
  assert.equal(certify("check", "--bundle", s.state).status, 0);
  edit(join(s.state, "history.json"), (h) => { h.links = { old: 1 }; });
  assert.equal(s.go("schedule").status, 1);
});

test("a run that leaves the folder unrecorded is found, and the next run records it as missing", () => {
  const s = site(), store = () => JSON.parse(readFileSync(join(s.state, "history.json"), "utf8")).store;
  s.go("run");
  s.go("run");
  const [first] = runsOf(s);
  rmSync(join(s.state, "runs", first), { force: true });
  const lost = certify("check", "--bundle", s.state);
  assert.equal(lost.status, 1);
  assert.match(lost.stderr, /SEO-RUN-11/);
  for (let i = 0; i < 2; i += 1) {
    const next = s.go("run");
    assert.equal(next.status, 0);
    assert.ok(next.stderr.includes(`nobody recorded why: ${first}`), next.stderr);
    assert.deepEqual(store().missing, [first]);
    assert.equal(certify("check", "--bundle", s.state).status, 0);
  }
  assert.ok(certify("explain", "--bundle", s.state).stdout.includes(`Missing from runs/ without a record: ${first}`));
  for (const [rule, change] of [["SEO-RUN-13", (h) => { h.store.missing = []; }], ["SEO-RUN-14", (h) => { h.store.top -= 1; }]]) {
    const path = join(s.state, "history.json"), sound = readFileSync(path, "utf8");
    edit(path, change);
    assert.match(certify("check", "--bundle", s.state).stderr, new RegExp(rule));
    writeFileSync(path, sound);
  }
});

test("latest refuses when the newest run is gone, and the next run takes a place of its own", () => {
  const s = site();
  for (let i = 0; i < 3; i += 1) assert.equal(s.go("run").status, 0);
  const newest = runsOf(s).at(-1);
  rmSync(join(s.state, "runs", newest), { force: true });
  for (const command of ["replay", "detail"]) {
    const refused = s.go(command, "--run", "latest");
    assert.deepEqual([refused.status, refused.stdout], [1, ""]);
    assert.match(refused.stderr, new RegExp(`${newest.slice(10, -8)} is not in `));
  }
  assert.equal(s.go("run").status, 0);
  assert.deepEqual(runsOf(s).map((file) => Number(file.slice(0, 9))), [1, 2, 4]);
  assert.deepEqual(JSON.parse(readFileSync(join(s.state, "history.json"), "utf8")).store.missing, [newest]);
  assert.equal(s.go("replay", "--run", "latest").status, 0);
  assert.equal(certify("check", "--bundle", s.state).status, 0);
});

test("a limit removes the report with its run, and the history says which", () => {
  const s = site();
  s.set((c) => { c.retention = { runs: 2 }; });
  for (let i = 0; i < 4; i += 1) assert.equal(s.go("run").status, 0);
  assert.equal(readdirSync(join(s.state, "reports")).length, runsOf(s).length);
  assert.equal(certify("check", "--bundle", s.state).status, 0);
  edit(join(s.state, "history.json"), (h) => { h.store.removed = []; h.store.before = h.store.before.slice(-1); });
  assert.notEqual(certify("check", "--bundle", s.state).status, 0);
});

test("a run never starts from a missing or edited history, and rebuild brings the open work back", () => {
  const s = site([HOME, { ...A, description: "short" }, B]), path = join(s.state, "history.json");
  s.go("run");
  assert.equal(s.go("run").status, 0);
  const sound = JSON.parse(readFileSync(path, "utf8")), runs = runsOf(s);
  assert.ok(Object.keys(sound.ledger).length);
  const faults = { "is missing": () => rmSync(path), "was edited by hand": () => edit(path, (h) => { h.ledger = {}; }), "was edited": () => edit(path, (h) => { h.ledger = {}; delete h.store; delete h.seal; }), "is not valid JSON": () => writeFileSync(path, "{ half") };
  for (const [fault, plant] of Object.entries(faults)) {
    plant();
    for (const args of [["run"], ["schedule", "--tick"], ["replay", "--run", "latest"]]) {
      const refused = s.go(...args);
      assert.deepEqual([refused.status, refused.stdout], [1, ""], fault);
      assert.match(refused.stderr, new RegExp(`history\\.json ${fault}[^]*scorecard\\.mjs rebuild --site`));
    }
    assert.deepEqual(runsOf(s), runs);
    assert.equal(s.go("rebuild").status, 0);
    const { ledger, gate, store, jobs } = JSON.parse(readFileSync(path, "utf8"));
    assert.deepEqual({ ledger, gate, latest: store.latest, top: store.top, jobs }, { ledger: sound.ledger, gate: sound.gate, latest: sound.store.latest, top: 2, jobs: {} });
    assert.equal(certify("check", "--bundle", s.state).status, 0);
  }
  assert.match(s.go("rebuild").stdout, /holds/);
  assert.equal(s.go("run").status, 0);
});

test("a second site with the same id is refused by every command, and a moved site keeps its history", () => {
  const one = site(), two = site([HOME, A, { url: "/c/", title: "Another example page to read" }]);
  for (const name of readdirSync(two.site, { recursive: true }).filter((file) => /^(site\.config\.json|seo.scorecard\.config\.json|dist.*\.(html|xml|txt|json))$/.test(file))) {
    const path = join(two.site, name);
    writeFileSync(path, readFileSync(path, "utf8").replaceAll("example.test", "other.test"));
  }
  two.env.SCORECARD_HOME = one.env.SCORECARD_HOME;
  assert.equal(one.go("run").status, 0);
  const held = shape(one), [name] = runsOf(one);
  for (const args of [["run"], ["refresh"], ["replay", "--run", "latest"], ["detail", "--run", name.slice(10, -8)], ["schedule"], ["schedule", "--tick"], ["budget"], ["rebuild"]]) {
    const refused = two.go(...args);
    assert.deepEqual([refused.status, refused.stdout], [1, ""], args.join(" "));
    assert.match(refused.stderr, /the id example belongs to example\.test[^]*Give other\.test an id of its own/);
  }
  assert.deepEqual(shape(one), held);
  assert.equal(JSON.parse(readFileSync(join(one.state, "history.json"), "utf8")).store.address, "example.test");
  assert.match(certify("explain", "--bundle", one.state).stdout, /stored runs of example\.test/);
  rmSync(join(one.state, "history.json"));
  const rebuilt = two.go("rebuild");
  assert.equal(rebuilt.status, 1);
  assert.match(rebuilt.stderr, /belongs to example\.test/);
  assert.equal(one.go("rebuild").status, 0);
  two.set((config) => { config.origins.push("https://www.example.test"); });
  assert.equal(two.go("run").status, 0);
});

test("a run whose history was never written is taken in before the next one", () => {
  const s = site([HOME, { ...A, description: "short" }, B]), path = join(s.state, "history.json");
  s.go("run");
  const before = readFileSync(path, "utf8");
  s.draw(A);
  const { json } = s.go("run", "--json");
  writeFileSync(path, before);
  s.draw({ ...B, description: "short" });
  assert.equal(s.go("run").status, 0);
  assert.equal(sealed(s).prior.gate.run, json.run);
  assert.equal(certify("check", "--bundle", s.state).status, 0);
});

test("a history of an older version is refused with the command that brings it over", () => {
  const s = site(), path = join(s.state, "history.json");
  s.go("run");
  const [name] = runsOf(s), { jobs, gate, answers, links, ledger } = JSON.parse(readFileSync(path, "utf8"));
  renameSync(join(s.state, "runs", name), join(s.state, "runs", name.slice(10)));
  writeFileSync(path, JSON.stringify({ version: 1, gate, answers, links, ledger, jobs }));
  rmSync(join(s.state, "certificate.json"));
  for (const args of [["run"], ["schedule"], ["rebuild"]]) {
    const refused = s.go(...args);
    assert.deepEqual([refused.status, refused.stdout], [1, ""]);
    assert.match(refused.stderr, /older version[^]*certify\.mjs doctor --site[^]*migrate --site/);
  }
  assert.equal(runsOf(s).length, 1);
});

test("the spending statement is certified, and a kinder one is refused", () => {
  const s = site(), ledger = join(s.state, "audits/2026-12-20.json"), now = new Date().toISOString();
  const asked = (charge, more = {}) => ({ settled: true, reserved: 500000, attempts: [{ startedAt: now, finishedAt: now, charge, hold: 500000, outcome: "done", ...more }] });
  s.set((c) => { c.budgets = { prompts: 5, usd: 2, usdPerCall: 0.5, retries: 0, acceptOverrun: true }; });
  mkdirSync(join(s.state, "audits"), { recursive: true });
  writeFileSync(ledger, JSON.stringify({ version: 2, unit: "one millionth of a dollar", calls: { one: asked(300000), two: asked(null, { finishedAt: null }) } }));
  const out = s.go("budget"), folder = join(s.state, "spending");
  assert.equal(out.status, 1);
  assert.match(out.stdout, /\$0\.30 charged, \$0\.50 held[^]*open: 2026-12-20\/two/);
  assert.equal(certify("check", "--kind", "spending", "--bundle", folder).status, 0);
  assert.match(certify("explain", "--bundle", folder).stdout, /1 open/);
  for (const [rule, change] of [["SEO-BUD-11", (x) => { x.charged = 0; }], ["SEO-BUD-11", (x) => { x.held = 0; }], ["SEO-BUD-11", (x) => { x.committed -= 1; }], ["SEO-BUD-13", (x) => { x.live = 1; }], ["SEO-BUD-06", (x) => { x.halted = true; }], ["SEO-BUD-12", (x) => { x.open = []; }], ["SEO-BUD-12", (x) => { x.clear = true; }]]) {
    s.go("budget");
    edit(join(folder, "spending.json"), change);
    const refused = certify("check", "--bundle", folder);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, new RegExp(rule));
  }
  const restore = claiming(s, "rejected", 1), hidden = s.go("budget");
  assert.deepEqual([hidden.status, hidden.stdout], [1, ""]);
  restore();
});
