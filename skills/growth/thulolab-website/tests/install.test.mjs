import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { accessSync, appendFileSync, constants, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { check, install, SCRIPTS } from "../scripts/install.mjs";

const SKILL = resolve(import.meta.dirname, "..");
const example = JSON.parse(readFileSync(join(SKILL, "assets/site.config.example.json"), "utf8"));

const fresh = ({ config = example, pkg = { name: "x", scripts: { dev: "astro dev" } } } = {}) => {
  const repo = mkdtempSync(join(tmpdir(), "kit-install-"));
  execFileSync("git", ["init", "-q"], { cwd: repo });
  const site = join(repo, "website");
  mkdirSync(join(site, "seo"), { recursive: true });
  if (config) writeFileSync(join(site, "site.config.json"), JSON.stringify(config));
  if (pkg) writeFileSync(join(site, "package.json"), JSON.stringify(pkg));
  writeFileSync(join(site, "seo/checklist-ids.txt"), "1.1\tx\n");
  mkdirSync(join(repo, ".githooks"));
  for (const hook of ["pre-commit", "pre-push"]) writeFileSync(join(repo, ".githooks", hook), "#!/bin/sh\n", { mode: 0o755 });
  return { repo, site };
};
const installed = () => {
  const t = fresh();
  assert.equal(install(t.site).code, 0);
  return t;
};

test("a site with no site.config.json gets the example and must fill it in", () => {
  const { site } = fresh({ config: null });
  const out = install(site);
  assert.equal(out.code, 1);
  assert.match(out.log[0], /Fill in every value/);
  assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(site, "site.config.json"), "utf8"))), Object.keys(example));
});

test("a config missing a key, top level or nested, is refused and names the key", () => {
  const { site } = fresh({ config: { ...example, gate: undefined, editorial: { ...example.editorial, guideWords: undefined } } });
  const out = install(site);
  assert.equal(out.code, 1);
  assert.match(out.log.join("\n"), /has no gate\./);
  assert.match(out.log.join("\n"), /has no editorial\.guideWords\./);
  const other = fresh({ config: { ...example, languages: { en: "en" } } });
  assert.equal(install(other.site).code, 0);
});

test("a repo without the dispatcher hooks is refused, because git would run none of the kit's hooks", () => {
  const { repo, site } = fresh();
  execFileSync("rm", [join(repo, ".githooks/pre-push")]);
  const out = install(site);
  assert.equal(out.code, 1);
  assert.match(out.log.join("\n"), /^\.githooks\/pre-push is missing/m);
  assert.match(check(site).join("\n"), /\.githooks\/pre-push is missing/);
});

test("with a config per worktree, the hooks path is set for this worktree and the shared one is left alone", () => {
  const { repo, site } = fresh();
  execFileSync("git", ["config", "extensions.worktreeConfig", "true"], { cwd: repo });
  execFileSync("git", ["config", "--local", "core.hooksPath", "/elsewhere"], { cwd: repo });
  assert.equal(install(site).code, 0);
  const read = (...args) => execFileSync("git", ["config", ...args, "core.hooksPath"], { cwd: repo, encoding: "utf8" }).trim();
  assert.equal(read("--local"), "/elsewhere");
  assert.equal(read("--worktree"), ".githooks");
});

test("a map the site fills freely needs none of the example's own entries", () => {
  const { site } = fresh({ config: { ...example, noindexPages: {}, editorial: { ...example.editorial, from: {}, referenceMatch: { slug: "x" } } } });
  assert.equal(install(site).code, 0);
});

test("a file the kit dropped stays named on every install and check until it is deleted", () => {
  const { repo, site } = installed();
  const lockPath = join(site, "kit.lock.json");
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  lock.files["scripts/gone.ts"] = "0";
  writeFileSync(join(site, "scripts/gone.ts"), "x\n");
  writeFileSync(lockPath, JSON.stringify(lock));
  for (let run = 0; run < 2; run++) {
    assert.match(install(site).log.join("\n"), /^stale: website\/scripts\/gone\.ts is no longer in the kit/m);
    assert.match(check(site).join("\n"), /website\/scripts\/gone\.ts is no longer in the kit\. Delete it\./);
  }
  execFileSync("rm", [join(site, "scripts/gone.ts")]);
  assert.doesNotMatch(install(site).log.join("\n"), /stale:/);
  assert.deepEqual(check(site), []);
  assert.equal(JSON.parse(readFileSync(lockPath, "utf8")).stale, undefined);
  assert.ok(repo);
});

test("a file that came back to the kit is not named for deletion", () => {
  const { site } = installed(), lockPath = join(site, "kit.lock.json"), lock = JSON.parse(readFileSync(lockPath, "utf8"));
  writeFileSync(lockPath, JSON.stringify({ ...lock, stale: ["website/" + Object.keys(lock.files)[0], ".githooks/" + Object.keys(lock.hooks)[0]] }));
  assert.doesNotMatch(install(site).log.join("\n"), /stale:/);
  assert.deepEqual(check(site), []);
});

test("install copies the kit and hooks, seeds state, sets the scripts and the hooks path, and then the check passes", () => {
  const { repo, site } = installed();
  assert.deepEqual(check(site), []);
  for (const hook of ["pre-commit.d/website-content", "pre-push.d/website"]) accessSync(join(repo, ".githooks", hook), constants.X_OK);
  for (const f of ["scripts/check-seo.ts", "scripts/check-kit.mjs", "site/lib/site-config.ts", "seo/baseline.json", "seo/attestations.json", "seo/checklist/01-metadata.md", "tools/data/sitemap-lastmod.json"]) assert.ok(existsSync(join(site, f)), f);
  const pkg = JSON.parse(readFileSync(join(site, "package.json"), "utf8"));
  assert.equal(pkg.scripts.dev, "astro dev");
  for (const [k, v] of Object.entries(SCRIPTS)) assert.equal(pkg.scripts[k], v);
  assert.match(readFileSync(join(site, "wrangler.jsonc"), "utf8"), new RegExp('"name": "' + example.worker + '"'));
  assert.equal(execFileSync("git", ["config", "core.hooksPath"], { cwd: repo, encoding: "utf8" }).trim(), ".githooks");
});

test("install keeps a site's own wrangler.jsonc, checklist and baselines", () => {
  const { site } = fresh();
  writeFileSync(join(site, "wrangler.jsonc"), "{}\n");
  writeFileSync(join(site, "seo/baseline.json"), '{"a":1}\n');
  assert.equal(install(site).code, 0);
  assert.equal(readFileSync(join(site, "wrangler.jsonc"), "utf8"), "{}\n");
  assert.equal(readFileSync(join(site, "seo/baseline.json"), "utf8"), '{"a":1}\n');
});

test("a kit file edited in the site is drift, and the site's own check-kit catches it too", () => {
  const { site } = installed();
  assert.equal(spawnSync(process.execPath, ["scripts/check-kit.mjs"], { cwd: site }).status, 0);
  appendFileSync(join(site, "scripts/check-site.ts"), "\n");
  assert.match(check(site).join("\n"), /^website\/scripts\/check-site\.ts was edited in this repo/m);
  const own = spawnSync(process.execPath, ["scripts/check-kit.mjs"], { cwd: site, encoding: "utf8" });
  assert.equal(own.status, 1);
  assert.match(own.stdout, /website\/scripts\/check-site\.ts differs from the kit/);
});

test("a site behind the kit is told to install again, and a file the kit dropped is named for deletion", () => {
  const { site } = installed();
  const lockPath = join(site, "kit.lock.json");
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  writeFileSync(join(site, "scripts/check-site.ts"), "old\n");
  lock.files["scripts/check-site.ts"] = "9a4d6a3ec5b5e6b1a2d6b0e3f1f3a0c7d0e9f1a5b2c3d4e5f60718293a4b5c6d";
  lock.files["scripts/gone.ts"] = "0";
  writeFileSync(join(site, "scripts/gone.ts"), "x\n");
  writeFileSync(lockPath, JSON.stringify(lock));
  const out = check(site).join("\n");
  assert.match(out, /website\/scripts\/check-site\.ts was edited in this repo/);
  lock.files["scripts/check-site.ts"] = execFileSync("shasum", ["-a", "256", join(site, "scripts/check-site.ts")], { encoding: "utf8" }).split(" ")[0];
  writeFileSync(lockPath, JSON.stringify(lock));
  const behind = check(site).join("\n");
  assert.match(behind, /website\/scripts\/check-site\.ts is older than the kit/);
  assert.match(behind, /website\/scripts\/gone\.ts is no longer in the kit\. Delete it\./);
});

test("a changed package script and a missing lock are drift", () => {
  const { site } = installed();
  const pkgPath = join(site, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  pkg.scripts.build = "astro build";
  writeFileSync(pkgPath, JSON.stringify(pkg));
  assert.match(check(site).join("\n"), /package\.json script build is not/);
  const bare = fresh();
  assert.match(check(bare.site)[0], /kit\.lock\.json is missing/);
});

test("a site's own verify steps outlive an install and an older kit's verify, and are not drift", () => {
  const verify = "bun run check:kit && bun run build && bun run check:out && bun run test";
  const { site } = fresh({ pkg: { name: "x", scripts: { "check:out": "node out.mjs", verify } } });
  const { code, log } = install(site);
  assert.equal(code, 0);
  const pkgPath = join(site, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  assert.equal(pkg.scripts.verify, SCRIPTS.verify + " && bun run check:out");
  assert.doesNotMatch(log.join("\n"), /dropped from verify/);
  assert.deepEqual(check(site), []);
  install(site);
  assert.equal(JSON.parse(readFileSync(pkgPath, "utf8")).scripts.verify, pkg.scripts.verify);
});

test("a verify that lost a kit step is drift even with a step of its own", () => {
  const { site } = installed();
  const pkgPath = join(site, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  pkg.scripts.verify = SCRIPTS.verify.replace(" && bun run test", "") + " && bun run check:out";
  writeFileSync(pkgPath, JSON.stringify(pkg));
  assert.match(check(site).join("\n"), /package\.json script verify is not/);
});

test("install names a verify step it cannot keep", () => {
  const { site } = fresh({ pkg: { name: "x", scripts: { verify: SCRIPTS.verify + " && node out.mjs" } } });
  assert.match(install(site).log.join("\n"), /^dropped from verify: node out\.mjs\./m);
  assert.equal(JSON.parse(readFileSync(join(site, "package.json"), "utf8")).scripts.verify, SCRIPTS.verify);
});

test("the kit's test config has every key of the example config", () => {
  const fixture = JSON.parse(readFileSync(join(SKILL, "assets/kit/tests/kit/site.config.json"), "utf8"));
  assert.deepEqual(Object.keys(fixture).sort(), Object.keys(example).sort());
});

test("the CLI exits 1 on drift and 0 on a clean site", () => {
  const { site } = installed();
  const cli = (...args) => spawnSync(process.execPath, [join(SKILL, "scripts/install.mjs"), ...args], { encoding: "utf8" });
  assert.equal(cli("--check", site).status, 0);
  appendFileSync(join(site, "scripts/build.mjs"), "\n");
  const bad = cli("--check", site);
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /FAIL: 1 drift problems/);
  assert.match(cli(site).stdout, /^copied \d+ kit files and 2 hooks/m);
  assert.equal(cli().status, 2);
});

test("the CLI runs when its path goes through a symlink", () => {
  const { site } = installed();
  const link = join(mkdtempSync(join(tmpdir(), "kit-link-")), "skill");
  symlinkSync(SKILL, link);
  const run = spawnSync(process.execPath, [join(link, "scripts/install.mjs"), "--check", site], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /PASS: the site matches the kit/);
});

test("CONFIG.md describes every key of the example config", () => {
  const text = readFileSync(join(SKILL, "CONFIG.md"), "utf8");
  const maps = new Set(["languages", "homeTypes", "analytics", "noindexPages", "rulesOff", "frontMatter.fields", "schema.required", "editorial.from", "editorial.referenceMatch"]);
  const names = (value, prefix = "") => Object.entries(value).flatMap(([key, v]) => {
    const name = prefix + key;
    return v !== null && typeof v === "object" && !Array.isArray(v) && !maps.has(name) ? names(v, name + ".") : [name];
  });
  const missing = names(example).filter((name) => !text.includes("`" + name + "`") && !(name.startsWith("messages.") && text.includes("`" + name.slice(9) + "`")));
  assert.deepEqual(missing, []);
});
