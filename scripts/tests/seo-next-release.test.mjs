import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, realpathSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { AUDIT, filesUnder, json, oldPack, oldProject, put, remove } from "./seo-old-project.mjs";
import { change, source } from "./seo-bundles.mjs";
import { save } from "./seo-keyword-bundles.mjs";
import { certifiedSources, DAY, june, reportFolder, SITE, tool } from "./seo-report-fixture.mjs";

const made = [];
let old;
before(async () => {
  const pack = oldPack();
  old = await oldProject(pack);
  made.push(pack, old.repo, old.home);
});
after(() => remove(...made));

for (const place of ["beside the site", "in the site"]) test(`every certificate of an upgraded project, with its answer audits ${place}, is renewed after the next release`, () => {
  const top = realpathSync(mkdtempSync(join(tmpdir(), "seo-next-release-"))), repo = join(top, "repo"), site = join(repo, "website"), states = join(top, "state");
  made.push(top);
  cpSync(old.repo, repo, { recursive: true });
  cpSync(old.home, states, { recursive: true });
  if (place === "in the site") {
    renameSync(join(repo, "aeo"), join(site, "aeo"));
    change(join(site, "seo/scorecard.config.json"), (config) => { config.answers.dir = "aeo"; });
  }
  const run = (...args) => spawnSync(process.execPath, [join(source, "certify.mjs"), ...args], { encoding: "utf8", env: { ...process.env, SCORECARD_HOME: states, SITE_CACHE: join(top, "cache") }, maxBuffer: 1 << 28 });
  const migrate = () => { const answer = run("migrate", "--site", site); assert.equal(answer.status, 3, answer.stdout + answer.stderr); return answer.stdout; };
  const waits = (told) => told.split("\n\n").find((part) => /^\d+ OPEN/.test(part));
  const first = migrate(), sealed = [repo, states].flatMap(filesUnder).filter((path) => basename(path) === "certificate.json" && !path.includes("/originals/"));
  assert.deepEqual([...new Set(sealed.map((path) => json(path).kind))].sort(), ["seo.answer-audit", "seo.history", "seo.opportunities"]);
  assert.ok(sealed.some((path) => path.includes(AUDIT)));
  const held = Object.fromEntries(sealed.map((path) => [path, json(path)]));
  for (const path of sealed) put(path, { ...held[path], checker: { ...held[path].checker, digest: "0".repeat(64) } });
  const told = migrate();
  assert.equal(waits(told), waits(first), "only the kit waits, as before");
  for (const path of sealed) {
    assert.deepEqual(json(path), held[path]);
    const checked = run("check", "--bundle", dirname(path));
    assert.equal(checked.status, 0, checked.stderr);
  }
  assert.match(migrate(), /Nothing to change\./);
});

test("a run an older copy stored after the upgrade waits until the list of runs holds it", () => {
  const top = realpathSync(mkdtempSync(join(tmpdir(), "seo-late-run-"))), site = join(top, "repo/website"), states = join(top, "state"), runs = join(states, "example/runs");
  made.push(top);
  cpSync(old.repo, join(top, "repo"), { recursive: true });
  cpSync(old.home, states, { recursive: true });
  const run = (script, ...args) => { const answer = spawnSync(process.execPath, [join(source, script), ...args, "--site", site], { encoding: "utf8", env: { ...process.env, SCORECARD_HOME: states, SITE_CACHE: join(top, "cache") }, maxBuffer: 1 << 28 }); return answer.stdout + answer.stderr; };
  const late = readdirSync(runs).filter((name) => name.endsWith(".json.gz")).sort().at(-1), id = late.slice(0, -".json.gz".length), part = (told, name) => told.split("\n\n").find((one) => new RegExp(`^\\d+ ${name}`).test(one)) ?? "";
  renameSync(join(runs, late), join(top, late));
  run("certify.mjs", "migrate");
  renameSync(join(top, late), join(runs, late));
  assert.match(part(run("certify.mjs", "doctor"), "OPEN"), new RegExp(`an older copy of the skill stored ${id} after the upgrade\\. Update that copy`));
  rmSync(join(states, "example/history.json"));
  assert.match(run("scorecard.mjs", "rebuild"), /was rebuilt from/);
  const told = run("certify.mjs", "doctor");
  assert.doesNotMatch(part(told, "OPEN"), new RegExp(id));
  assert.match(part(told, "UNKNOWN"), new RegExp(`${id} after the upgrade, and the list of runs holds them now`));
});

test("one upgrade renews what a report and a page record rest on before the report and the page record", async (t) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "seo-rests-"))), states = realpathSync(mkdtempSync(join(tmpdir(), "seo-rests-state-")));
  made.push(root, states);
  const bundle = reportFolder(root, "2026/q4/december/for-the-owner"), from = await certifiedSources(root, t);
  save(join(bundle, "owner-report.json"), june(bundle, from));
  const written = tool("write", "--bundle", bundle, "--site", SITE, "--as-of", DAY);
  assert.equal(written.status, 0, written.stderr);
  const sealed = filesUnder(root).filter((path) => basename(path) === "certificate.json"), run = (...args) => spawnSync(process.execPath, [join(source, "certify.mjs"), ...args], { encoding: "utf8", env: { ...process.env, SCORECARD_HOME: states }, maxBuffer: 1 << 28 });
  assert.ok(new Set(sealed.map((path) => json(path).kind)).size >= 12);
  for (const path of sealed) change(path, (one) => { one.checker.digest = "0".repeat(64); });
  const told = run("migrate", "--site", root, "--domain", SITE);
  for (const path of sealed) {
    const checked = run("check", "--bundle", dirname(path));
    assert.equal(checked.status, 0, `${path}\n${checked.stderr}\n${told.stdout}`);
  }
  assert.deepEqual(json(join(root, "seo/assurance/upgrade.json")).legacy.filter(({ path }) => sealed.some((one) => one === join(root, path, "certificate.json"))), []);
  assert.match(run("migrate", "--site", root, "--domain", SITE).stdout, /Nothing to change\./);
});

test("no run is lost when the older list of runs is put back beside the newer certificate", () => {
  const top = realpathSync(mkdtempSync(join(tmpdir(), "seo-way-back-"))), site = join(top, "repo/website"), states = join(top, "state"), state = join(states, "example");
  made.push(top);
  cpSync(old.repo, join(top, "repo"), { recursive: true });
  cpSync(old.home, states, { recursive: true });
  const run = (...args) => spawnSync(process.execPath, [join(source, "certify.mjs"), ...args, "--site", site], { encoding: "utf8", env: { ...process.env, SCORECARD_HOME: states, SITE_CACHE: join(top, "cache") }, maxBuffer: 1 << 28 });
  assert.equal(run("migrate").status, 3);
  const runs = readdirSync(join(state, "runs")).sort(), { kept } = json(join(state, "assurance/upgrade.json")).upgrades[0].changed.find(({ path }) => path === "history.json");
  cpSync(join(state, kept), join(state, "history.json"));
  for (const command of [["doctor"], ["migrate", "--dry-run"], ["migrate"], ["migrate"]]) {
    const answer = run(...command);
    assert.equal(answer.status, 3, answer.stdout + answer.stderr);
    assert.deepEqual(readdirSync(join(state, "runs")).sort(), runs, command.join(" "));
  }
  const checked = spawnSync(process.execPath, [join(source, "certify.mjs"), "check", "--bundle", state], { encoding: "utf8" });
  assert.equal(checked.status, 0, checked.stderr);
});

test("a ledger an older copy left after the upgrade is converted once, an empty one waits, and originals without their list stop the upgrade", () => {
  const top = realpathSync(mkdtempSync(join(tmpdir(), "seo-late-ledger-"))), site = join(top, "repo/website"), states = join(top, "state"), audits = join(states, "example/audits");
  made.push(top);
  cpSync(old.repo, join(top, "repo"), { recursive: true });
  cpSync(old.home, states, { recursive: true });
  const run = (...args) => spawnSync(process.execPath, [join(source, "certify.mjs"), ...args, "--site", site], { encoding: "utf8", env: { ...process.env, SCORECARD_HOME: states, SITE_CACHE: join(top, "cache") }, maxBuffer: 1 << 28 });
  assert.equal(run("migrate").status, 3);
  const [book] = readdirSync(join(old.home, "example/audits")).filter((name) => name.endsWith(".json")), late = join(audits, "2026-12-26.json");
  cpSync(join(old.home, "example/audits", book), late);
  assert.equal(json(late).version, 1);
  assert.match(run("migrate").stdout, /amounts become whole millionths/);
  assert.equal(json(late).version, 2);
  assert.deepEqual(json(late).calls, json(join(audits, book)).calls);
  assert.match(run("migrate").stdout, /Nothing to change\./);
  put(late, null);
  const empty = run("doctor");
  assert.equal(empty.status, 3, empty.stderr);
  assert.match(empty.stdout, /2026-12-26\.json\n +it holds nothing/);
  rmSync(late);
  for (const list of [join(site, "seo/assurance/upgrade.json"), join(states, "example/assurance/upgrade.json")]) rmSync(list);
  const held = [site, states].flatMap(filesUnder), refused = run("migrate");
  assert.equal(refused.status, 1, refused.stdout + refused.stderr);
  assert.match(refused.stderr, /upgrade\.json is gone\. The folder originals\/ beside it shows that an upgrade wrote it/);
  assert.deepEqual([site, states].flatMap(filesUnder), held);
});
