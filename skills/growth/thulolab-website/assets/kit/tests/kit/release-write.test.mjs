import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { folder, WEB } from "./with-config.mjs";
import { JOURNAL, recover, refuseUnfinished, writeTogether } from "../../scripts/lib/release-write.ts";

const names = ["a", "b", "c"].map((name) => "content/" + name + ".md");
const made = () => {
  const root = folder(Object.fromEntries(names.map((name) => [name, "before " + name])));
  const changes = names.map((file) => ({ file, before: "before " + file, after: "after " + file }));
  return { root, changes, now: () => names.map((name) => readFileSync(join(root, name), "utf8").split(" ")[0]), at: (name) => join(root, name) };
};
const url = JSON.stringify(pathToFileURL(join(WEB, "scripts/lib/release-write.ts")).href);

function killedAt(step, { root, changes }) {
  const body = 'import fs from "node:fs"; import { syncBuiltinESMExports } from "node:module"; let step = 0; const real = { ...fs };'
    + 'const count = (name) => { fs[name] = (...args) => { if (step++ === ' + step + ') process.kill(process.pid, "SIGKILL"); return real[name](...args); }; }; ["writeFileSync", "linkSync", "renameSync", "rmSync"].forEach(count); syncBuiltinESMExports();'
    + "const { writeTogether } = await import(" + url + "); writeTogether(" + JSON.stringify(root) + ", " + JSON.stringify(changes) + ", () => null);";
  return spawnSync(process.execPath, ["--input-type=module", "-e", body], { encoding: "utf8" });
}

test("a run killed at any step leaves all old dates or all new ones once it is recovered", () => {
  const endings = new Set();
  for (let step = 0; ; step++) {
    const site = made(), run = killedAt(step, site);
    if (run.status === 0) { endings.add("finished"); break; }
    assert.equal(run.signal, "SIGKILL", run.stderr);
    const mixed = new Set(site.now()).size > 1;
    if (mixed) assert.throws(() => refuseUnfinished(site.root), /--recover/);
    recover(site.root);
    assert.equal(new Set(site.now()).size, 1, "step " + step + ": " + site.now());
    assert.ok(!existsSync(site.at(JOURNAL)));
    endings.add(mixed ? "mixed" : "whole");
  }
  assert.deepEqual([...endings].sort(), ["finished", "mixed", "whole"]);
});

test("a run that planned from older text and stopped is put back without touching an article", () => {
  for (let step = 0; step < 6; step++) {
    const site = made();
    names.forEach((name) => writeFileSync(site.at(name), "later " + name));
    killedAt(step, site);
    recover(site.root);
    refuseUnfinished(site.root);
    assert.deepEqual(site.now(), ["later", "later", "later"]);
  }
});

test("a fault found after writing puts every file back", () => {
  const site = made();
  assert.throws(() => writeTogether(site.root, site.changes, () => "wrong dates."), /wrong dates\. Every date is back/);
  assert.deepEqual(site.now(), ["before", "before", "before"]);
  refuseUnfinished(site.root);
});

test("an article edited meanwhile is never overwritten", () => {
  const site = made();
  writeFileSync(site.at("content/c.md"), "mine");
  assert.throws(() => writeTogether(site.root, site.changes, () => null), /content\/c\.md changed/);
  assert.deepEqual(site.now(), ["before", "before", "mine"]);
});

test("a second writer, and a recovery while the first may still run, are refused", () => {
  const site = made();
  writeTogether(site.root, site.changes, () => {
    assert.throws(() => writeTogether(site.root, site.changes, () => null), /stopped while it wrote dates/);
    assert.throws(() => recover(site.root), /may still be writing/);
    return null;
  });
  assert.deepEqual(site.now(), ["after", "after", "after"]);
});

test("a recovery leaves an article edited since alone, and can be finished later", () => {
  const site = made();
  for (let step = 6; !(existsSync(site.at(JOURNAL)) && site.now()[0] === "after"); step++) {
    names.forEach((name) => writeFileSync(site.at(name), "before " + name));
    if (existsSync(site.at(JOURNAL))) recover(site.root);
    killedAt(step, site);
  }
  writeFileSync(site.at("content/a.md"), "mine");
  assert.throws(() => recover(site.root), /content\/a\.md changed since/);
  assert.equal(readFileSync(site.at("content/a.md"), "utf8"), "mine");
  writeFileSync(site.at("content/a.md"), site.changes[0].before);
  assert.equal(recover(site.root).length, 3);
  assert.deepEqual(site.now(), ["before", "before", "before"]);
});
