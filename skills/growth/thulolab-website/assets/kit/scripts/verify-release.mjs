#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG, envName } from "../site/lib/site-config.ts";

const web = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const run = (args, env = {}) => spawnSync(process.execPath, args, { cwd: web, stdio: "inherit", env: { ...process.env, ...env } }).status === 0;

const lastResult = spawnSync(process.execPath, ["scripts/last-release.ts"], { cwd: web, encoding: "utf8" });
const last = (lastResult.stdout ?? "").trim();
const today = new Date().toISOString().slice(0, 10);
if (lastResult.status !== 0 || !/^\d{4}-\d{2}-\d{2}$/.test(last) || last <= today) {
  console.log("No article is waiting for its date.");
  process.exit(0);
}
console.log("Checking the site as it stands on " + last + ", when every scheduled article is out.");
const dir = mkdtempSync(join(tmpdir(), CONFIG.name + "-release-"));
const state = join(dir, "sitemap-lastmod.json");
const sourceState = resolve(web, "tools/data/sitemap-lastmod.json");
if (existsSync(sourceState)) copyFileSync(sourceState, state);
else writeFileSync(state, "{}\n");
const pinned = { [envName("TODAY")]: last, [envName("STATE_FILE")]: state };
const ok = run(["scripts/build.mjs"], pinned)
  && run(["scripts/check-seo.ts", "--skip-manual", "--with-ext"], pinned);
const restored = run(["scripts/build.mjs"]);
if (!restored) {
  console.error("The build for today failed after checking the release day.");
  process.exit(1);
}
if (!ok) {
  console.error("The site as it stands on " + last + " fails its checks: a page that is held today breaks a rule on its release day.");
  process.exit(1);
}
console.log("The site as it stands on " + last + " passes.");
