#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { constants, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildKey } from "./lib/build-cache-key.mjs";
import { pruneBuilds, touchBuild } from "./lib/build-cache-prune.mjs";
import { restoreState, saveState, stateSidecar } from "./lib/build-cache-state.mjs";
import { undeclaredInputs } from "./lib/build-undeclared.mjs";
import { queuedFaults } from "./lib/queued.ts";
import { cacheDir, CONFIG, siteEnv } from "../site/lib/site-config.ts";

const web = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(web, "..");

function removePath(path) {
  try {
    const st = lstatSync(path);
    if (st.isSymbolicLink() || st.isFile()) unlinkSync(path);
    else rmSync(path, { recursive: true, force: true });
  } catch {}
}

const cacheBase = resolve(cacheDir(), "build", "v1");
const entry = () => join(cacheBase, buildKey(web, repo));
let cached = entry();
const dist = join(web, "dist");
const home = join(relative("dist", CONFIG.paths.built), "index.html");
const useCache = !process.env.CI && !process.env.WORKERS_CI && siteEnv("BUILD_NO_CACHE") !== "1";

const rewritten = [siteEnv("STATE_FILE") ?? join(web, "tools/data/sitemap-lastmod.json"), ...CONFIG.build.rewritten.map((path) => join(web, path))];

const sources = () => buildKey(web, repo, rewritten);
const copyTree = (from, to) => cpSync(from, to, { recursive: true, mode: constants.COPYFILE_FICLONE });

const complete = () => existsSync(join(cached, home)) && existsSync(stateSidecar(cached));

function reuse() {
  if (!complete()) return false;
  restoreState(cached, rewritten);
  removePath(dist);
  symlinkSync(cached, dist, "dir");
  touchBuild(cached);
  return true;
}

const queued = queuedFaults(web);
for (const fault of queued) console.error("FAIL: " + fault);
if (queued.length) process.exit(1);

if (useCache) {
  try {
    if (reuse()) process.exit(0);
  } catch {}
}

function build(env) {
  for (const args of [["node_modules/astro/bin/astro.mjs", "build", "--silent"], ["tools/postbuild.mjs"]]) {
    const step = spawnSync(process.execPath, [join(web, args[0]), ...args.slice(1)], { cwd: web, stdio: "inherit", env });
    if (step.status !== 0) return step.status ?? 1;
  }
  return 0;
}

function recordedBuild() {
  const temp = mkdtempSync(join(tmpdir(), CONFIG.name + "-reads-"));
  try {
    const reads = join(temp, "reads.jsonl");
    const preload = "--require " + JSON.stringify(join(web, "scripts/lib/build-reads.mjs"));
    const status = build({ ...process.env, BUILD_READS_FILE: reads, NODE_OPTIONS: [process.env.NODE_OPTIONS, preload].filter(Boolean).join(" ") });
    if (status !== 0) return status;
    const problems = undeclaredInputs(web, repo, reads);
    for (const problem of problems) console.error(problem);
    return problems.length ? 1 : 0;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

const before = useCache ? sources() : "";
if (useCache) cached = entry();
removePath(dist);
const status = useCache ? recordedBuild() : build(process.env);
if (status !== 0) process.exit(status);

if (useCache) {
  const staging = cached + ".partial-" + process.pid;
  try {
    if (sources() !== before) {
      console.error("The inputs changed while the site was building, so this build is not cached.");
      process.exit(0);
    }
    if (reuse()) process.exit(0);
    mkdirSync(cacheBase, { recursive: true });
    try {
      renameSync(dist, staging);
    } catch {
      copyTree(dist, staging);
      rmSync(dist, { recursive: true, force: true });
    }
    if (!complete()) removePath(cached);
    saveState(cached, rewritten);
    renameSync(staging, cached);
    symlinkSync(cached, dist, "dir");
    touchBuild(cached);
    pruneBuilds(cacheBase);
  } catch {
    if (!existsSync(dist)) copyTree(existsSync(staging) ? staging : cached, dist);
    removePath(staging);
  }
}
