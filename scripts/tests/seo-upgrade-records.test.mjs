import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exportsIn, filesUnder, json, put, remove } from "./seo-old-project.mjs";
import { certifierOn, change, source } from "./seo-bundles.mjs";
import { decisions, evidence, quote, save, writeKeywords } from "./seo-keyword-bundles.mjs";

const made = [];
after(() => remove(...made));
const ok = (answer, code = 0) => assert.equal(answer.status, code, answer.stdout + answer.stderr);

function project() {
  const top = realpathSync(mkdtempSync(join(tmpdir(), "seo-two-records-"))), site = join(top, "site"), env = { ...process.env, SCORECARD_HOME: join(top, "state") };
  made.push(top);
  mkdirSync(site);
  const state = join(top, "state", `site-${createHash("sha256").update(site).digest("hex").slice(0, 12)}`);
  const certify = (command, ...more) => spawnSync(process.execPath, [join(source, "certify.mjs"), command, "--site", site, ...(command === "check-all" ? [] : ["--domain", "example.test"]), ...more], { encoding: "utf8", env });
  const ledger = () => put(join(state, "audits/2026-12-19.json"), { version: 2, calls: {} });
  const list = (dir, clicks = 2) => {
    exportsIn(dir);
    const { stdout } = spawnSync("python3", ["-B", join(source, "opportunities.py"), join(dir, "Pages.csv"), join(dir, "Dates.csv")], { encoding: "utf8" });
    put(join(dir, "opportunities.json"), stdout.replace('"clicks": 2', `"clicks": ${clicks}`));
  };
  return { site, state, certify, ledger, list, record: (root) => json(join(root, root === site ? "seo/assurance" : "assurance", "upgrade.json")) };
}

const upgraded = () => {
  const p = project();
  p.ledger();
  p.list(join(p.state, "reports/one"), 3);
  p.list(join(p.site, "seo/one"), 3);
  ok(p.certify("migrate"));
  for (const root of [p.site, p.state]) assert.equal(p.record(root).legacy.length, 1);
  ok(p.certify("check-all"));
  return p;
};

test("a record that is gone while the other is there stops the upgrade, and nothing new becomes legacy", () => {
  const p = upgraded(), roots = { site: [p.site, join(p.site, "seo/assurance")], state: [p.state, join(p.state, "assurance")] };
  for (const [name, [root, place]] of Object.entries(roots)) {
    renameSync(place, join(p.site, "..", "held"));
    p.list(join(root, name === "site" ? "seo/two" : "reports/two"), 4);
    const held = filesUnder(root);
    for (const command of ["doctor", "migrate"]) {
      const refused = p.certify(command);
      ok(refused, 1);
      assert.ok(refused.stderr.includes(`${place}/upgrade.json is gone. `), refused.stderr);
      assert.match(refused.stderr, name === "site" ? /Restore it from git or a backup/ : /Restore it from a backup of that folder\. Without one, move the folder away/);
    }
    assert.deepEqual(filesUnder(root).filter((path) => !/\/lock/.test(path)), held.filter((path) => !/\/lock/.test(path)));
    ok(p.certify("check-all"), 3);
    renameSync(join(p.site, "..", "held"), place);
    const restored = p.certify("migrate");
    ok(restored, 3);
    assert.match(restored.stdout, /two\/opportunities\.json\n.*It was made after the upgrade, so it is not legacy/);
    rmSync(join(root, name === "site" ? "seo/two" : "reports/two"), { recursive: true });
    ok(p.certify("migrate"));
  }
});

test("a state folder that came into use after the upgrade gets an empty list", () => {
  const p = project();
  ok(p.certify("migrate"));
  p.ledger();
  p.list(join(p.state, "reports/one"), 3);
  const late = p.certify("migrate");
  ok(late, 3);
  assert.match(late.stdout, /OPEN[^]*reports\/one\/opportunities\.json\n.*It was made after the upgrade, so it is not legacy/);
  assert.deepEqual(p.record(p.state).legacy, []);
  ok(p.certify("check-all"), 3);
});

test("a state folder brought back without its record is known by the day in the name of a run", () => {
  const p = project();
  ok(p.certify("migrate"));
  put(join(p.state, "runs/20261201T080000Z.json"), {});
  const refused = p.certify("migrate");
  ok(refused, 1);
  assert.match(refused.stderr, /runs\/20261201T080000Z\.json is older than the upgrade of/);
  rmSync(join(p.state, "runs"), { recursive: true });
  p.ledger();
  const old = join(p.state, "audits/2026-12-19.json");
  utimesSync(old, 1, 1);
  ok(p.certify("migrate"), 1);
  assert.equal(existsSync(join(p.state, "assurance")), false);
});

const ask = { reserved: 0.5, attempts: [{ hold: 0.5, usd: null, ok: false, outcome: "interrupted", startedAt: "2026-12-19T08:00:00.000Z", finishedAt: null }] };

test("a second machine with a state nobody upgraded is upgraded too, and its paid asks stay held", () => {
  const p = project(), book = join(p.state, "audits/2026-12-19.json");
  ok(p.certify("migrate"));
  put(book, { version: 1, calls: { "claude/p03": ask } });
  utimesSync(book, 1, 1);
  p.list(join(p.state, "reports/one"), 3);
  const done = p.certify("migrate");
  ok(done, 3);
  assert.equal(json(book).version, 2);
  assert.equal(json(book).calls["claude/p03"].attempts[0].hold, 500000);
  assert.deepEqual(p.record(p.state).legacy, [], "a later record calls nothing legacy");
  renameSync(join(p.state, "assurance"), join(p.site, "..", "held"));
  utimesSync(book, 1, 1);
  const lost = p.certify("migrate");
  ok(lost, 1);
  assert.match(lost.stderr, /move the folder away[^]*The paid asks go with it, so the budget would count from nothing: set no paid budget in the site until the newest of them is more than 28 days old\./);
});

const daysAgo = (days) => { const at = new Date(); at.setDate(at.getDate() - days); return [at.getFullYear(), at.getMonth() + 1, at.getDate()].map((part) => String(part).padStart(2, "0")).join("-"); };

test("a quote whose yes ran out is renewed after an update, and nothing else can use that way", () => {
  const p = project(), dir = join(p.site, "seo/quotes/one"), path = join(dir, "certificate.json"), day = daysAgo(40);
  ok(p.certify("migrate"));
  save(join(dir, "quote.json"), quote((one) => { one.price.readOn = one.approval.on = day; }));
  const named = ["--kind", "quote", "--bundle", dir, "--site", "example.test", "--run", "r"];
  const now = (...more) => spawnSync(process.execPath, [join(source, "certify.mjs"), "issue", ...named, "--as-of", day, ...more], { encoding: "utf8" });
  const bare = now("--renew");
  ok(bare, 3);
  assert.match(bare.stderr, /FAIL certificate/);
  ok(certifierOn(day)("issue", ...named));
  const first = json(path);
  change(path, (one) => { one.checker.digest = "0".repeat(64); });
  ok(p.certify("check-all"), 3);
  const again = now();
  ok(again, 1);
  assert.match(again.stderr, /FAIL SEO-QTE-004/, "a new issue is judged by today");
  const done = p.certify("migrate");
  ok(done);
  assert.deepEqual(json(path), first, "the same certificate, by the checker of today");
  ok(p.certify("check-all"));
  ok(now("--renew", "--run", "other"), 3);
  change(join(dir, "quote.json"), (one) => { one.total -= 1; });
  const edited = now("--renew");
  assert.notEqual(edited.status, 0);
  change(join(dir, "quote.json"), (one) => { one.total += 1; one.approval.by = "somebody else"; });
  const moved = now("--renew");
  ok(moved, 3);
  assert.match(moved.stderr, /quote\.json changed after the certificate was issued, so it cannot be renewed/);
});

test("a state with a file that holds nothing or with an assurance folder is never taken for an old one", () => {
  for (const [name, edit] of Object.entries({
    "an empty list of runs": (p) => put(join(p.state, "history.json"), null),
    "an empty ledger": (p) => put(join(p.state, "audits/2026-12-20.json"), null),
    "kept originals": (p) => put(join(p.state, "assurance/originals/a-history.json"), {}),
  })) {
    const p = project(), book = join(p.state, "audits/2026-12-19.json");
    ok(p.certify("migrate"));
    put(book, { version: 1, calls: {} });
    utimesSync(book, 1, 1);
    edit(p);
    const refused = p.certify("migrate");
    assert.equal(refused.status, 1, name + refused.stdout + refused.stderr);
    assert.match(refused.stderr, /upgrade\.json is gone\./, name);
  }
});

const twice = (one) => { one.approval.total = one.total * 2; for (const limit of ["calls", "requests"]) if (limit in one.approval.scope) one.approval.scope[limit] *= 2; };
const keywordsOn = (dir, day, made) => {
  const sources = evidence(), record = decisions();
  sources.quotes[0] = { id: "q1", ...made };
  for (const one of sources.sources) one.on = daysAgo(2);
  Object.assign(sources.sources[0].window, { start: daysAgo(30), end: daysAgo(3) });
  sources.sources[3].posted = daysAgo(40);
  for (const one of sources.results) one.on = daysAgo(2);
  record.judge.on = daysAgo(1);
  for (const group of record.groups) if (group.review) group.review = daysAgo(-35);
  writeKeywords(dir, { sources, record, on: daysAgo(1) });
};
const YESES = {
  "the name in capitals": { second: (one) => { one.approval.by = one.approval.by.toUpperCase(); }, renewed: [false, false] },
  "a target written twice": { second: (one) => { one.approval.scope.targets.push(one.approval.scope.targets[0]); }, renewed: [false, false] },
  "a keyword record that paid with the first quote": { paid: true, renewed: [true] },
  "a keyword record that paid with a quote that has no folder": { paid: true, first: (one) => { one.price.perCall = 32000; one.price.perRow = 100; }, renewed: [false] },
  "one yes for both": { first: twice, second: twice, renewed: [true, true] },
};
for (const [name, { first = () => {}, second, paid, renewed }] of Object.entries(YESES)) {
  test(`after an update a quote is renewed only inside its yes: ${name}`, () => {
    const p = project(), day = daysAgo(3), dated = (edit) => quote((one) => { one.price.readOn = one.approval.on = day; edit(one); });
    ok(p.certify("migrate"));
    const dirs = [first, ...(second ? [second] : [])].map((edit, at) => {
      const apart = join(p.site, "..", "apart", String(at), "seo/quote"), dir = join(p.site, "seo/quotes", String(at));
      save(join(apart, "quote.json"), dated(edit));
      ok(spawnSync(process.execPath, [join(source, "certify.mjs"), "issue", "--kind", "quote", "--bundle", apart, "--site", "site.example", "--run", "r", "--as-of", day], { encoding: "utf8" }));
      for (const file of ["quote.json", "certificate.json"]) put(join(dir, file), json(join(apart, file)));
      change(join(dir, "certificate.json"), (one) => { one.checker.digest = "0".repeat(64); });
      return dir;
    });
    if (paid) {
      const dir = join(p.site, "seo/keywords/one");
      keywordsOn(dir, day, dated(() => {}));
      ok(spawnSync(process.execPath, [join(source, "certify.mjs"), "issue", "--kind", "keywords", "--bundle", dir, "--site", "site.example", "--run", "r", "--as-of", daysAgo(0)], { encoding: "utf8" }));
    }
    const told = p.certify("migrate"), whole = renewed.every(Boolean);
    ok(told, whole ? 0 : 3);
    assert.equal(told.stdout.match(/FAIL SEO-QTE-007/g)?.length ?? 0, renewed.filter((one) => !one).length, told.stdout);
    assert.deepEqual(dirs.map((dir) => json(join(dir, "certificate.json")).checker.digest !== "0".repeat(64)), renewed);
    ok(p.certify("check-all"), whole ? 0 : 3);
    assert.match(p.certify("migrate").stdout, /Nothing to change\./);
  });
}
