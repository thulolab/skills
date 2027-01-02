#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { filesIn, readCached, siteState, statFiles, writeCached } from "./lib/check-cache.ts";
import { cacheDir, CONFIG } from "../site/lib/site-config.ts";

const web = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(web, "..");
const testsIn = (dir) => (existsSync(resolve(web, dir)) ? readdirSync(resolve(web, dir)).filter((n) => n.endsWith(".test.mjs")).sort().map((n) => dir + "/" + n) : []);
if (!testsIn("tests/kit").length) {
  console.error("FAIL: tests/kit holds no test, so nothing would run. Run install.mjs again.");
  process.exit(1);
}
const hash = createHash("sha256").update("website-tests-v2\0").update(process.version).update("\0" + (process.env.CI ?? "") + "\0" + new Date().toISOString().slice(0, 10));
siteState(hash, web);
for (const dir of [".githooks", ...CONFIG.tests.repoDirs]) statFiles(hash, repo, filesIn(resolve(repo, dir)));
statFiles(hash, repo, [resolve(repo, "CONTEXT.md")]);

hash.update("\0hooks\0").update(spawnSync("git", ["config", "--get", "core.hooksPath"], { cwd: repo, encoding: "utf8" }).stdout ?? "");
const key = hash.digest("hex");

const hit = readCached("website-tests", key);
if (hit) {
  process.stdout.write(hit.stdout);
  process.exit(hit.code);
}
const env = { ...process.env, NODE_COMPILE_CACHE: process.env.NODE_COMPILE_CACHE ?? join(cacheDir(), "node-compile") };
const passes = [
  { files: testsIn("tests/kit"), env: { ...env, SITE_CONFIG_FILE: resolve(web, "tests/kit/site.config.json") } },
  { files: testsIn("tests"), env },
].filter((p) => p.files.length);
let out = "", status = 0;
for (const pass of passes) {
  const run = spawnSync(process.execPath, ["--test", ...pass.files], { cwd: web, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: pass.env });
  out += (run.stdout ?? "") + (run.stderr ?? "");
  if (run.status !== 0) status = run.status ?? 1;
}
process.stdout.write(out);
if (status === 0) writeCached("website-tests", key, { stdout: out, code: 0 });
process.exit(status);
