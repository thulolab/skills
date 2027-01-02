import "./lib/node-version.mjs";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const site = resolve(import.meta.dirname, "..");
const lockPath = join(site, "kit.lock.json");
if (!existsSync(lockPath)) {
  console.log("kit.lock.json is missing. Install the kit with thulolab-website's install.mjs.");
  process.exit(1);
}
const lock = JSON.parse(readFileSync(lockPath, "utf8"));
const repo = resolve(site, "..");
const sha = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const problems = [];
for (const [root, files] of [[site, lock.files ?? {}], [join(repo, ".githooks"), lock.hooks ?? {}]]) {
  for (const [f, h] of Object.entries(files)) {
    const path = join(root, f);
    if (!existsSync(path)) problems.push(path.slice(repo.length + 1) + " is missing. Restore it from git or run install.mjs again.");
    else if (sha(path) !== h) problems.push(path.slice(repo.length + 1) + " differs from the kit. Kit files change only in thulolab/skills; put site rules in a plug-in named in site.config.json.");
  }
}
for (const p of problems) console.log(p);
if (problems.length) {
  console.log("FAIL: " + problems.length + " kit files edited in place");
  process.exit(1);
}
