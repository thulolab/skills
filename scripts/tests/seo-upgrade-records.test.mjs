import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exportsIn, filesUnder, json, put, remove } from "./seo-old-project.mjs";
import { source } from "./seo-bundles.mjs";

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
