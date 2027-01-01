import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { folder, WEB } from "./with-config.mjs";

const BASE = JSON.parse(readFileSync(join(import.meta.dirname, "site.config.json"), "utf8"));
const COPIED = ["scripts/build.mjs", "scripts/check-staged.ts", "scripts/lib/build-cache-key.mjs", "scripts/lib/build-cache-prune.mjs", "scripts/lib/build-cache-state.mjs", "scripts/lib/build-reads.mjs", "scripts/lib/build-undeclared.mjs", "scripts/lib/node-version.mjs", "scripts/lib/queued.ts", "site/lib"];
const ASTRO = 'if (process.env.BUILD_READS_FILE && !process.env.NO_BUNDLE) appendFileSync(process.env.BUILD_READS_FILE, "\\"bundle\\"\\n"); if (process.env.READ) await import("data:text/javascript," + encodeURIComponent(process.env.READ)); import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; mkdirSync("dist", { recursive: true }); writeFileSync("dist/index.html", readFileSync("content/page.md")); appendFileSync(process.env.BUILDS, "x"); writeFileSync("tools/data/seen.json", process.env.REWRITE ? "new" : "old");';

function site(config = {}, cache = join(folder({}), "cache")) {
  const repo = folder({
    ".gitignore": "node_modules\ndist\n",
    "website/site.config.json": JSON.stringify({ ...BASE, ...config }),
    "website/content/page.md": "one",
    "website/tools/postbuild.mjs": "",
    "website/tools/data/seen.json": "old",
    "website/tools/data/sitemap-lastmod.json": "{}",
    "website/node_modules/astro/bin/astro.mjs": ASTRO,
    "website/node_modules/astro/package.json": '{"type":"module","version":"1.0.0"}',
    "website/package.json": '{"type":"module","dependencies":{"astro":"1"}}',
    "website/node_modules/vite/package.json": '{"version":"1.0.0"}',
    "website/node_modules/@scope/inner/node_modules/deep/package.json": '{"version":"1.0.0"}',
    "website/patches/inner.patch": "patch",
    "website/public/pic.png": "pic",
    "website/site/page.astro": "page",
    "website/scripts/lib/html-reader.ts": "reader",
    "App/verses.json": "verses",
    "builds.txt": "",
  });
  const web = join(repo, "website");
  for (const path of COPIED) {
    mkdirSync(join(web, path, ".."), { recursive: true });
    cpSync(join(WEB, path), join(web, path), { recursive: true });
  }
  for (const name of ["check-seo.ts", "check-content.ts", "check-schema.ts", "check-site.ts"]) writeFileSync(join(web, "scripts", name), "");
  const env = { ...process.env, BUILDS: join(repo, "builds.txt"), SITE_CACHE: cache, SITE_TODAY: "2026-12-22" };
  for (const name of ["SITE_CONFIG_FILE", "CI", "WORKERS_CI", "GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"]) delete env[name];
  const run = (script, extra = {}) => spawnSync(process.execPath, [join(web, "scripts", script)], { cwd: web, encoding: "utf8", env: { ...env, ...extra } });
  return { repo, web, env, run, builds: () => readFileSync(join(repo, "builds.txt"), "utf8").length };
}

function built(it, extra = {}) {
  const before = it.builds();
  const out = it.run("build.mjs", extra);
  assert.equal(out.status, 0, out.stderr);
  return it.builds() - before;
}

const INPUTS = { build: { ...BASE.build, rewritten: ["tools/data/seen.json"], repoFiles: ["App/verses.json"], envInputs: ["APP_STATUS"] } };

test("the same content is built once, in another checkout and after its file times change too", () => {
  const cache = join(folder({}), "cache");
  const first = site(INPUTS, cache), second = site(INPUTS, cache);
  assert.equal(built(first), 1);
  assert.equal(built(second), 0);
  assert.equal(readFileSync(join(second.web, "dist/index.html"), "utf8"), "one");
  utimesSync(join(first.web, "content/page.md"), 1, 1);
  assert.equal(built(first), 0);
});

test("an article that still waits in the queue stops the build before it starts, a saved build included", () => {
  const it = site(INPUTS);
  assert.equal(built(it), 1);
  for (const key of ["published", "updated"]) {
    writeFileSync(join(it.web, "content/waiting.md"), "---\npath: /waiting/\n" + key + ": queue\n---\nBody\n");
    const out = it.run("build.mjs");
    assert.equal(out.status, 1, out.stderr);
    assert.match(out.stderr, /content\/waiting\.md still says queue.*schedule\.ts/);
  }
  assert.equal(it.builds(), 1);
  writeFileSync(join(it.web, "content/waiting.md"), "---\npath: /waiting/\npublished: 2027-01-05\n---\npublished: queue\n");
  assert.equal(built(it), 1);
});

for (const path of ["website/content/page.md", "website/public/pic.png", "website/site/page.astro", "website/scripts/lib/html-reader.ts", "website/tools/postbuild.mjs", "website/tools/data/sitemap-lastmod.json", "website/tools/data/seen.json", "website/site.config.json", "website/package.json", "website/node_modules/astro/package.json", "website/node_modules/vite/package.json", "website/node_modules/@scope/inner/node_modules/deep/package.json", "website/patches/inner.patch", "App/verses.json"]) {
  test("a change to " + path + " is built again when its file time stays the same", () => {
    const it = site(INPUTS);
    assert.equal(built(it), 1);
    const file = join(it.repo, path), { atime, mtime } = statSync(file), text = readFileSync(file, "utf8");
    const changed = path.endsWith("site.config.json") ? text.replace('"name":"', '"name":"x') : path.endsWith("package.json") ? text.replace(/"(astro|version)":"1/, '"$1":"2') : path.endsWith("postbuild.mjs") ? ";" : path.endsWith("lastmod.json") ? "[]" : text.replace(/.$/, "X");
    assert.notEqual(changed, text);
    writeFileSync(file, changed);
    utimesSync(file, atime, mtime);
    assert.equal(built(it), 1);
  });
}

test("another release day, draft setting, named setting or release state is built again, and so is an added file", () => {
  const it = site(INPUTS);
  const state = join(folder({ "state.json": "{}" }), "state.json");
  assert.equal(built(it), 1);
  const config = join(folder({ "other.json": JSON.stringify({ ...BASE, ...INPUTS, name: "other" }) }), "other.json");
  for (const extra of [{ SITE_TODAY: "2026-12-23" }, { SITE_DRAFTS: "1" }, { APP_STATUS: "live" }, { SITE_STATE_FILE: state }, { SITE_STATE_FILE: state + ".new" }, { SITE_STATE_READONLY: "1" }, { SITE_CONFIG_FILE: config }, { NODE_ENV: "development" }, { TZ: "Asia/Kathmandu" }, { PUBLIC_API: "http://localhost" }]) {
    assert.equal(built(it, extra), 1, JSON.stringify(extra));
    assert.equal(built(it, extra), 0, JSON.stringify(extra));
  }
  writeFileSync(state, "[]");
  assert.equal(built(it, { SITE_STATE_FILE: state }), 1);
  writeFileSync(join(it.web, "content/new.md"), "");
  assert.equal(built(it), 1);
  assert.equal(built(it), 0);
});

test("a build whose inputs change while it runs is not cached, so another checkout with the old content gets its own", () => {
  const cache = join(folder({}), "cache");
  const first = site(INPUTS, cache), second = site(INPUTS, cache);
  const out = first.run("build.mjs", { READ: 'import { writeFileSync } from "node:fs"; writeFileSync("content/page.md", "two");' });
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stderr, /inputs changed while the site was building/);
  assert.equal(readFileSync(join(first.web, "dist/index.html"), "utf8"), "two");
  assert.equal(built(second), 1);
  assert.equal(readFileSync(join(second.web, "dist/index.html"), "utf8"), "one");
});

test("a linked input is keyed on what it points to", () => {
  const it = site(INPUTS);
  const target = join(folder({ "linked.txt": "one" }), "linked.txt");
  assert.equal(built(it), 1);
  symlinkSync(target, join(it.web, "public/linked.txt"));
  assert.equal(built(it), 1);
  writeFileSync(target, "two");
  assert.equal(built(it), 1);
  assert.equal(built(it), 0);
});

for (const missing of ["home page", "saved state"]) {
  test("a cached build without its " + missing + " is built again and replaced", () => {
    const cache = join(folder({}), "cache"), base = join(cache, "build/v1");
    const first = site(INPUTS, cache), second = site(INPUTS, cache);
    assert.equal(built(first), 1);
    const [saved] = readdirSync(base).filter((name) => name.endsWith(".json"));
    rmSync(join(base, missing === "home page" ? saved.split(".")[0] + "/index.html" : saved));
    assert.equal(built(second), 1);
    assert.equal(readFileSync(join(second.web, "dist/index.html"), "utf8"), "one");
    assert.equal(built(first), 0);
  });
}

test("a build that cannot be saved whole keeps its own dist and leaves nothing for another checkout", () => {
  const cache = join(folder({}), "cache");
  const first = site(INPUTS, cache), second = site(INPUTS, cache);
  const full = join(folder({ "full.cjs": 'const fs = require("node:fs"); fs.renameSync = () => { throw new Error("EXDEV"); }; fs.cpSync = (from, to) => { fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(to + "/index.html", "half"); throw new Error("ENOSPC"); }; require("node:module").syncBuiltinESMExports();' }), "full.cjs");
  assert.equal(built(first, { NODE_OPTIONS: "--require " + JSON.stringify(full) }), 1);
  assert.equal(readFileSync(join(first.web, "dist/index.html"), "utf8"), "one");
  assert.deepEqual(readdirSync(join(cache, "build/v1")), []);
  assert.equal(built(second), 1);
  assert.equal(readFileSync(join(second.web, "dist/index.html"), "utf8"), "one");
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

test("the staged check reuses a build of the same content, and still refuses a stale file that build rewrote", () => {
  const { repo, web, env, run, builds } = site({ build: { ...BASE.build, rewritten: ["tools/data/seen.json"] } });
  for (const args of [["init", "-q"], ["add", ".gitignore", "website"]]) assert.equal(spawnSync("git", args, { cwd: repo, env }).status, 0);
  assert.equal(run("build.mjs", { REWRITE: "1" }).status, 0);
  assert.equal(readFileSync(join(web, "tools/data/seen.json"), "utf8"), "new");
  const stale = run("check-staged.ts");
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /seen\.json is stale/);
  assert.equal(builds(), 1);
  assert.equal(spawnSync("git", ["add", "website/tools/data/seen.json"], { cwd: repo, env }).status, 0);
  assert.equal(run("check-staged.ts", { REWRITE: "1" }).status, 0);
  assert.equal(run("check-staged.ts", { REWRITE: "1" }).status, 0);
  assert.equal(builds(), 2);
});
