import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { bundledFiles } from "../../integrations/build-inputs.ts";
import { folder, WEB } from "./with-config.mjs";

const BASE = JSON.parse(readFileSync(join(import.meta.dirname, "site.config.json"), "utf8"));
const COPIED = ["scripts/build.mjs", ...readdirSync(join(WEB, "scripts/lib")).filter((name) => name.startsWith("build-")).map((name) => "scripts/lib/" + name), "scripts/lib/node-version.mjs", "scripts/lib/queued.ts", "site/lib"];
const BUNDLE = 'import { appendFileSync } from "node:fs"; appendFileSync(process.env.BUILD_READS_FILE, JSON.stringify("bundle") + "\\n");';
const PAGE = 'import { mkdirSync, writeFileSync } from "node:fs"; mkdirSync("dist", { recursive: true }); writeFileSync("dist/index.html", "page");';

function build(steps, inputs = {}, { bundle = BUNDLE, files = {} } = {}) {
  const repo = folder({
    "website/site.config.json": JSON.stringify({ ...BASE, build: { ...BASE.build, ...inputs } }),
    "website/package.json": '{"type":"module"}',
    "website/site/page.css": '@import "tailwindcss" source(none);',
    "website/tools/postbuild.mjs": "",
    "website/tools/data/sitemap-lastmod.json": "{}",
    "website/extra/a.txt": "a",
    "website/extra/b.mjs": "",
    "App/verses.json": "{}",
    ...files,
  });
  const web = join(repo, "website"), astro = join(web, "node_modules/astro/bin/astro.mjs");
  for (const path of COPIED) {
    mkdirSync(join(web, path, ".."), { recursive: true });
    cpSync(join(WEB, path), join(web, path), { recursive: true });
  }
  mkdirSync(join(astro, ".."), { recursive: true });
  writeFileSync(astro, bundle + PAGE + steps);
  const env = { ...process.env, SITE_CACHE: join(repo, "cache"), SITE_TODAY: "2026-12-22" };
  for (const name of ["SITE_CONFIG_FILE", "CI", "WORKERS_CI"]) delete env[name];
  const out = spawnSync(process.execPath, [join(web, "scripts/build.mjs")], { cwd: web, encoding: "utf8", env });
  return { status: out.status, stderr: out.stderr, cached: existsSync(join(repo, "cache/build/v1")) };
}

const refused = (name, key, path = "website/" + name) => ({ status: 1, stderr: "The build read " + path + ", which is not a declared input. Add \"" + name + "\" to build." + key + " in site.config.json.\n", cached: false });
const passed = { status: 0, stderr: "", cached: true };
const reader = 'const { readFileSync } = await import("node:fs"); readFileSync("extra/a.txt");';

const WORKER = (options) => 'import { Worker } from "node:worker_threads"; await new Promise((done) => new Worker(\'require("node:fs").readFileSync("extra/a.txt")\', ' + options + ').on("exit", done));';
const WAYS = {
  "readFileSync": 'import { readFileSync } from "node:fs"; readFileSync("extra/a.txt");',
  "fs/promises": 'import { readFile } from "node:fs/promises"; await readFile(new URL("../../../extra/a.txt", import.meta.url));',
  "an open for reading": 'import { openSync } from "node:fs"; openSync("extra/a.txt");',
  "a copy": 'import { copyFileSync } from "node:fs"; copyFileSync("extra/a.txt", "dist/a.txt");',
  "a worker": WORKER("{ eval: true }"),
  "a worker with its own environment": WORKER("{ eval: true, env: {} }"),
  "a child process": 'import { spawnSync } from "node:child_process"; spawnSync(process.execPath, ["--input-type=module", "-e", ' + JSON.stringify(reader) + ']);',
};

for (const [way, code] of Object.entries(WAYS)) {
  test("a file read through " + way + " must be declared before the build is cached", () => {
    assert.deepEqual(build(code), refused("extra/a.txt", "inputFiles"));
    assert.deepEqual(build(code, { inputFiles: ["extra/a.txt"] }), passed);
  });
}

test("an imported module, a listed folder and a file outside the site each name the key that declares them", () => {
  assert.deepEqual(build('await import("../../../extra/b.mjs");'), refused("extra/b.mjs", "inputFiles"));
  const list = 'import { readdirSync } from "node:fs"; readdirSync("extra");';
  assert.deepEqual(build(list), refused("extra", "inputDirs"));
  assert.deepEqual(build(list, { inputDirs: ["extra"] }), passed);
  const app = 'import { readFileSync } from "node:fs"; readFileSync("../App/verses.json");';
  assert.deepEqual(build(app), refused("App/verses.json", "repoFiles", "App/verses.json"));
  assert.deepEqual(build(app, { repoFiles: ["App"] }), passed);
});

test("files the native bundler reads come from the bundle, and a build that did not record it is refused", () => {
  const record = 'const { bundledFiles } = await import(' + JSON.stringify(pathToFileURL(join(WEB, "integrations/build-inputs.ts")).href) + '); bundledFiles.buildEnd.call({ getModuleIds: () => [process.cwd() + "/extra/a.txt?url", "\\0virtual", "astro:content"] });';
  assert.deepEqual(build(record, {}, { bundle: "" }), refused("extra/a.txt", "inputFiles"));
  assert.equal(bundledFiles.apply, "build");
  const silent = build("", {}, { bundle: "" });
  assert.equal(silent.status, 1);
  assert.equal(silent.cached, false);
  assert.match(silent.stderr, /did not record the files it bundled/);
});

test("folders Tailwind scans on its own must be declared", () => {
  const read = 'import { readFileSync } from "node:fs"; readFileSync("site/page.css");';
  const css = (text) => ({ files: { "website/site/page.css": text } });
  assert.deepEqual(build(read, {}, css('@import "tailwindcss" source(none);\n@source "../extra/*.txt";')), { ...refused("extra", "inputDirs") });
  assert.deepEqual(build(read, {}, css('@import "tailwindcss" source(none);\n@source "./";')), passed);
  const open = build(read, {}, css('@import "tailwindcss";'));
  assert.equal(open.status, 1);
  assert.match(open.stderr, /source\(none\)/);
});
