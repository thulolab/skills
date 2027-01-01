import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { InvalidData, digest, stable } from "../../skills/growth/thulolab-seo/scripts/scorecard/util.mjs";
import * as store from "../../skills/growth/thulolab-seo/scripts/scorecard/store.mjs";

const withState = (work) => {
  const home = mkdtempSync(join(tmpdir(), "run-order-"));
  const state = store.stateFor("example", { SCORECARD_HOME: home });
  store.writeHistory(state, {});
  try { return work(state); } finally { rmSync(home, { recursive: true }); }
};
const snapshot = (run, clock = "2027-01-01T04:07:59.000Z") => ({ run, clock, sources: [] });
const old = (state, run, clock) => writeFileSync(join(state, "runs", run + ".json.gz"), gzipSync(stable({ digest: digest(snapshot(run, clock)), snapshot: snapshot(run, clock) })), { mode: 0o400 });

test("the later of two runs in one second is the latest, whatever their suffixes say", () => withState((state) => {
  store.saveRun(state, snapshot("20270101T040759Z-ee8b94"));
  store.saveRun(state, snapshot("20270101T040759Z-23686a"));
  assert.equal(store.latestRun(state).run, "20270101T040759Z-23686a");
}));

test("a clock that goes backwards does not change which run is latest", () => withState((state) => {
  for (const run of ["20270101T040759Z-aaaaaa", "20261231T235959Z-bbbbbb", "20261231T000000Z-cccccc"]) store.saveRun(state, snapshot(run));
  assert.equal(store.latestRun(state).run, "20261231T000000Z-cccccc");
  assert.deepEqual(store.listRuns(state), ["20270101T040759Z-aaaaaa", "20261231T235959Z-bbbbbb", "20261231T000000Z-cccccc"]);
}));

test("every order of four equal, rising and falling clocks replays in commit order", () => {
  const stamps = ["20270101T000001Z", "20270101T000002Z"], tags = ["ffffff", "000000", "999999", "111111"];
  for (let pick = 0; pick < 16; pick += 1) withState((state) => {
    const runs = tags.map((tag, index) => `${stamps[(pick >> index) & 1]}-${tag}`);
    runs.forEach((run, index) => {
      store.saveRun(state, snapshot(run));
      assert.equal(store.latestRun(state).run, run);
      assert.deepEqual(store.listRuns(state), runs.slice(0, index + 1));
    });
    for (const run of runs) assert.equal(store.loadRun(state, run).run, run);
  });
});

test("a half-written run is invisible and the next run still takes its turn", () => withState((state) => {
  store.saveRun(state, snapshot("20270101T040759Z-aaaaaa"));
  writeFileSync(join(state, "runs", "000000002-20270101T040800Z-bbbbbb.json.gz.partial-7"), "half");
  assert.equal(store.latestRun(state).run, "20270101T040759Z-aaaaaa");
  store.saveRun(state, snapshot("20270101T040801Z-cccccc"));
  assert.equal(store.latestRun(state).run, "20270101T040801Z-cccccc");
}));

test("a stored run is never written again, and a place taken twice stops everything", () => withState((state) => {
  store.saveRun(state, snapshot("20270101T040759Z-aaaaaa"));
  assert.throws(() => store.saveRun(state, snapshot("20270101T040759Z-aaaaaa")), /already stored/);
  const [name] = readdirSync(join(state, "runs"));
  writeFileSync(join(state, "runs", name.replace("aaaaaa", "bbbbbb")), "x");
  assert.throws(() => store.latestRun(state), (error) => error instanceof InvalidData && /same place/.test(error.message));
}));

test("runs from before the change keep their ids, and an order nobody recorded is not invented", () => withState((state) => {
  old(state, "20261230T100000Z-ffffff", "2026-12-30T10:00:00.100Z");
  old(state, "20261230T110000Z-eeeeee", "2026-12-30T11:00:00.100Z");
  assert.equal(store.latestRun(state).run, "20261230T110000Z-eeeeee");
  old(state, "20261230T110000Z-111111", "2026-12-30T11:00:00.900Z");
  assert.equal(store.latestRun(state).run, "20261230T110000Z-111111");
  old(state, "20261230T110000Z-222222", "2026-12-30T11:00:00.900Z");
  assert.throws(() => store.latestRun(state), /order.*unknown[\s\S]*111111[\s\S]*222222/);
  assert.equal(store.loadRun(state, "20261230T110000Z-222222").run, "20261230T110000Z-222222");
  store.saveRun(state, snapshot("20261229T000000Z-abcdef"));
  assert.equal(store.latestRun(state).run, "20261229T000000Z-abcdef");
}));

test("runs named with milliseconds are still found beside older and newer ones", () => withState((state) => {
  old(state, "20270101T033650Z-ffffff", "2027-01-01T03:36:50.001Z");
  old(state, "20270101T033650007Z-000000", "2027-01-01T03:36:50.007Z");
  old(state, "20270101T033650014Z-999999", "2027-01-01T03:36:50.014Z");
  assert.equal(store.latestRun(state).run, "20270101T033650014Z-999999");
  assert.equal(store.loadRun(state, "20270101T033650007Z-000000").run, "20270101T033650007Z-000000");
  const next = store.newRunId("2027-01-01T03:36:50.000Z", "later");
  assert.match(next, /^20270101T033650000Z-/);
  store.saveRun(state, snapshot(next));
  assert.equal(store.latestRun(state).run, next);
  assert.equal(store.listRuns(state).length, 4);
}));

test("a file this version cannot name is refused, not skipped", () => withState((state) => {
  store.saveRun(state, snapshot("20270101T040759Z-aaaaaa"));
  writeFileSync(join(state, "runs", "000000002-20270101T040800123456Z-bbbbbb.json.gz"), "x");
  assert.throws(() => store.latestRun(state), (error) => error instanceof InvalidData && /not named like a stored run/.test(error.message));
  assert.throws(() => store.saveRun(state, snapshot("20270101T040801Z-cccccc")), /not named like a stored run/);
}));

test("a run removed while latest is being read makes the reader look again", () => withState((state) => {
  store.saveRun(state, snapshot("20270101T040759Z-aaaaaa"));
  store.saveRun(state, snapshot("20270101T040759Z-bbbbbb"));
  const files = readdirSync(join(state, "runs")).sort();
  let reads = 0;
  const found = store.latestRun(state, (path) => {
    reads += 1;
    if (reads === 1) {
      store.saveRun(state, snapshot("20270101T040759Z-cccccc"));
      chmodSync(join(state, "runs", files[1]), 0o600);
      rmSync(join(state, "runs", files[1]));
    }
    return store.readRunFile(path);
  });
  assert.equal(found.run, "20270101T040759Z-cccccc");
}));
