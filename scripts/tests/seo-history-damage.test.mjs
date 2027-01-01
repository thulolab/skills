import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { digest, stable } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import { runsOf, site } from "./scorecard-site.mjs";
import { certifier, source } from "./seo-bundles.mjs";

const certify = certifier();
const check = (s) => certify("check", "--kind", "history", "--bundle", s.state).status;
const historyOf = (s) => join(s.state, "history.json");
const storeOf = (s) => JSON.parse(readFileSync(historyOf(s), "utf8")).store;
const withRuns = (count, limit) => {
  const s = site();
  if (limit) s.set((c) => { c.retention = { runs: limit }; });
  for (let i = 0; i < count; i += 1) assert.equal(s.go("run").status, 0);
  return s;
};
const replace = (s, file, bytes) => {
  const path = join(s.state, "runs", file), was = readFileSync(path);
  chmodSync(path, 0o600);
  writeFileSync(path, bytes);
  return () => writeFileSync(path, was);
};
const resealed = (s, file) => {
  const stored = JSON.parse(gunzipSync(readFileSync(join(s.state, "runs", file))));
  stored.snapshot.sources[0].collectedAt = "2026-01-01T00:00:00.000Z";
  return gzipSync(stable({ snapshot: stored.snapshot, digest: digest(stored.snapshot) }));
};
const refused = (s, file, ...args) => {
  const out = s.go(...args);
  assert.equal(out.status, 1, args.join(" ") + out.stderr);
  assert.ok(out.stderr.includes(file), out.stderr);
  assert.match(out.stderr, /from a backup[^]*scorecard\.mjs rebuild --site/);
  assert.notEqual(check(s), 0);
  return out;
};
const rebuild = (s) => {
  const out = s.go("rebuild");
  assert.equal(out.status, 0, out.stderr);
  assert.equal(check(s), 0);
  return out.stdout;
};

test("a run that changed after it was stored is named by every later run and never certified again", () => {
  for (const change of [() => "not a run any more", resealed]) {
    const s = withRuns(2), [first] = runsOf(s), putBack = replace(s, first, change(s, runsOf(s)[0]));
    for (let count = 3; count < 5; count += 1) {
      const out = refused(s, first, "run");
      assert.match(out.stdout, /example\.test .*Report complete/);
      assert.equal(runsOf(s).length, count);
    }
    putBack();
    assert.equal(s.go("run").status, 0);
    assert.equal(check(s), 0);
    assert.deepEqual(storeOf(s).missing, []);
  }
});

test("a certificate that is gone does not let a changed run through", () => {
  const s = withRuns(2), [first] = runsOf(s);
  replace(s, first, resealed(s, first));
  for (const name of ["certificate.json"]) rmSync(join(s.state, name));
  refused(s, first, "run");
  const issued = certify("issue", "--kind", "history", "--bundle", s.state, "--site", "example", "--run", storeOf(s).latest);
  assert.equal(issued.status, 1);
  assert.match(issued.stderr, /SEO-RUN-16/);
  assert.ok(issued.stderr.includes(first), issued.stderr);
});

test("a limit never removes a run while a changed one is unsettled", () => {
  const s = withRuns(3, 3), [first] = runsOf(s);
  replace(s, first, "half");
  refused(s, first, "run");
  assert.ok(runsOf(s).includes(first));
  rebuild(s);
  assert.equal(s.go("run").status, 0);
  assert.equal(runsOf(s).length, 3);
  assert.deepEqual(storeOf(s).missing, [first]);
});

test("a stored run that cannot be opened is named as well", { skip: process.getuid?.() === 0 }, () => {
  const s = withRuns(2), [first] = runsOf(s), path = join(s.state, "runs", first);
  chmodSync(path, 0);
  refused(s, first, "run");
  rebuild(s);
  assert.deepEqual(storeOf(s).missing, [first]);
});

test("a rebuild sets a changed run aside and it stays named as missing, also after the history is lost", () => {
  const s = withRuns(3), [, second] = runsOf(s), jobs = JSON.parse(readFileSync(historyOf(s), "utf8")).ledger;
  replace(s, second, "half");
  const told = rebuild(s);
  assert.ok(told.includes(second) && told.includes(join(s.state, "damaged")), told);
  assert.equal(readdirSync(join(s.state, "damaged"), { recursive: true }).filter((file) => file.endsWith(second)).length, 1);
  assert.deepEqual(JSON.parse(readFileSync(historyOf(s), "utf8")).ledger, jobs);
  for (let i = 0; i < 2; i += 1) {
    assert.deepEqual([storeOf(s).missing, runsOf(s).includes(second)], [[second], false]);
    assert.ok(certify("explain", "--bundle", s.state).stdout.includes(second));
    assert.equal(s.go("run").status, 0);
  }
  rmSync(historyOf(s));
  rebuild(s);
  assert.deepEqual(storeOf(s).missing, [second]);
});

test("the newest run keeps its place when it was changed, and a good copy is taken back", () => {
  const s = withRuns(3), newest = runsOf(s).at(-1), good = readFileSync(join(s.state, "runs", newest));
  replace(s, newest, "half");
  rebuild(s);
  assert.equal(s.go("run").status, 0);
  assert.deepEqual(runsOf(s).map((file) => Number(file.slice(0, 9))), [1, 2, 4]);
  writeFileSync(join(s.state, "runs", newest), resealed(s, runsOf(s)[0]));
  refused(s, newest, "run");
  writeFileSync(join(s.state, "runs", newest), good);
  assert.equal(s.go("run").status, 0);
  assert.deepEqual(storeOf(s).missing, []);
  assert.equal(check(s), 0);
});

test("a changed run is found when nothing is left but the stored runs", () => {
  const s = withRuns(3), [first] = runsOf(s);
  replace(s, first, "half");
  for (const name of ["history.json", "certificate.json"]) rmSync(join(s.state, name));
  assert.equal(s.go("run").status, 1);
  rebuild(s);
  assert.deepEqual(storeOf(s).missing, [first]);
});

test("a run no history knew is not taken in when it is damaged", () => {
  const s = withRuns(2), before = readFileSync(historyOf(s));
  assert.equal(s.go("run").status, 0);
  const newest = runsOf(s).at(-1);
  writeFileSync(historyOf(s), before);
  replace(s, newest, "half");
  refused(s, newest, "run");
  rebuild(s);
  assert.deepEqual(storeOf(s).missing, [newest]);
});

test("an older history over a damaged run gets no certificate until the run is back or named as missing", () => {
  const s = withRuns(1), plain = (file) => file.slice(10);
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  assert.equal(s.go("run").status, 0);
  const { jobs, gate, answers, links, ledger } = JSON.parse(readFileSync(historyOf(s), "utf8")), [first] = runsOf(s).map(plain);
  for (const file of runsOf(s)) renameSync(join(s.state, "runs", file), join(s.state, "runs", plain(file)));
  writeFileSync(historyOf(s), JSON.stringify({ version: 1, gate, answers, links, ledger, jobs }));
  rmSync(join(s.state, "certificate.json"));
  const putBack = replace(s, first, "half"), migrate = () => spawnSync(process.execPath, [join(source, "certify.mjs"), "migrate", "--site", s.site], { encoding: "utf8", env: s.env }).stdout;
  assert.match(migrate(), new RegExp(`OPEN[^]*${first} changed after it was stored, or cannot be read[^]*scorecard\\.mjs rebuild --site`));
  assert.equal(existsSync(join(s.state, "certificate.json")), false);
  const older = readFileSync(historyOf(s));
  rebuild(s);
  assert.deepEqual(storeOf(s).missing, [first]);
  writeFileSync(historyOf(s), older);
  rmSync(join(s.state, "certificate.json"));
  putBack();
  assert.match(migrate(), /the list of runs gets its certificate/);
  assert.equal(check(s), 0);
});

test("the schedule names a changed run in its plan and after its tick", () => {
  const s = withRuns(2), [first] = runsOf(s);
  replace(s, first, resealed(s, first));
  const plan = s.go("schedule");
  assert.equal(plan.status, 1);
  assert.ok((plan.stdout + plan.stderr).includes(first), plan.stdout);
  const tick = refused(s, first, "schedule", "--tick");
  assert.doesNotMatch(tick.stdout, /The next tick goes by the new history/);
  assert.deepEqual(JSON.parse(readFileSync(historyOf(s), "utf8")).jobs, {});
  assert.equal(existsSync(join(s.state, "damaged")), false);
});
