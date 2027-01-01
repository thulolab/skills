import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { doomedRuns } from "../../skills/growth/thulolab-seo/scripts/scorecard/runs.mjs";
import { certifier } from "./seo-bundles.mjs";
import * as store from "../../skills/growth/thulolab-seo/scripts/scorecard/store.mjs";

const withState = (work) => {
  const home = mkdtempSync(join(tmpdir(), "retention-"));
  try { return work(store.stateFor("example", { SCORECARD_HOME: home })); } finally { rmSync(home, { recursive: true }); }
};
const tags = ["ffffff", "000000", "999999", "111111", "888888"];
const runs = tags.map((tag) => "20270101T000000Z-" + tag);
const fill = (state) => runs.forEach((run) => store.saveRun(state, { run, clock: "2027-01-01T00:00:00.000Z", sources: [] }));
const entry = (run, n) => ({ run, observedAt: `2027-01-01T00:00:0${n}.000Z`, digest: String(n) });
const history = (gate, answers = []) => ({ version: 1, gate, answers, links: null, ledger: null, jobs: {} });

test("pruning keeps the newest runs by commit order, not by name", () => withState((state) => {
  fill(state);
  const { gone } = store.retain(state, 2, history([]));
  assert.deepEqual(gone, runs.slice(0, 3));
  assert.deepEqual(store.listRuns(state), runs.slice(3));
}));

test("the two newest references of each source survive and no reference is left hanging", () => withState((state) => {
  fill(state);
  const kept = store.retain(state, 2, history([entry(runs[0], 1), entry(runs[1], 2), entry(runs[4], 3)], [entry(runs[2], 1)]));
  assert.deepEqual(store.listRuns(state), runs.slice(1));
  assert.deepEqual(kept.history.gate.map((e) => e.run), [runs[1], runs[4]]);
  const saved = store.readHistory(state);
  for (const e of [...saved.gate, ...saved.answers]) assert.equal(store.loadRun(state, e.run).run, e.run);
}));

test("history is written before a run is removed, so an interruption leaves nothing hanging", () => withState((state) => {
  fill(state);
  const order = [];
  assert.throws(() => store.retain(state, 2, history([entry(runs[0], 1), entry(runs[3], 2), entry(runs[4], 3)]), (run) => { order.push(run); throw new Error("power cut"); }), /power cut/);
  assert.equal(order.length, 1);
  for (const e of store.readHistory(state).gate) assert.equal(store.loadRun(state, e.run).run, e.run);
  store.retain(state, 2, store.readHistory(state));
  assert.deepEqual(store.listRuns(state), runs.slice(3));
}));

test("a file with a strange run name stops the history certificate as it stops the next run", () => withState((state) => {
  const clock = "2027-01-01T00:00:00.000Z", put = (name) => writeFileSync(join(state, "runs", name), "x");
  fill(state);
  const kept = store.retain(state, null, { ...history([]), store: { site: "example.com", address: "example.com", since: clock }, done: {} }).history;
  const issue = () => certifier()("issue", "--kind", "history", "--bundle", state, "--site", "example.com", "--run", kept.store.latest);
  put("000000006-20270101T000001Z-aaaaaa.json.gz.partial-7");
  const sound = issue();
  assert.equal(sound.status, 0, sound.stderr);
  const strange = "000000006-20270101T000001123456Z-bbbbbb.json.gz";
  put(strange);
  assert.throws(() => store.latestRun(state), /is not named like a stored run/);
  for (const answer of [issue(), certifier()("check", "--bundle", state)]) {
    assert.equal(answer.status, 2, answer.stdout + answer.stderr);
    assert.ok(answer.stderr.includes(`${strange} is not named like a stored run`), answer.stderr);
  }
}));

test("no limit removes nothing but still saves the history", () => withState((state) => {
  fill(state);
  assert.deepEqual(store.retain(state, null, history([entry(runs[0], 1)])).gone, []);
  assert.equal(store.listRuns(state).length, 5);
  assert.ok(existsSync(join(state, "history.json")));
}));

test("old runs of one second are kept together when the limit falls between them", () => {
  const list = ["a1", "b1", "b2", "c1"].map((id) => ({ run: `2026123${id[0].charCodeAt(0) - 97}T000000Z-00000${id[1]}`, sequence: null }));
  assert.deepEqual(doomedRuns(list, 2, new Set()).map((e) => e.run), [list[0].run]);
});
