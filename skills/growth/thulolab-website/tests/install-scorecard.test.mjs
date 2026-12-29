import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { check, install } from "../scripts/install.mjs";
import { makeSite, put } from "./gate-fixture.mjs";

const read = (site, path) => readFileSync(join(site, path), "utf8");
const fakeSkill = (repo) => put(repo, ".agents/skills/thulolab-seo/scripts/scorecard.mjs", "console.log(JSON.stringify(process.argv.slice(2)));\n");
const make = (site, ...args) => spawnSync("make", args, { cwd: site, encoding: "utf8", env: { PATH: process.env.PATH, HOME: join(site, "nowhere") } });

test("a second install adds the include, the ignores and the config once", () => {
  const { site } = makeSite([{ url: "/" }]);
  put(site, "Makefile", "build:\n\t@echo local build\n");
  assert.equal(install(site).code, 0);
  const files = ["Makefile", ".gitignore", "seo/scorecard.config.json"].map((path) => read(site, path));
  assert.equal(install(site).code, 0);
  assert.deepEqual(["Makefile", ".gitignore", "seo/scorecard.config.json"].map((path) => read(site, path)), files);
  assert.equal(files[0], "build:\n\t@echo local build\ninclude scorecard.mk\n");
  assert.match(files[1], /^\/seo\/scorecard\/$/m);
  const config = JSON.parse(files[2]);
  assert.equal(config.origins.length, 1);
  assert.equal(make(site, "build").stdout, "local build\n");
  assert.deepEqual(check(site), []);
});

test("a local target with the same name is kept and named", () => {
  const { site } = makeSite([{ url: "/" }]);
  const own = "scorecard: other\n\t@echo mine\nother:\n\t@true\n";
  put(site, "Makefile", own);
  const out = install(site);
  assert.equal(out.code, 1);
  assert.match(out.log.join("\n"), /already has the target scorecard\. Rename it/);
  assert.equal(read(site, "Makefile"), own);
  assert.match(check(site).join("\n"), /already has the target scorecard/);
});

test("a Makefile without the include is drift", () => {
  const { site } = makeSite([{ url: "/" }]);
  put(site, "Makefile", "build:\n\t@true\n");
  assert.match(check(site).join("\n"), /does not include scorecard\.mk/);
});

test("values reach the skill as they were typed, and no shell reads them", () => {
  const { site, repo } = makeSite([{ url: "/" }]);
  fakeSkill(repo);
  const value = 'x$(shell touch pwned) `touch pwned2`; touch pwned3 "q';
  const run = make(site, "scorecard-replay", "RUN=" + value, "JSON=1", "STRICT=0");
  assert.equal(run.status, 0, run.stderr);
  const args = JSON.parse(run.stdout);
  assert.equal(args[0], "replay");
  assert.ok(args.includes("--run=" + value));
  assert.ok(args.includes("--json"));
  assert.ok(!args.includes("--strict"));
  assert.ok(args.some((arg) => arg.startsWith("--site=")));
  assert.ok(!readdirSync(site).some((name) => name.startsWith("pwned")));
});

test("the site finds the skill in its own folders, or in the one it is given, and says where it looked", () => {
  const { site, repo } = makeSite([{ url: "/" }]);
  const missing = make(site, "scorecard");
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /THULOLAB_SEO_DIR/);
  put(repo, "elsewhere/scripts/scorecard.mjs", "console.log('override');\n");
  const chosen = spawnSync(process.execPath, ["scripts/scorecard.mjs", "run"], { cwd: site, encoding: "utf8", env: { ...process.env, THULOLAB_SEO_DIR: join(repo, "elsewhere") } });
  assert.equal(chosen.stdout, "override\n");
  assert.ok(existsSync(join(site, "scorecard.mk")));
});

test("a site's own variables, environment and first target are left alone", () => {
  const { site, repo } = makeSite([{ url: "/" }]);
  fakeSkill(repo);
  put(site, "Makefile", "NAME = web\nSITE = $(NAME)-site\nshow:\n\t@echo $(SITE)\ninclude scorecard.mk\n");
  assert.equal(make(site, "show").stdout, "web-site\n");
  const env = { PATH: process.env.PATH, HOME: join(site, "nowhere"), RUN: "leaked", JSON: "1" };
  const args = JSON.parse(spawnSync("make", ["scorecard"], { cwd: site, encoding: "utf8", env }).stdout);
  assert.ok(!args.some((a) => a.includes("leaked") || a === "--json" || a.includes("web-site")), args.join(" "));
  put(site, "Makefile", "include scorecard.mk\nfirst:\n\t@echo first\n");
  assert.equal(make(site).stdout, "first\n");
});
