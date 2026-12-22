#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { constants, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, unlinkSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { pruneBuilds, touchBuild } from "./lib/build-cache-prune.mjs";
import { restoreState, saveState } from "./lib/build-cache-state.mjs";
import { cacheDir, CONFIG, envName, siteEnv } from "../site/lib/site-config.ts";

const web = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(web, "..");
const CACHE_VERSION = 1;
const INPUT_DIRS = ["site", "src", "public", "content", "integrations", "tools/data", ...CONFIG.build.inputDirs];
const INPUT_FILES = ["site.config.json", "astro.config.mjs", "package.json", "bun.lock", "tools/postbuild.mjs", "scripts/build.mjs", ...CONFIG.wrangler, ...CONFIG.postbuild, ...CONFIG.build.inputFiles];

const REPO_FILES = CONFIG.build.repoFiles;

const REWRITTEN = new Set(["tools/data/sitemap-lastmod.json", ...CONFIG.build.rewritten]);
const SKIP_DIRS = new Set(["node_modules", "dist", ".astro", ".git", ".wrangler", ".logs"]);

const ENV_INPUTS = [envName("DRAFTS"), ...CONFIG.build.envInputs];

function collect(dir, out) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) collect(path, out);
    } else if (e.isFile()) out.push(path);
  }
}

const releaseDay = () => siteEnv("TODAY") ?? new Date().toISOString().slice(0, 10);

function cacheKey() {
  const tree = siteEnv("BUILD_TREE");
  if (tree) {
    const hash = createHash("sha256").update("v" + CACHE_VERSION + "|" + releaseDay() + "|" + tree);
    for (const name of ENV_INPUTS) hash.update("\0" + name + "=" + (process.env[name] ?? ""));
    return hash.digest("hex");
  }
  const files = [];
  for (const d of INPUT_DIRS) {
    const dir = join(web, d);
    if (existsSync(dir)) collect(dir, files);
  }
  for (const f of INPUT_FILES) if (existsSync(join(web, f))) files.push(join(web, f));
  for (const f of REPO_FILES) if (existsSync(join(repo, f))) files.push(join(repo, f));
  files.sort();
  const hash = createHash("sha256").update("v" + CACHE_VERSION + "|" + releaseDay());
  for (const name of ENV_INPUTS) hash.update("\0" + name + "=" + (process.env[name] ?? ""));
  for (const f of files) {
    const rel = relative(repo, f).split(sep).join("/");
    const st = statSync(f);
    hash.update("\0").update(rel).update("\0").update(String(st.size)).update("\0");
    if (REWRITTEN.has(relative(web, f).split(sep).join("/"))) hash.update(readFileSync(f));
    else hash.update(String(st.mtimeMs));
  }
  return hash.digest("hex");
}

function removePath(path) {
  try {
    const st = lstatSync(path);
    if (st.isSymbolicLink() || st.isFile()) unlinkSync(path);
    else rmSync(path, { recursive: true, force: true });
  } catch { /* absent */ }
}

const cacheBase = resolve(cacheDir(), "build", "v" + CACHE_VERSION);
const key = cacheKey();
const cached = join(cacheBase, key);
const dist = join(web, "dist");
const home = join(relative("dist", CONFIG.paths.built), "index.html");
const useCache = !process.env.CI && !process.env.WORKERS_CI && siteEnv("BUILD_NO_CACHE") !== "1";

const stateFile = siteEnv("STATE_FILE") ?? join(web, "tools/data/sitemap-lastmod.json");

if (useCache && existsSync(join(cached, home))) {
  try {
    removePath(dist);
    symlinkSync(cached, dist, "dir");

    restoreState(cached, stateFile);
    touchBuild(cached);
    process.exit(0);
  } catch { /* fall back to a fresh build */ }
}

removePath(dist);
const astro = spawnSync(process.execPath, [join(web, "node_modules/astro/bin/astro.mjs"), "build", "--silent"], { cwd: web, stdio: "inherit" });
if (astro.status !== 0) process.exit(astro.status ?? 1);
const post = spawnSync(process.execPath, [join(web, "tools/postbuild.mjs")], { cwd: web, stdio: "inherit" });
if (post.status !== 0) process.exit(post.status ?? 1);

if (useCache && siteEnv("BUILD_NO_SAVE") !== "1") {
  try {
    mkdirSync(cacheBase, { recursive: true });
    removePath(cached);
    try {
      renameSync(dist, cached);
    } catch {
      cpSync(dist, cached, { recursive: true, mode: constants.COPYFILE_FICLONE });
      rmSync(dist, { recursive: true, force: true });
    }
    symlinkSync(cached, dist, "dir");
    saveState(cached, stateFile);
    touchBuild(cached);
    pruneBuilds(cacheBase);
  } catch {}
}
