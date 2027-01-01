import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { folder, WEB } from "./with-config.mjs";

const CONFIG = JSON.parse(readFileSync(join(import.meta.dirname, "site.config.json"), "utf8"));
const post = (published) => "---\ntitle: T\npath: /" + published + "/\npublished: " + published + "\n---\nBody\n";
const step = (name, broken) => 'import { appendFileSync } from "node:fs"; appendFileSync("steps.txt", "' + name + ' " + [process.env.SITE_TODAY ?? "today", ...process.argv.slice(2).filter((flag) => flag === "--write-urls")].join(" ") + "\\n"); process.exit(' + broken + " ? 1 : 0);\n";

function site(dates, { reviews, build = "false", check = "false" } = {}) {
  const root = folder(Object.fromEntries(dates.map((day, i) => ["content/a" + i + ".md", post(day)])));
  cpSync(join(WEB, "site"), join(root, "site"), { recursive: true });
  mkdirSync(join(root, "scripts/lib"), { recursive: true });
  for (const name of ["lib/node-version.mjs", "verify-release.mjs", "last-release.ts"]) cpSync(join(WEB, "scripts", name), join(root, "scripts", name));
  writeFileSync(join(root, "scripts/build.mjs"), step("build", build));
  writeFileSync(join(root, "scripts/check-seo.ts"), step("check", check));
  writeFileSync(join(root, "site.config.json"), JSON.stringify({ ...CONFIG, release: reviews ?? CONFIG.release }));
  return root;
}
const { SITE_CONFIG_FILE, ...env } = process.env;
const run = (root, script, more = {}, ...args) => {
  const answer = spawnSync(process.execPath, [join(root, "scripts", script), ...args], { cwd: root, encoding: "utf8", env: { ...env, ...more } });
  return { code: answer.status, day: answer.stdout.trim(), out: answer.stdout + answer.stderr, steps: existsSync(join(root, "steps.txt")) ? readFileSync(join(root, "steps.txt"), "utf8").trim().split("\n") : [] };
};

test("a date that cannot be read fails the release check instead of reading as nothing waiting", () => {
  const missing = run(site(["2099-01-01"], { reviews: { reviews: "seo/reviews.json", reviewedFrom: "2027-01-01" } }), "verify-release.mjs");
  assert.notEqual(missing.code, 0);
  assert.match(missing.out, /seo\/reviews\.json does not exist/);
  const impossible = run(site(["2099-02-30"]), "verify-release.mjs");
  assert.notEqual(impossible.code, 0);
  assert.match(impossible.out, /a0\.md: published 2099-02-30 is not a real day/);
});

test("a queued article does not hide the dated ones behind it", () => {
  const root = site(["2099-01-01", "queue", "2098-05-05", "2020-01-01"]);
  assert.equal(run(root, "last-release.ts").day, "2099-01-01");
  const checked = run(root, "verify-release.mjs");
  assert.equal(checked.code, 0, checked.out);
  assert.deepEqual(checked.steps, ["build 2099-01-01", "check 2099-01-01", "build today"]);
});

test("nothing waiting is said only when every date was read, on the clock the build uses", () => {
  const root = site(["2020-01-01", "queue"]);
  const quiet = run(root, "verify-release.mjs");
  assert.equal(quiet.code, 0);
  assert.match(quiet.out, /No article is waiting/);
  assert.match(run(site(["2020-01-02"]), "verify-release.mjs", { SITE_TODAY: "2020-01-01" }).out, /stands on 2020-01-02 passes/);
  assert.notEqual(run(root, "verify-release.mjs", { SITE_TODAY: "2020-02-30" }).code, 0);
});

test("the verdict says whether the site asks for a review", () => {
  const none = /asks for no review: release\.reviews is empty/;
  for (const dates of [["2099-01-01"], ["2020-01-01"]]) assert.match(run(site(dates), "verify-release.mjs").out, none);
  assert.match(run(site(["2099-01-01"]), "last-release.ts").out, none);
  const asked = site(["2026-01-01"], { reviews: { reviews: "reviews.json", reviewedFrom: "2027-01-01" } });
  writeFileSync(join(asked, "reviews.json"), "{}");
  const said = run(asked, "verify-release.mjs").out;
  assert.doesNotMatch(said, none);
  assert.match(said, /Articles dated from 2027-01-01 on need a review/);
});

test("--record writes the addresses of the release day before it checks that day, and nothing else does", () => {
  const recorded = run(site(["2099-01-01"]), "verify-release.mjs", {}, "--record");
  assert.equal(recorded.code, 0, recorded.out);
  assert.deepEqual(recorded.steps, ["build 2099-01-01", "check 2099-01-01 --write-urls", "check 2099-01-01", "build today"]);
  assert.match(run(site(["2099-01-01"], { check: "true" }), "verify-release.mjs").out, /verify-release\.mjs --record/);
  const mistyped = run(site(["2099-01-01"]), "verify-release.mjs", {}, "--recrod");
  assert.equal(mistyped.code, 2);
  assert.deepEqual(mistyped.steps, []);
});

test("a failed check or a failed build on the release day fails", () => {
  const onTheDay = 'process.env.SITE_TODAY === "2099-01-01"';
  assert.equal(run(site(["2099-01-01"], { check: "true" }), "verify-release.mjs").code, 1);
  assert.equal(run(site(["2099-01-01"], { build: onTheDay }), "verify-release.mjs").code, 1);
  assert.equal(run(site(["2099-01-01"], { build: "!(" + onTheDay + ")" }), "verify-release.mjs").code, 1);
});
