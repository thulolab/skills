import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { hostname, tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { lock } from "../../skills/growth/thulolab-seo/scripts/scorecard/lock.mjs";

const source = pathToFileURL(join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/scorecard/lock.mjs")).href;
const folder = (t) => {
  const path = mkdtempSync(join(tmpdir(), "seo-lock-"));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
};
const other = async (t, state, body = "setInterval(() => {}, 1000);") => {
  const child = spawn(process.execPath, ["--no-warnings", "--input-type=module", "-e", `import { lock } from ${JSON.stringify(source)}; const held = lock(${JSON.stringify(state)}); console.log(held.ok); ${body}`], { stdio: ["ignore", "pipe", "inherit"] });
  t.after(() => child.kill("SIGKILL"));
  const [answer] = await once(child.stdout, "data");
  return { child, ok: String(answer).trim() === "true" };
};
const gone = async (child, signal) => { const closed = once(child, "close"); child.kill(signal); await closed; };
const note = (state, value) => writeFileSync(join(state, "lock"), JSON.stringify(value));

test("one process at a time, and the refusal names who holds it", async (t) => {
  const state = folder(t), first = await other(t, state);
  assert.equal(first.ok, true);
  const second = lock(state);
  assert.equal(second.ok, false);
  assert.equal(second.holder.pid, first.child.pid);
  await gone(first.child, "SIGTERM");
  const third = lock(state);
  assert.equal(third.ok, true);
  assert.equal(lock(state).ok, false);
  third.release();
  assert.equal(existsSync(join(state, "lock")), false);
  const fourth = lock(state);
  assert.equal(fourth.ok, true);
  fourth.release();
});

test("a paused holder keeps the lock however long it sleeps, and a killed one loses it at once", async (t) => {
  const state = folder(t), holder = await other(t, state);
  holder.child.kill("SIGSTOP");
  for (let round = 0; round < 3; round += 1) assert.equal(lock(state).ok, false);
  const closed = once(holder.child, "close");
  holder.child.kill("SIGKILL");
  await closed;
  const next = lock(state);
  assert.equal(next.ok, true);
  next.release();
});

test("a reused process id in an old note does not block the site", (t) => {
  const state = folder(t);
  const first = lock(state), left = JSON.parse(readFileSync(join(state, "lock"), "utf8"));
  first.release();
  note(state, { ...left, pid: process.ppid });
  const next = lock(state);
  assert.equal(next.ok, true);
  next.release();
});

test("a run of the older skill still counts as a holder while its process lives", (t) => {
  const state = folder(t);
  note(state, { pid: process.ppid, host: hostname(), since: "2026-12-31" });
  const refused = lock(state);
  assert.equal(refused.ok, false);
  assert.equal(refused.holder.pid, process.ppid);
  note(state, { pid: spawnSync(process.execPath, ["-e", ""]).pid, host: hostname(), since: "2026-12-31" });
  const next = lock(state);
  assert.equal(next.ok, true);
  next.release();
});

test("a lock nobody keeps a reference to is not lost to garbage collection", (t) => {
  const state = folder(t);
  const body = `import { lock } from ${JSON.stringify(source)}; (() => { lock(${JSON.stringify(state)}); })(); for (let turn = 0; turn < 5; turn += 1) { globalThis.gc(); await new Promise((done) => setTimeout(done, 20)); } process.exitCode = lock(${JSON.stringify(state)}).ok ? 4 : 0;`;
  assert.equal(spawnSync(process.execPath, ["--expose-gc", "--no-warnings", "--input-type=module", "-e", body]).status, 0);
});

test("eight processes that start together never work at the same time", async (t) => {
  const state = folder(t);
  const work = `import { lock } from ${JSON.stringify(source)}; import { closeSync, openSync, unlinkSync } from "node:fs"; const inside = ${JSON.stringify(join(state, "inside"))}; let turns = 0; const end = Date.now() + 20000; while (turns < 5 && Date.now() < end) { const held = lock(${JSON.stringify(state)}); if (!held.ok) { await new Promise((done) => setTimeout(done, 1 + Math.random() * 5)); continue; } closeSync(openSync(inside, "wx")); await new Promise((done) => setTimeout(done, 2)); unlinkSync(inside); held.release(); turns += 1; } process.exitCode = turns === 5 ? 0 : 3;`;
  const codes = await Promise.all(Array.from({ length: 8 }, async () => (await once(spawn(process.execPath, ["--no-warnings", "--input-type=module", "-e", work], { stdio: "inherit" }), "close"))[0]));
  assert.deepEqual(codes, Array(8).fill(0));
});
