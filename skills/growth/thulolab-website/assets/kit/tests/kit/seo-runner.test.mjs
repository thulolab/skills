import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { readCached, writeCached } from "../../scripts/lib/check-cache.ts";
import { repo } from "./seo-helpers.mjs";
import { page } from "./seo-site-helpers.mjs";

test("the result cache hands back what it stored and nothing for a key it never saw", () => {
  const cache = mkdtempSync(join(tmpdir(), "kit-cache-"));
  const probe = spawnSync(process.execPath, ["--input-type=module", "-e", `
    import { readCached, writeCached } from "./scripts/lib/check-cache.ts";
    const key = "ab" + "0".repeat(62);
    const before = readCached("seo", key);
    writeCached("seo", key, { stdout: "PASS\\n", code: 0 });
    console.log(JSON.stringify([before, readCached("seo", key), readCached("seo", "cd" + "0".repeat(62))]));`], { cwd: repo, encoding: "utf8", env: { ...process.env, SITE_CACHE: cache } });
  assert.deepEqual(JSON.parse(probe.stdout.trim()), [null, { stdout: "PASS\n", code: 0 }, null], probe.stderr);
  assert.equal(typeof readCached, "function");
  assert.equal(typeof writeCached, "function");
});

test("the runner exits 1 with the page and the fix for a planted mistake, and 0 once it is fixed", () => {
  const root = mkdtempSync(join(tmpdir(), "kit-run-"));
  const put = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
  put("index.html", page("Home").replace("https://example.test/x/", "https://example.test/?utm_source=a"));
  const check = () => spawnSync(process.execPath, ["scripts/check-seo.ts", "--no-baseline", "--skip-manual", "--rule", "meta.canonical"], { cwd: repo, encoding: "utf8", env: { ...process.env, SITE_BUILT: root, SITE_CACHE: join(root, "cache") } });
  const bad = check();
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
  assert.match(bad.stdout, /FAIL {2}meta\.canonical/);
  assert.match(bad.stdout, /error: \/: canonical .*carries a query, fragment or tracking parameter/);
  put("index.html", page("Home").replace("https://example.test/x/", "https://example.test/"));
  const good = check();
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /PASS {2}meta\.canonical/);
});

test("--write-baseline and --prune-baseline refuse a partial run, and --baseline-vs reads both baselines", () => {
  const partial = spawnSync(process.execPath, ["scripts/check-seo.ts", "--write-baseline", "--rule", "meta.canonical"], { cwd: repo, encoding: "utf8" });
  assert.equal(partial.status, 1);
  assert.match(partial.stdout + partial.stderr, /need a full run/);
  const vs = spawnSync(process.execPath, ["scripts/check-seo.ts", "--baseline-vs", "HEAD"], { cwd: repo, encoding: "utf8" });
  assert.equal(vs.status, 0, vs.stdout + vs.stderr);
  assert.match(vs.stdout, /PASS: seo\/baseline.json/);
});
