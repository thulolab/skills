#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { constants, cpSync, existsSync, lstatSync, mkdirSync, renameSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildKey } from "./lib/build-cache-key.mjs";
import { pruneBuilds, touchBuild } from "./lib/build-cache-prune.mjs";
import { restoreState, saveState, stateSidecar } from "./lib/build-cache-state.mjs";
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
const cached = join(cacheBase, buildKey(web, repo));
const dist = join(web, "dist");
const home = join(relative("dist", CONFIG.paths.built), "index.html");
const useCache = !process.env.CI && !process.env.WORKERS_CI && siteEnv("BUILD_NO_CACHE") !== "1";

const rewritten = [siteEnv("STATE_FILE") ?? join(web, "tools/data/sitemap-lastmod.json"), ...CONFIG.build.rewritten.map((path) => join(web, path))];

function reuse() {
  if (!existsSync(join(cached, home)) || !existsSync(stateSidecar(cached))) return false;
  restoreState(cached, rewritten);
  removePath(dist);
  symlinkSync(cached, dist, "dir");
  touchBuild(cached);
  return true;
}

if (useCache) {
  try {
    if (reuse()) process.exit(0);
  } catch {}
}

removePath(dist);
const astro = spawnSync(process.execPath, [join(web, "node_modules/astro/bin/astro.mjs"), "build", "--silent"], { cwd: web, stdio: "inherit" });
if (astro.status !== 0) process.exit(astro.status ?? 1);
const post = spawnSync(process.execPath, [join(web, "tools/postbuild.mjs")], { cwd: web, stdio: "inherit" });
if (post.status !== 0) process.exit(post.status ?? 1);

if (useCache) {
  try {
    if (reuse()) process.exit(0);
    mkdirSync(cacheBase, { recursive: true });
    removePath(cached);
    saveState(cached, rewritten);
    try {
      renameSync(dist, cached);
    } catch {
      cpSync(dist, cached, { recursive: true, mode: constants.COPYFILE_FICLONE });
      rmSync(dist, { recursive: true, force: true });
    }
    symlinkSync(cached, dist, "dir");
    touchBuild(cached);
    pruneBuilds(cacheBase);
  } catch {}
}
