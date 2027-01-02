import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runsOf, site } from "./scorecard-site.mjs";
import { certifier } from "./seo-bundles.mjs";

const certify = certifier();
const historyOf = (s) => join(s.state, "history.json");
const storeOf = (s) => JSON.parse(readFileSync(historyOf(s), "utf8")).store;
const edit = (s, change) => { const value = JSON.parse(readFileSync(historyOf(s), "utf8")); change(value); writeFileSync(historyOf(s), JSON.stringify(value)); };
const sound = (s) => assert.equal(certify("check", "--kind", "history", "--bundle", s.state).status, 0);
const withRuns = (count) => {
  const s = site();
  for (let i = 0; i < count; i += 1) assert.equal(s.go("run").status, 0);
  return s;
};
const loseTheNewest = (s) => {
  const gone = runsOf(s).at(-1);
  rmSync(join(s.state, "runs", gone), { force: true });
  return gone;
};
const rebuild = (s) => {
  const out = s.go("rebuild");
  assert.equal(out.status, 0, out.stderr);
  return out.stdout;
};

test("a rebuild keeps the place and the name of a run that vanished, while the old history can be read", () => {
  const ways = {
    "a job typed in": (h) => { h.jobs = { "weekly-run": "2027-01-01T00:00:00.000Z" }; },
    "the name of the lost run taken out": (h) => { for (const list of ["before", "expected", "missing"]) h.store[list] = h.store[list].filter((file) => !file.startsWith("000000003")); },
    "a lower top typed in": (h) => { h.store.top = 1; },
  };
  for (const [way, change] of Object.entries(ways)) {
    const s = withRuns(3), gone = loseTheNewest(s), named = way !== "the name of the lost run taken out" ? [gone] : [];
    edit(s, change);
    assert.equal(s.go("run").status, 1, way);
    const told = rebuild(s);
    assert.deepEqual([storeOf(s).top, storeOf(s).missing], [3, named], way);
    if (named.length) assert.ok(told.includes(gone), told);
    assert.doesNotMatch(told, /can be given again/);
    sound(s);
    assert.equal(s.go("run").status, 0);
    assert.deepEqual(runsOf(s).map((file) => Number(file.slice(0, 9))), [1, 2, 4], way);
    assert.deepEqual([storeOf(s).top, storeOf(s).missing], [4, named], way);
    sound(s);
  }
});

test("a run already named as missing stays named after a rebuild", () => {
  const s = withRuns(3), gone = loseTheNewest(s);
  assert.equal(s.go("run").status, 0);
  edit(s, (h) => { h.ledger = {}; });
  rebuild(s);
  assert.deepEqual([storeOf(s).top, storeOf(s).missing], [4, [gone]]);
  assert.equal(s.go("run").status, 0);
  assert.deepEqual(storeOf(s).missing, [gone]);
  sound(s);
});

test("a rebuild that cannot read the old history says what nobody can know", () => {
  const ways = [(s) => rmSync(historyOf(s)), (s) => writeFileSync(historyOf(s), "{ half"), (s) => edit(s, (h) => { h.store.before = "none"; }), (s) => edit(s, (h) => { h.store.top = "3"; }), (s) => edit(s, (h) => { h.store.missing = ["notes.txt"]; })];
  for (const lose of ways) {
    const s = withRuns(2);
    loseTheNewest(s);
    lose(s);
    assert.match(rebuild(s), /A run that vanished before this cannot be named, and its place can be given again/, String(lose));
    sound(s);
    assert.equal(s.go("run").status, 0);
  }
});
