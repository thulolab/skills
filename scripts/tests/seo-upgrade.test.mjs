import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { AUDIT, commit, exportsIn, filesUnder, EARLIER_RELEASE, json, oldPack, oldProject, put, remove } from "./seo-old-project.mjs";
import { writeTitleTest } from "./seo-bundles.mjs";

const root = join(import.meta.dirname, "../.."), GROWTH = "skills/growth";
const NEVER = new Set(["lock", "lock.sqlite", "lock.sqlite-journal"]);
const made = [];
let pack, old, home, skill, bin;

const temp = (name) => { const dir = realpathSync(mkdtempSync(join(tmpdir(), name))); made.push(dir); return dir; };
const sha = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const snapshot = (...dirs) => Object.fromEntries(dirs.flatMap(filesUnder).filter((path) => !path.includes("/.git/") && !NEVER.has(path.split("/").at(-1))).map((path) => [path, sha(path)]));
const ok = (answer, code = 0) => assert.equal(answer.status, code, answer.stdout + answer.stderr);

function project(from = old) {
  const top = temp("seo-upgrade-test-"), site = join(top, "repo/website"), states = join(top, "state");
  cpSync(from.repo, join(top, "repo"), { recursive: true });
  cpSync(from.home, states, { recursive: true });
  const env = { PATH: bin, HOME: home, SCORECARD_HOME: states, SITE_CACHE: join(top, "cache") };
  const run = (script, ...args) => spawnSync(process.execPath, [join(skill, "scripts", script), ...args], { cwd: top, encoding: "utf8", env, maxBuffer: 1 << 28 });
  const certify = (command, ...args) => run("certify.mjs", command, "--site", site, ...args);
  return { top, repo: join(top, "repo"), aeo: join(top, "repo/aeo"), site, states, state: join(states, "example"), env, run, certify, record: () => json(join(site, "seo/assurance/upgrade.json")), files: () => snapshot(join(top, "repo"), states) };
}

const bare = () => {
  const top = temp("seo-upgrade-bare-"), site = join(top, "repo/website"), states = join(top, "state");
  mkdirSync(site, { recursive: true });
  mkdirSync(states);
  return project({ repo: join(top, "repo"), home: states });
};

before(async () => {
  pack = oldPack();
  old = await oldProject(pack);
  made.push(pack, old.repo, old.home);
  home = temp("seo-upgrade-home-");
  skill = join(home, ".agents/skills/thulolab-seo");
  bin = join(home, "bin");
  mkdirSync(bin);
  const find = (command, ...args) => execFileSync(command, args, { encoding: "utf8" }).trim();
  symlinkSync(find("python3", "-c", "import sys; print(sys.executable)"), join(bin, "python3"));
  symlinkSync(find("which", "git"), join(bin, "git"));
  symlinkSync(process.execPath, join(bin, "node"));
  for (const tool of ["dafny", "z3", "java", "dotnet"]) assert.equal(spawnSync(tool, ["--version"], { env: { PATH: bin } }).error?.code, "ENOENT");
  cpSync(join(pack, GROWTH, "thulolab-seo"), skill, { recursive: true });
  cpSync(join(root, GROWTH, "thulolab-seo"), skill, { recursive: true });
});
after(() => remove(...made));

test("a clean install starts clean and refuses work that was never certified", () => {
  const p = bare();
  const clean = temp("seo-upgrade-clean-"), own = join(clean, "thulolab-seo");
  cpSync(join(root, GROWTH, "thulolab-seo"), own, { recursive: true });
  const certify = (command, ...args) => spawnSync(process.execPath, [join(own, "scripts/certify.mjs"), command, "--site", p.site, ...args], { encoding: "utf8", env: p.env });
  ok(certify("doctor", "--domain", "example.test"));
  assert.deepEqual(filesUnder(p.site), []);
  ok(certify("migrate", "--domain", "example.test"));
  assert.deepEqual(p.record().legacy, []);
  const fresh = join(p.site, "seo/december");
  exportsIn(fresh);
  const list = spawnSync("python3", ["-B", join(own, "scripts/opportunities.py"), join(fresh, "Pages.csv"), join(fresh, "Dates.csv")], { encoding: "utf8", env: p.env }).stdout;
  put(join(fresh, "opportunities.json"), list.replace('"clicks": 2', '"clicks": 3'));
  ok(certify("check-all"), 3);
  const refused = certify("migrate", "--domain", "example.test");
  ok(refused, 3);
  assert.match(refused.stdout, /It was made after the upgrade, so it is not legacy/);
  assert.deepEqual(p.record().legacy, []);
  ok(certify("check-all"), 3);
  put(join(fresh, "opportunities.json"), list);
  ok(certify("migrate", "--domain", "example.test"));
  ok(certify("check-all"));
});

test("looking at an older project changes no file", () => {
  const p = project(), held = p.files();
  const seen = p.certify("doctor");
  ok(seen, 3);
  assert.match(seen.stdout, /not upgraded yet\. Records found then: before certificates/);
  assert.match(seen.stdout, /OPEN[^]*the website kit is older than this skill/);
  const planned = p.certify("migrate", "--dry-run");
  ok(planned, 3);
  assert.match(planned.stdout, /migrate would write \d+ files:[^]*Nothing was written\./);
  assert.deepEqual(p.files(), held);
});

test("an older project is upgraded whole, keeps its originals and stays as it is on a second run", () => {
  const p = project(), runs = filesUnder(join(p.state, "runs")), held = p.files(), kit = join(root, GROWTH, "thulolab-website/scripts/install.mjs");
  const config = join(p.site, "site.config.json");
  put(config, { ...json(config), crawlers: { training: "", blocked: [] } });
  ok(spawnSync(process.execPath, [kit, p.site], { encoding: "utf8", env: p.env }));
  const counted = join(p.site, "seo/content-baseline.json"), articles = filesUnder(join(p.site, "content")).map((path) => relative(p.site, path));
  put(counted, { "md.depth": Object.fromEntries(articles.map((path) => [path, 9])) });
  commit(p.repo, "an editorial baseline with counts");
  const unnamed = p.certify("migrate", "--dry-run");
  ok(unnamed, 3);
  assert.match(unnamed.stdout, /somebody has to accept the known faults by name/);
  const upgraded = p.certify("migrate", "--by", "the owner");
  ok(upgraded);

  const record = p.record(), state = json(join(p.state, "assurance/upgrade.json"));
  for (const [base, { upgrades }] of [[p.site, record], [p.state, state]]) for (const { path, before: was, after: now, kept } of upgrades[0].changed) {
    assert.equal(sha(join(base, path)), now, path);
    if (was !== null) assert.equal(sha(join(base, kept)), was, path);
  }
  for (const name of ["baseline", "content-baseline"]) ok(p.run("certify.mjs", "check", "--kind", "baseline", "--bundle", join(p.site, "seo/baselines", name)));
  const replaced = ["seo/baseline.json", "seo/page-groups.json"].map((name) => record.upgrades[0].changed.find(({ path }) => path === name));
  for (const { path, before: was } of replaced) assert.equal(was, held[join(p.site, path)], path);

  assert.deepEqual(filesUnder(join(p.state, "runs")), runs);
  for (const path of runs) assert.equal(sha(path), held[path]);
  assert.deepEqual(state.runs.order.slice(0, 2), ["20261201T080000Z-bbbbbb", "20261201T080000Z-aaaaaa"]);
  assert.deepEqual(state.runs.unknown, [["20261202T080000Z-cccccc", "20261202T080000Z-dddddd"]]);
  assert.match(upgraded.stdout, /UNKNOWN[^]*20261202T080000Z-cccccc, 20261202T080000Z-dddddd/);

  const ledger = json(join(p.state, "audits/2026-12-19.json"));
  assert.deepEqual(Object.values(ledger.calls).map(({ attempts: [{ charge, hold }] }) => [charge, hold]), [[250000, 500000], [123457, 500000], [null, 500000]]);
  assert.deepEqual(state.ledgers, [{ file: "2026-12-19.json", rounded: ["p02"], unknownBills: ["p03"] }]);

  const groups = json(join(p.site, "seo/page-groups.json"));
  assert.deepEqual([groups.approvals, groups.started.earlier, Object.values(groups.groups).map(({ frozen }) => frozen)], [[], { "/a/": "Ana said yes on 2026-12-10" }, [3]]);
  const book = readFileSync(join(p.site, "seo/baseline.json"), "utf8");
  assert.doesNotMatch(book, /"\*"/);
  assert.match(book, /"_adopted": \[\n {2}\{"by":"the owner"/);
  const named = json(counted);
  assert.equal(named._adopted[0].by, "the owner");
  assert.ok(Object.values(named["md.depth"]).flat().some((fault) => typeof fault === "string" && fault.includes("words")));
  assert.ok(Object.entries(named).filter(([rule]) => rule !== "_adopted").every(([, pages]) => Object.values(pages).every(Array.isArray)));

  assert.ok(existsSync(join(p.site, "seo/november/certificate.json")));
  assert.ok(existsSync(join(p.aeo, AUDIT, "certificate.json")));
  assert.deepEqual(record.legacy.map(({ path, output }) => [path, output]), [["seo/lost-exports", "opportunities.json"], ["../aeo", "report.md"], ["work/basil", "record.json"]]);
  for (const name of ["work/basil/record.json", "seo/lost-exports/opportunities.json", "content/later.md"]) assert.equal(sha(join(p.site, name)), held[join(p.site, name)]);

  const settled = p.files(), again = p.certify("migrate", "--by", "another name");
  ok(again);
  assert.match(again.stdout, /Nothing to change\./);
  assert.match(again.stdout, /UNKNOWN[^]*the bill of p03 is unknown/);
  assert.deepEqual(p.files(), settled);
  const swept = p.certify("check-all");
  ok(swept);
  assert.match(swept.stdout, /LEGACY, not certified: .*lost-exports/);
  for (const kind of ["opportunities", "answer-audit", "history"]) assert.match(swept.stdout, new RegExp(`CERTIFIED seo\\.${kind} `));

  const lost = join(p.site, "seo/lost-exports/opportunities.json");
  writeFileSync(lost, readFileSync(lost, "utf8").replace('"clicks": 2', '"clicks": 9'));
  const edited = p.certify("check-all");
  ok(edited, 3);
  assert.match(edited.stderr, /lost-exports/);
});

test("runs the older skill stored replay to the reports it printed", () => {
  const p = project();
  for (const was of old.reports) {
    const shown = p.run("scorecard.mjs", "replay", "--run", was.run, "--site", p.site, "--json"), now = JSON.parse(shown.stdout);
    for (const key of ["run", "clock", "scores", "tasks"]) assert.deepEqual(now[key], was[key], key);
  }
  ok(p.certify("migrate"), 3);
  const replayed = p.run("scorecard.mjs", "replay", "--run", "20261202T080000Z-dddddd", "--site", p.site, "--json");
  assert.equal(JSON.parse(replayed.stdout).run, "20261202T080000Z-dddddd");
});

test("an older audit without facts.json is named with the line to write", () => {
  const p = project();
  rmSync(join(p.aeo, AUDIT, "facts.json"));
  const told = p.certify("migrate", "--by", "the owner", "--dry-run");
  assert.match(told.stdout, /facts\.json is missing\. Write the claims you checked\. When you checked none, write \{"version":1,"assertions":\[\]\}/);
  assert.ok(!existsSync(join(p.aeo, AUDIT, "certificate.json")));
});

test("the record is written once, so losing it does not make new work legacy", () => {
  const p = project();
  ok(p.certify("migrate"), 3);
  commit(p.repo, "upgraded");
  rmSync(join(p.site, "seo/assurance/upgrade.json"));
  const refused = p.certify("migrate");
  ok(refused, 1);
  assert.match(refused.stderr, /existed at commit [0-9a-f]+\. It is written once/);
});

test("a certificate of an earlier release is issued again only when every input is here and passes", () => {
  const first = oldPack(EARLIER_RELEASE), p = bare(), seo = join(first, GROWTH, "thulolab-seo/scripts");
  made.push(first);
  for (const name of ["whole", "lost", "edited", "wrong"]) {
    const dir = join(p.site, "seo", name);
    exportsIn(dir);
    put(join(dir, "opportunities.json"), spawnSync("python3", ["-B", join(seo, "opportunities.py"), join(dir, "Pages.csv"), join(dir, "Dates.csv")], { encoding: "utf8" }).stdout);
    ok(spawnSync(process.execPath, [join(seo, "certify.mjs"), "issue", "--kind", "opportunities", "--bundle", dir, "--site", "example.test", "--run", name, "--as-of", "2026-12-05"], { encoding: "utf8" }));
  }
  const title = join(p.site, "seo/title"), plan = writeTitleTest(title, { url: "https://example.test/plan", scripts: seo, site: "example.test" });
  ok(plan.certifyList());
  ok(spawnSync(process.execPath, [join(seo, "certify.mjs"), "issue", "--kind", "experiment", "--bundle", title, "--site", "example.test", "--run", "title"], { encoding: "utf8" }));
  const at = (...path) => join(p.site, "seo", ...path), change = (path, from, to) => writeFileSync(path, readFileSync(path, "utf8").replace(from, to));
  rmSync(at("lost/Pages.csv"));
  change(at("edited/Pages.csv"), "b/,2", "b/,3");
  change(at("wrong/opportunities.json"), '"clicks": 2', '"clicks": 3');
  const forged = json(at("wrong/certificate.json"));
  put(at("wrong/certificate.json"), { ...forged, output: { ...forged.output, digest: sha(at("wrong/opportunities.json")) } });
  const was = json(at("whole/certificate.json")), held = p.files();
  const upgraded = p.certify("migrate", "--domain", "example.test");
  ok(upgraded, 3);
  const now = json(at("whole/certificate.json"));
  assert.notEqual(now.checker.digest, was.checker.digest);
  assert.deepEqual([now.site, now.run, now.asOf, now.output], [was.site, was.run, was.asOf, was.output]);
  assert.deepEqual(p.record().legacy.map(({ path }) => path), ["seo/lost", "seo/wrong"]);
  assert.match(upgraded.stdout, /OPEN[^]*edited\/certificate\.json[^]*Pages\.csv changed after the certificate was issued/);
  for (const path of ["lost", "edited", "wrong"].map((name) => at(name, "certificate.json"))) assert.equal(sha(path), held[path]);
  const swept = p.certify("check-all");
  ok(swept, 1);
  assert.match(swept.stdout, /CERTIFIED seo\.experiment for example\.test, run title/);
  assert.equal(swept.stdout.match(/^LEGACY/gm).length, 2);
  assert.match(swept.stderr, /edited/);
});

test("a ledger nobody can read stays as it is, and a newer one is refused", () => {
  const p = project(), path = join(p.state, "audits/2026-12-19.json"), ledger = json(path);
  ledger.calls.p01.attempts[0].usd = -1;
  put(path, ledger);
  put(join(p.state, "audits/2027-02-01.json"), { version: 3, calls: {} });
  const held = p.files(), upgraded = p.certify("migrate");
  ok(upgraded, 4);
  assert.match(upgraded.stdout, /2026-12-19\.json\n {4}holds an amount nobody can read/);
  assert.match(upgraded.stdout, /UNSUPPORTED[^]*ledger version 3/);
  for (const name of ["2026-12-19", "2027-02-01"]) assert.equal(sha(join(p.state, `audits/${name}.json`)), held[join(p.state, `audits/${name}.json`)]);
});

test("a damaged copy of the skill decides nothing", () => {
  const p = project(), broken = join(p.top, "broken");
  cpSync(skill, broken, { recursive: true });
  writeFileSync(join(broken, "scripts/assurance/reading.py"), "\n", { flag: "a" });
  const held = p.files(), refused = spawnSync(process.execPath, [join(broken, "scripts/certify.mjs"), "migrate", "--site", p.site], { encoding: "utf8", env: p.env });
  ok(refused, 4);
  assert.match(refused.stderr, /damaged or half installed, so nothing was decided/);
  const now = p.files();
  for (const path of Object.keys(held)) if (!relative(broken, path).startsWith("..")) continue; else assert.equal(now[path], held[path], path);
  assert.equal(existsSync(join(p.site, "seo/assurance")), false);
});

const KILLER = `import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
let left = Number(process.env.STOP_AT);
for (const name of ["mkdirSync", "openSync", "writeFileSync", "renameSync", "rmSync"]) {
  const real = fs[name];
  fs[name] = (path, ...rest) => {
    if (String(path).startsWith(process.env.STOP_IN) && (left -= 1) === 0) process.kill(process.pid, "SIGKILL");
    return real(path, ...rest);
  };
}
syncBuiltinESMExports();
`;

test("an upgrade stopped at any step leaves whole files and finishes on the next run", () => {
  const from = bare();
  exportsIn(join(from.site, "seo/november"));
  put(join(from.site, "seo/november/opportunities.json"), readFileSync(join(old.site, "seo/november/opportunities.json"), "utf8"));
  put(join(from.site, "seo/scorecard.config.json"), json(join(old.site, "seo/scorecard.config.json")));
  put(join(from.state, "audits/2026-12-19.json"), json(join(old.state, "audits/2026-12-19.json")));
  const killer = join(from.top, "killer.mjs");
  writeFileSync(killer, KILLER);
  const whole = project({ repo: from.repo, home: from.states });
  ok(whole.certify("migrate"));
  const local = (p, files) => Object.fromEntries(Object.entries(files).map(([path, digest]) => [relative(p.top, path), path.endsWith("/upgrade.json") ? { ...json(path), at: null } : digest]));
  const start = local(from, from.files()), end = local(whole, whole.files());
  const midway = { none: 0, journal: 0 };
  let stops = 0;
  for (let at = 1; ; at += 1) {
    const p = project({ repo: from.repo, home: from.states });
    const killed = spawnSync(process.execPath, ["--import", killer, join(skill, "scripts/assurance/upgrade.mjs"), "migrate", "--site", p.site], { encoding: "utf8", env: { ...p.env, STOP_AT: String(at), STOP_IN: p.top } });
    if (killed.signal !== "SIGKILL") { ok(killed); break; }
    stops += 1;
    const files = local(p, p.files()), stopped = existsSync(join(p.state, "upgrade/journal.json"));
    const live = Object.entries(files).filter(([path]) => !path.includes("/upgrade/") && !path.includes(".partial-") && !path.includes("/originals/"));
    for (const [path, digest] of live) assert.ok([start[path], end[path]].some((known) => isDeepStrictEqual(known, digest)), `stop ${at}: ${path} is neither old nor new`);
    for (const path of Object.keys(start)) assert.ok(path in files, `stop ${at}: ${path} is gone`);
    midway[stopped ? "journal" : "none"] += 1;
    if (stopped) ok(p.certify("doctor"), 3);
    ok(p.certify("migrate"));
    const healed = Object.fromEntries(Object.entries(local(p, p.files())).filter(([path]) => !path.includes(".partial-")));
    assert.deepEqual(healed, end, `stop ${at}`);
  }
  assert.ok(stops > 20 && midway.none && midway.journal, JSON.stringify({ stops, midway }));
});

test("a file that changes while the upgrade is stopped is not overwritten", () => {
  const p = project(), killer = join(p.top, "killer.mjs"), path = join(p.state, "audits/2026-12-19.json"), original = readFileSync(path);
  writeFileSync(killer, KILLER.replace('String(path).startsWith(process.env.STOP_IN)', 'name === "writeFileSync" ? false : String(path).startsWith(process.env.STOP_IN) && fs.existsSync(process.env.STOP_IN + "/state/example/upgrade/journal.json")'));
  const killed = spawnSync(process.execPath, ["--import", killer, join(skill, "scripts/assurance/upgrade.mjs"), "migrate", "--site", p.site], { encoding: "utf8", env: { ...p.env, STOP_AT: "1", STOP_IN: p.top } });
  assert.equal(killed.signal, "SIGKILL");
  ok(p.certify("check-all"), 3);
  writeFileSync(path, '{"version":1,"calls":{}}');
  const refused = p.certify("migrate");
  ok(refused, 1);
  assert.match(refused.stderr, /changed while the upgrade was stopped[^]*2026-12-19\.json/);
  assert.equal(readFileSync(path, "utf8"), '{"version":1,"calls":{}}');
  writeFileSync(path, original);
  ok(p.certify("migrate"), 3);
});

test("an upgrade waits for a scorecard that is running", async () => {
  const p = project(), { lock } = await import(join(skill, "scripts/scorecard/lock.mjs")), held = lock(p.state);
  assert.equal(held.ok, true);
  try {
    const before = p.files(), refused = p.certify("migrate");
    ok(refused, 1);
    assert.match(refused.stderr, /Another process is writing/);
    assert.deepEqual(p.files(), before);
  } finally { held.release(); }
});
