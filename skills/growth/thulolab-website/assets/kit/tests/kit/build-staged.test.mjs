import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { folder, WEB } from "./with-config.mjs";

const BASE = JSON.parse(readFileSync(join(import.meta.dirname, "site.config.json"), "utf8"));
const COPIED = ["scripts/build.mjs", "scripts/check-staged.ts", "scripts/lib/build-cache-prune.mjs", "scripts/lib/build-cache-state.mjs", "site/lib/site-config.ts"];
const ASTRO = 'import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; mkdirSync("dist", { recursive: true }); writeFileSync("dist/index.html", readFileSync("content/page.md")); appendFileSync(process.env.BUILDS, "x"); if (process.env.REWRITE) writeFileSync("tools/data/seen.json", "new");';

function site(config = {}) {
  const repo = folder({
    ".gitignore": "node_modules\ndist\n",
    "website/site.config.json": JSON.stringify({ ...BASE, ...config }),
    "website/package.json": '{"type":"module"}',
    "website/content/page.md": "one",
    "website/tools/postbuild.mjs": "",
    "website/tools/data/seen.json": "old",
    "website/tools/data/sitemap-lastmod.json": "{}",
    "website/node_modules/astro/bin/astro.mjs": ASTRO,
    "website/node_modules/astro/package.json": '{"type":"module"}',
    "builds.txt": "",
  });
  const web = join(repo, "website");
  for (const path of COPIED) {
    mkdirSync(join(web, path, ".."), { recursive: true });
    cpSync(join(WEB, path), join(web, path));
  }
  for (const name of ["check-seo.ts", "check-content.ts", "check-schema.ts", "check-site.ts"]) writeFileSync(join(web, "scripts", name), "");
  const env = { ...process.env, BUILDS: join(repo, "builds.txt"), SITE_CACHE: join(repo, "cache"), SITE_TODAY: "2026-12-22" };
  for (const name of ["SITE_CONFIG_FILE", "CI", "WORKERS_CI", "GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"]) delete env[name];
  const run = (script, extra = {}) => spawnSync(process.execPath, [join(web, "scripts", script)], { cwd: web, encoding: "utf8", env: { ...env, ...extra } });
  return { repo, web, env, run, builds: () => readFileSync(join(repo, "builds.txt"), "utf8").length };
}

test("BUILD_TREE names the inputs of a build, so the same tree is not built twice and another tree is", () => {
  const { run, builds } = site();
  for (const [tree, count] of [["a", 1], ["a", 1], ["b", 2]]) {
    const out = run("build.mjs", { SITE_BUILD_TREE: tree });
    assert.equal(out.status, 0, out.stderr);
    assert.equal(builds(), count, tree);
  }
});

test("the staged check refuses a file the build rewrites when the commit holds the old one", () => {
  const { repo, env, run } = site({ build: { ...BASE.build, rewritten: ["tools/data/seen.json"] } });
  for (const args of [["init", "-q"], ["add", ".gitignore", "website"]]) assert.equal(spawnSync("git", args, { cwd: repo, env }).status, 0);
  const good = run("check-staged.ts");
  assert.equal(good.status, 0, good.stdout + good.stderr);
  const bad = run("check-staged.ts", { REWRITE: "1", SITE_BUILD_NO_CACHE: "1" });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /website\/tools\/data\/seen\.json is stale\. Run bun run build/);
});

test("the staged checks run at once, each keeps its own output in order, and every failure is named", () => {
  const { repo, web, env, run } = site({ staged: { repoPaths: [], checks: [["own.ts", ["--check"]]] } });
  const wait = (own, others) => 'import { existsSync, writeFileSync } from "node:fs"; writeFileSync(process.env.MARKS + "/' + own + '", ""); const end = Date.now() + 20000; while (!' + JSON.stringify(others) + '.every((n) => existsSync(process.env.MARKS + "/" + n)) && Date.now() < end) await new Promise((r) => setTimeout(r, 20)); if (Date.now() >= end) process.exit(3); console.log("' + own + ' one"); console.log("' + own + ' two");';
  writeFileSync(join(web, "scripts/check-content.ts"), wait("content", ["schema", "own"]));
  writeFileSync(join(web, "scripts/check-schema.ts"), wait("schema", ["content", "own"]) + " process.exit(1);");
  writeFileSync(join(web, "scripts/own.ts"), wait("own", ["content", "schema"]) + " process.exit(1);");
  for (const args of [["init", "-q"], ["add", ".gitignore", "website"]]) assert.equal(spawnSync("git", args, { cwd: repo, env }).status, 0);
  const out = run("check-staged.ts", { MARKS: folder({}) });
  assert.equal(out.status, 1);
  assert.equal(out.stdout, "content one\ncontent two\nschema one\nschema two\nown one\nown two\n");
  assert.equal(out.stderr, "Staged website check failed: check-schema.ts.\nStaged website check failed: own.ts --check.\n");
});
