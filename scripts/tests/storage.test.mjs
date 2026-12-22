import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const scripts = join(dirname(fileURLToPath(import.meta.url)), "../../skills/engineering/thulolab-verify/scripts");

const stub = (path, body) => {
  writeFileSync(path, "#!/bin/sh\n" + body + "\n");
  chmodSync(path, 0o755);
};

const machine = (t, { running = "", open = "", exit = 0 } = {}) => {
  const home = mkdtempSync(join(tmpdir(), "storage-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const bin = join(home, "bin");
  const temp = join(home, "T");
  const scratch = join(home, "scratch");
  for (const dir of [bin, temp, join(scratch, "s/42")]) mkdirSync(dir, { recursive: true });
  stub(join(bin, "xcrun"), `sleep 1; echo "$@" > "${home}/args"; echo raw > "${temp}/instrumentsNew.ktrace"; exit ${exit}`);
  stub(join(bin, "pgrep"), `[ "$2" = "${running}" ]`);
  stub(join(bin, "lsof"), `case "$1" in *"${open || "nothing-open"}"*) exit 0 ;; esac; exit 1`);
  const env = { ...process.env, HOME: home, PATH: bin + ":" + process.env.PATH, TRACE_TEMP_DIR: temp, TRACE_MIN_FREE_GB: "0", STORAGE_SCRATCH_DIR: scratch, STORAGE_MIN_MB: "0" };
  const run = (name, args = [], changes = {}) => {
    const result = spawnSync("sh", [join(scripts, name), ...args], { encoding: "utf8", cwd: home, env: { ...env, ...changes } });
    return { code: result.status, out: result.stdout + result.stderr };
  };
  const plant = (name, minutesOld) => {
    const path = join(temp, name);
    writeFileSync(path, "raw");
    const when = new Date(Date.now() - minutesOld * 60_000);
    utimesSync(path, when, when);
    return path;
  };
  return { home, temp, scratch, run, plant, made: join(temp, "instrumentsNew.ktrace") };
};

test("record-trace deletes its own raw file, keeps older ones and passes the exit code on", (t) => {
  const box = machine(t, { exit: 7 });
  const older = box.plant("instrumentsOld.ktrace", 5);
  const result = box.run("record-trace.sh", ["--template", "Time Profiler"]);
  assert.equal(result.code, 7, result.out);
  assert.equal(existsSync(box.made), false);
  assert.ok(existsSync(older));
});

test("record-trace keeps raw files while another xctrace or the Instruments app runs", (t) => {
  for (const recorder of ["xctrace", "Instruments"]) {
    const busy = machine(t, { running: recorder });
    assert.match(busy.run("record-trace.sh", ["--all-processes"]).out, new RegExp(recorder + " is still running"));
    assert.ok(existsSync(busy.made));
  }
});

test("record-trace refuses a disk that is nearly full before it records", (t) => {
  const box = machine(t);
  const result = box.run("record-trace.sh", ["--all-processes"], { TRACE_MIN_FREE_GB: "99999999" });
  assert.equal(result.code, 3, result.out);
  assert.equal(existsSync(join(box.home, "args")), false);
});

test("storage-report lists by kind and deletes nothing", (t) => {
  const box = machine(t);
  const raw = box.plant("instrumentsOld.ktrace", 120);
  mkdirSync(join(box.temp, "site-cache"));
  const result = box.run("storage-report.sh");
  assert.equal(result.code, 0, result.out);
  assert.match(result.out, /raw-trace\t.*\t1 files/);
  assert.match(result.out, /site-cache\t/);
  assert.match(result.out, /scratch\t.*\/s\/42/);
  assert.ok(existsSync(raw));
});

test("storage-report --clean-traces takes only raw traces that are idle and closed", (t) => {
  const box = machine(t, { open: "instrumentsOpen" });
  const idle = box.plant("instrumentsIdle.ktrace", 120);
  const kept = [box.plant("instrumentsOpen.ktrace", 120), box.plant("instrumentsFresh.ktrace", 5), box.plant("notes.ktrace", 120)];
  const result = box.run("storage-report.sh", ["--clean-traces"]);
  assert.equal(result.code, 0, result.out);
  assert.equal(existsSync(idle), false);
  for (const path of kept) assert.ok(existsSync(path), path);
});
