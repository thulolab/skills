import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { realEnv } from "./seo-helpers.mjs";

const WEB = resolve(import.meta.dirname, "../..");
const realConfig = JSON.parse(readFileSync(join(WEB, "site.config.json"), "utf8"));
const run = (...args) => spawnSync(process.execPath, args, { cwd: WEB, encoding: "utf8", env: realEnv() });

test("seo gate: checklist coverage passes", () => {
  const result = run("scripts/check-seo.ts", "--coverage");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PASS coverage/);
});

test("seo gate: list-rules prints the content rules", () => {
  const result = run("scripts/check-content.ts", "--list-rules");
  assert.equal(result.status, 0);
  assert.match(result.stdout, /md\.depth/);
  assert.match(result.stdout, /jsonld\.faq/);
});

const hasDist = existsSync(resolve(WEB, realConfig.paths.built, "index.html"));
test("built site: schema and site checks pass", { skip: !hasDist && "run bun run build first" }, () => {
  const schema = run("scripts/check-schema.ts");
  assert.equal(schema.status, 0, schema.stdout + schema.stderr);
  const site = run("scripts/check-site.ts");
  assert.equal(site.status, 0, site.stdout + site.stderr);
});
