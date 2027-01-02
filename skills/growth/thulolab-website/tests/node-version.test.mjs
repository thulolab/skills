import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { nodeProblem } from "../assets/kit/scripts/lib/node-version.mjs";
import { SCRIPTS } from "../scripts/install.mjs";
import { makeSite } from "./gate-fixture.mjs";

const SKILL = resolve(import.meta.dirname, "..");
const folder = mkdtempSync(join(tmpdir(), "kit-node-"));
const preload = join(folder, "older.mjs");
writeFileSync(preload, 'Object.defineProperty(process, "version", { value: process.env.PRETEND_NODE });');
const on = (version, cwd, ...args) => spawnSync(process.execPath, ["--import", preload, ...args], { cwd, encoding: "utf8", env: { ...process.env, PRETEND_NODE: version } });

test("a version that cannot run TypeScript, or would skip a checker's own start, is refused", () => {
  for (const version of ["v18.20.0", "v20.19.0", "v22.14.0", "v22.17.1", "v23.11.0", "v24.0.0", "v24.1.0"]) assert.match(nodeProblem(version) ?? "", /22\.18.*24\.2.*nothing was checked/, version);
  for (const version of ["v22.18.0", "v22.23.4", "v24.2.0", "v24.22.1", "v25.0.0", "v26.13.0"]) assert.equal(nodeProblem(version), null, version);
});

test("install, the gate, the commit hook's first check and the checkers themselves stop on an older Node before any other word", () => {
  const { site } = makeSite([{ url: "/" }]);
  const commands = [[folder, join(SKILL, "scripts/install.mjs"), site], [site, "scripts/lib/node-version.mjs"], [site, "scripts/check-kit.mjs"], [site, "scripts/scorecard.mjs", "run"], [site, "scripts/check-site.ts"], [site, "scripts/check-seo.ts"]];
  for (const [cwd, ...args] of commands) {
    const old = on("v24.1.0", cwd, ...args);
    assert.equal(old.status, 1, args[0]);
    assert.equal(old.stdout, "", args[0]);
    assert.match(old.stderr, /^FAIL: The website kit needs Node 22\.18 .*This is Node 24\.1\.0/, args[0]);
  }
});

test("every kit command in package.json and both hooks ask for the version first", () => {
  for (const [name, command] of Object.entries(SCRIPTS)) assert.match(command, /^(node scripts\/lib\/node-version\.mjs && |node scripts\/check-kit\.mjs|bun run check:kit && )/, name);
  const first = (hook) => readFileSync(join(SKILL, "assets/hooks", hook), "utf8").split("\n").find((line) => line.startsWith("node "));
  assert.match(first("pre-commit.d/website-content"), /check-kit\.mjs/);
  assert.match(first("pre-push.d/website"), /node-version\.mjs/);
});
