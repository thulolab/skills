import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const script = join(dirname(fileURLToPath(import.meta.url)), "../../skills/engineering/thulolab-verify/scripts/turn.sh");

const queue = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "turn-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "waiting"));
  return { dir, log: join(dir, "log"), env: { ...process.env, TURN_DIR: dir, TURN_POLL_SECONDS: "0.05" } };
};

const now = (q, ...args) => {
  const result = spawnSync("sh", [script, ...args], { encoding: "utf8", env: q.env, timeout: 120000 });
  return { code: result.status, out: result.stdout, err: result.stderr };
};

const hold = (q, name, gate) => ["sh", "-c", `echo start ${name} >> "${q.log}"; while [ -d "${q.dir}" ] && [ ! -f "${gate}" ]; do sleep 0.1; done`];

const later = (q, ...args) => {
  const child = spawn("sh", [script, ...args], { env: q.env, stdio: "ignore" });
  return { child, done: new Promise((resolve) => child.on("exit", (code) => resolve(code))) };
};

const until = async (check) => {
  const end = Date.now() + 120000;
  while (Date.now() < end) {
    if (check()) return;
    await sleep(50);
  }
  assert.fail("the condition never came true");
};

const lines = (q) => (existsSync(q.log) ? readFileSync(q.log, "utf8").trim().split("\n") : []);
const work = (q, name, seconds) => ["sh", "-c", `echo start ${name} >> "${q.log}"; sleep ${seconds}; echo end ${name} >> "${q.log}"`];

test("passes the exit code through and frees the turn", (t) => {
  const q = queue(t);
  assert.equal(now(q, "build", "a", "--", "sh", "-c", "exit 7").code, 7);
  assert.match(now(q, "list").out, /^build: free$/m);
});

test("builds never overlap", async (t) => {
  const q = queue(t);
  const runs = ["a", "b", "c", "d"].map((name) => later(q, "build", name, "--", ...work(q, name, 0.2)));
  assert.deepEqual(await Promise.all(runs.map((run) => run.done)), [0, 0, 0, 0]);
  const seen = lines(q);
  assert.equal(seen.length, 8);
  for (let i = 0; i < seen.length; i += 2) assert.equal(seen[i].replace("start", "end"), seen[i + 1]);
});

test("a package run does not wait for a build", async (t) => {
  const q = queue(t);
  const gate = join(q.dir, "open");
  const build = later(q, "build", "a", "--", ...hold(q, "a", gate));
  await until(() => lines(q).includes("start a"));
  assert.equal(now(q, "package", "b", "--", "true").code, 0);
  writeFileSync(gate, "");
  assert.equal(await build.done, 0);
});

test("ORDER decides who goes next", async (t) => {
  const q = queue(t);
  writeFileSync(join(q.dir, "ORDER"), "urgent\n");
  const gate = join(q.dir, "open");
  const first = later(q, "build", "hold", "--", ...hold(q, "hold", gate));
  await until(() => lines(q).includes("start hold"));
  assert.match(now(q, "list").out, /^build: hold, pid \d+/m);
  const slow = later(q, "build", "routine", "--", ...work(q, "routine", 0));
  await until(() => now(q, "waiting").out.includes("build: routine"));
  const urgent = later(q, "build", "urgent", "--", ...work(q, "urgent", 0));
  await until(() => now(q, "waiting").out === "build: urgent\nbuild: routine\n");
  assert.deepEqual(lines(q), ["start hold"]);
  writeFileSync(gate, "");
  await Promise.all([first.done, slow.done, urgent.done]);
  assert.deepEqual(lines(q).filter((line) => line.startsWith("start")), ["start hold", "start urgent", "start routine"]);
});

test("a killed holder loses its turn", async (t) => {
  const q = queue(t);
  const holder = later(q, "build", "a", "--", ...work(q, "a", 0.5));
  await until(() => lines(q).includes("start a"));
  holder.child.kill("SIGKILL");
  await holder.done;
  assert.equal(now(q, "build", "b", "--", "true").code, 0);
});

test("a process id used again by another program does not keep the turn", (t) => {
  const q = queue(t);
  mkdirSync(join(q.dir, "build.turn"));
  writeFileSync(join(q.dir, "build.turn/pid"), `${process.pid}\nThu Jan 1 00:00:00 1970\n`);
  assert.equal(now(q, "build", "b", "--", "true").code, 0);
});

test("HOLD refuses a label and its children, PAUSED refuses everyone", (t) => {
  const q = queue(t);
  writeFileSync(join(q.dir, "HOLD"), "site the owner said later\n");
  const held = now(q, "build", "site-home", "--", "true");
  assert.equal(held.code, 75);
  assert.match(held.err, /the owner said later/);
  assert.equal(now(q, "build", "sites", "--", "true").code, 0);
  writeFileSync(join(q.dir, "PAUSED"), "restarting\n");
  assert.equal(now(q, "build", "sites", "--", "true").code, 75);
});

test("a bad call says how to call it", (t) => {
  const q = queue(t);
  for (const args of [[], ["build"], ["build", "a", "true"], ["phone", "a", "--", "true"]]) assert.equal(now(q, ...args).code, 64);
});
