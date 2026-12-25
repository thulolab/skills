import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const script = join(dirname(fileURLToPath(import.meta.url)), "../../skills/engineering/thulolab-verify/scripts/turn.sh");

const limit = 60000;
const timed = (name, body) => test(name, { timeout: 2 * limit }, body);

const stopGroup = (pid) => {
  try {
    if (pid > 1) process.kill(-pid, "SIGKILL");
  } catch (error) {
    if (!["ESRCH", "EPERM"].includes(error.code)) throw error;
  }
};
const launched = new Set();
const stopAll = () => {
  launched.forEach(stopGroup);
  launched.clear();
};
process.on("exit", stopAll);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(1));

const fakePgrep = `#!/bin/sh
[ "$1" = -x ] && awk -v names="$2" '$2 ~ "^(" names ")$" { print $1 }' "$TURN_RUNNING" 2> /dev/null
`;

const compilers = ["xcodebuild", "swift-build", "swift-test"];

const queue = (t) => {
  const root = mkdtempSync(join(tmpdir(), "turn-"));
  t.after(() => {
    stopAll();
    rmSync(root, { recursive: true, force: true });
  });
  const dir = join(root, "turns");
  const running = join(root, "running");
  mkdirSync(join(dir, "waiting"), { recursive: true });
  mkdirSync(join(root, "bin"));
  writeFileSync(join(root, "bin/pgrep"), fakePgrep, { mode: 0o755 });
  for (const name of compilers) symlinkSync("/bin/bash", join(root, "bin", name));
  const env = { ...process.env, PATH: `${root}/bin:${process.env.PATH}`, TURN_DIR: dir, TURN_POLL_SECONDS: "0.05", TURN_RUNNING: running };
  return { dir, running, log: join(root, "log"), gate: join(root, "open"), env };
};

const now = (q, ...args) => {
  const result = spawnSync("sh", [script, ...args], { encoding: "utf8", env: q.env, timeout: limit, killSignal: "SIGKILL", detached: true });
  stopGroup(result.pid);
  return { code: result.status, out: result.stdout, err: result.stderr };
};

const launch = (q, ...args) => {
  const child = spawn("sh", args, { env: q.env, stdio: ["ignore", "ignore", "pipe"], detached: true });
  launched.add(child.pid);
  const run = { child, err: "", done: new Promise((resolve) => child.on("exit", (code) => resolve(code))) };
  child.stderr.on("data", (part) => (run.err += part));
  return run;
};
const later = (q, ...args) => launch(q, script, ...args);
const bareBuild = (q, name, steps) => launch(q, "-c", 'exec "$@"', "sh", name, "-c", `${steps}; exit $?`, script);
const soon = (done) => Promise.race([done, sleep(20000, "still waiting", { ref: false })]);

const until = async (check) => {
  const end = Date.now() + limit;
  while (Date.now() < end) {
    if (check()) return;
    await sleep(50);
  }
  assert.fail("the condition never came true");
};

const lines = (q) => (existsSync(q.log) ? readFileSync(q.log, "utf8").trim().split("\n") : []);
const work = (q, name, seconds) => ["sh", "-c", `echo start ${name} >> "${q.log}"; sleep ${seconds}; echo end ${name} >> "${q.log}"`];

const holdTurn = async (q, kind = "build") => {
  const run = later(q, kind, "hold", "--", "sh", "-c", `echo start hold >> "${q.log}"; while [ ! -f "${q.gate}" ]; do sleep 0.1; done`);
  await until(() => lines(q).includes("start hold"));
  return run;
};
const release = (q) => writeFileSync(q.gate, "");
const waitInLine = async (q, name) => {
  const run = later(q, "build", name, "--", ...work(q, name, 0));
  await until(() => now(q, "waiting").out.includes(`build: ${name}\n`));
  return run;
};

timed("passes the exit code through and frees the turn", (t) => {
  const q = queue(t);
  assert.equal(now(q, "build", "a", "--", "sh", "-c", "exit 7").code, 7);
  assert.equal(now(q, "build", "a", "--", "no-such-command").code, 127);
  assert.match(now(q, "list").out, /^build: free$/m);
});

const neverOverlap = async (q, names) => {
  const runs = names.map((name) => later(q, "build", name, "--", ...work(q, name, 0.02)));
  assert.deepEqual(await Promise.all(runs.map((run) => run.done)), names.map(() => 0));
  const seen = lines(q);
  assert.equal(seen.length, names.length * 2);
  for (let i = 0; i < seen.length; i += 2) assert.equal(seen[i].replace("start", "end"), seen[i + 1]);
};
const crowd = Array.from({ length: 12 }, (_, i) => `s${i}`);

timed("twelve builds asked for at once never overlap", async (t) => {
  await neverOverlap(queue(t), crowd);
});

timed("twelve builds never overlap while they take over from a dead holder", async (t) => {
  const q = queue(t);
  symlinkSync("999999|long ago|00:00|dead", join(q.dir, "build.turn"));
  await neverOverlap(q, crowd);
});

timed("a takeover that died halfway does not block the queue", (t) => {
  const q = queue(t);
  symlinkSync("999999|long ago|00:00|dead", join(q.dir, "build.turn"));
  mkdirSync(join(q.dir, "build.turn.clearing"));
  utimesSync(join(q.dir, "build.turn.clearing"), 0, 0);
  assert.equal(now(q, "build", "b", "--", "true").code, 0);
});

timed("simulator work does not wait for a build", async (t) => {
  const q = queue(t);
  const build = await holdTurn(q);
  assert.equal(now(q, "sim", "b", "--", "true").code, 0);
  release(q);
  assert.equal(await build.done, 0);
});

timed("a build waits for one that took no turn, and says which", async (t) => {
  const q = queue(t);
  writeFileSync(q.running, "4242 xcodebuild\n4243 xcodebuildmcp\n");
  const build = later(q, "build", "b", "--", ...work(q, "b", 0));
  await until(() => build.err || lines(q).length);
  assert.match(build.err, /already running, pid 4242$/m);
  assert.deepEqual(lines(q), []);
  assert.equal(now(q, "sim", "c", "--", "true").code, 0);
  rmSync(q.running);
  assert.equal(await build.done, 0);
  assert.deepEqual(lines(q), ["start b", "end b"]);
});

for (const name of compilers)
  timed(`a step of a running ${name} runs at once while another build holds the turn`, async (t) => {
    const q = queue(t);
    await holdTurn(q);
    assert.equal(await soon(bareBuild(q, name, 'sh "$0" build step -- sh -c "exit 7"').done), 7);
  });

timed("a build queued behind a running build does not block that build's own step", async (t) => {
  const q = queue(t);
  const running = bareBuild(q, "xcodebuild", `while [ ! -f "${q.gate}" ]; do sleep 0.05; done; sh "$0" build step -- sh -c 'echo step >> "${q.log}"'`);
  writeFileSync(q.running, `${running.child.pid} xcodebuild\n`);
  const queued = await waitInLine(q, "b");
  await until(() => queued.err.includes(`already running, pid ${running.child.pid}\n`));
  release(q);
  assert.equal(await soon(running.done), 0);
  assert.deepEqual(lines(q), ["step"]);
  rmSync(q.running);
  assert.equal(await queued.done, 0);
});

timed("a simulator step of a running build still waits for the simulator", async (t) => {
  const q = queue(t);
  await holdTurn(q, "sim");
  const running = bareBuild(q, "xcodebuild", 'sh "$0" sim step -- true');
  await until(() => now(q, "waiting").out === "sim: step\n");
  release(q);
  assert.equal(await running.done, 0);
});

timed("a build turn inside a sim turn is refused unless a build turn holds both", (t) => {
  const q = queue(t);
  const inner = ["sh", script, "build", "inner", "--", "sh", "-c", "exit 7"];
  const refused = now(q, "sim", "a", "--", "sh", "-c", '"$@"; exit $?', "sh", ...inner);
  assert.equal(refused.code, 64);
  assert.match(refused.err, /take the build turn first/i);
  assert.equal(now(q, "build", "a", "--", "sh", script, "sim", "a", "--", ...inner).code, 7);
});

timed("a turn inside one of the same kind runs at once", (t) => {
  const q = queue(t);
  const inner = ["sh", script, "build", "inner", "--", "sh", "-c", "exit 7"];
  assert.equal(now(q, "build", "a", "--", ...inner).code, 7);
  assert.equal(now(q, "build", "a", "--", "sh", "-c", '"$@"; exit $?', "sh", ...inner).code, 7);
});

timed("ORDER decides who goes next", async (t) => {
  const q = queue(t);
  writeFileSync(join(q.dir, "ORDER"), "urgent\n");
  const first = await holdTurn(q);
  assert.match(now(q, "list").out, /^build: hold, pid \d+/m);
  const slow = await waitInLine(q, "routine");
  const urgent = await waitInLine(q, "urgent");
  assert.equal(now(q, "waiting").out, "build: urgent\nbuild: routine\n");
  assert.deepEqual(lines(q), ["start hold"]);
  release(q);
  await Promise.all([first.done, slow.done, urgent.done]);
  assert.deepEqual(lines(q).filter((line) => line.startsWith("start")), ["start hold", "start urgent", "start routine"]);
});

timed("the command itself holds the turn, so killing the holder leaves no build behind", async (t) => {
  const q = queue(t);
  const holder = later(q, "build", "a", "--", "sh", "-c", `echo $$ >> "${q.log}"; while :; do sleep 0.1; done`);
  await until(() => lines(q).length);
  const [build] = lines(q);
  assert.match(now(q, "list").out, new RegExp(`^build: a, pid ${build},`, "m"));
  holder.child.kill("SIGKILL");
  await holder.done;
  assert.throws(() => process.kill(Number(build), 0), { code: "ESRCH" });
  assert.equal(now(q, "build", "b", "--", "true").code, 0);
});

timed("a finished holder that nobody has collected yet does not keep the turn", async (t) => {
  const q = queue(t);
  launch(q, "-c", 'sh "$0" build a -- sh -c "echo start a >> \\"$1\\"" & exec sleep 100', script, q.log);
  await until(() => lines(q).includes("start a"));
  assert.equal(now(q, "build", "b", "--", "true").code, 0);
});

timed("a waiter stops when its queue folder disappears", async (t) => {
  const q = queue(t);
  await holdTurn(q);
  const waiter = await waitInLine(q, "b");
  rmSync(q.dir, { recursive: true });
  release(q);
  assert.equal(await soon(waiter.done), 74);
  assert.deepEqual(lines(q), ["start hold"]);
});

timed("a process id used again by another program does not keep the turn", (t) => {
  const q = queue(t);
  symlinkSync(`${process.pid}|Thu Jan 1 00:00:00 1970|00:00|old`, join(q.dir, "build.turn"));
  assert.equal(now(q, "build", "b", "--", "true").code, 0);
});

timed("HOLD refuses a label and its children, PAUSED refuses everyone", (t) => {
  const q = queue(t);
  writeFileSync(join(q.dir, "HOLD"), "site the owner said later\n");
  const held = now(q, "build", "site-home", "--", "true");
  assert.equal(held.code, 75);
  assert.match(held.err, /the owner said later/);
  assert.equal(now(q, "build", "sites", "--", "true").code, 0);
  writeFileSync(join(q.dir, "HOLD"), "site no line end");
  assert.equal(now(q, "build", "site", "--", "true").code, 75);
  writeFileSync(join(q.dir, "PAUSED"), "restarting\n");
  assert.equal(now(q, "build", "sites", "--", "true").code, 75);
});

for (const [file, text] of [["PAUSED", "restarting\n"], ["HOLD", "b the owner said later\n"]])
  timed(`${file} reaches a build that is already waiting`, async (t) => {
    const q = queue(t);
    await holdTurn(q);
    const waiter = await waitInLine(q, "b");
    writeFileSync(join(q.dir, file), text);
    release(q);
    assert.equal(await waiter.done, 75);
    assert.deepEqual(lines(q), ["start hold"]);
  });

timed("HOLD written while a build takes its turn still stops it", (t) => {
  const q = queue(t);
  writeFileSync(join(q.dir, "../bin/pgrep"), '#!/bin/sh\necho "b the owner said later" > "$TURN_DIR/HOLD"\n', { mode: 0o755 });
  const late = now(q, "build", "b", "--", "true");
  assert.equal(late.code, 75);
  assert.match(late.err, /the owner said later/);
  assert.match(now(q, "list").out, /build: free/);
});

timed("a bad call says how to call it", (t) => {
  const q = queue(t);
  for (const args of [[], ["build"], ["build", "a", "true"], ["package", "a", "--", "true"]]) assert.equal(now(q, ...args).code, 64);
});
