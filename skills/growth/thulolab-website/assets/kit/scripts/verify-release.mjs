#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lastWaiting, reviewNote } from "../site/lib/release.ts";
import { CONFIG, envName } from "../site/lib/site-config.ts";

const web = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const run = (args, env = {}) => spawnSync(process.execPath, args, { cwd: web, stdio: "inherit", env: { ...process.env, ...env } }).status === 0;

const asked = process.argv.slice(2), record = asked[0] === "--record";
if (asked.length > (record ? 1 : 0)) {
  console.error("usage: node scripts/verify-release.mjs [--record]");
  process.exit(2);
}
const last = lastWaiting(web);
if (last === null) {
  console.log("No article is waiting for its date. " + reviewNote());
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
  && (!record || run(["scripts/check-seo.ts", "--write-urls"], pinned))
  && run(["scripts/check-seo.ts", "--skip-manual", "--with-ext"], pinned);
const restored = run(["scripts/build.mjs"]);
if (!restored) {
  console.error("The build for today failed after checking the release day.");
  process.exit(1);
}
if (!ok) {
  console.error("The site as it stands on " + last + " fails its checks: a page that is held today breaks a rule on its release day.");
  if (!record) console.error("When site.urls-stable names a page that is not yet recorded, run node scripts/verify-release.mjs --record and commit seo/published-urls.txt and seo/released-pages.txt.");
  process.exit(1);
}
console.log("The site as it stands on " + last + " passes. " + reviewNote());
