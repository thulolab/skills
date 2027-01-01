import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { budget } from "../../skills/growth/thulolab-seo/scripts/scorecard/budget.mjs";
import { makeConfig } from "./scorecard-fixture.mjs";

const SCORECARD = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/scorecard.mjs"), AUDIT = "2026-12-20";
const BUDGETS = { prompts: 99, usd: 5, usdPerCall: 2, retries: 0, acceptOverrun: true };
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const put = (path, value) => writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));

function paid(t) {
  const root = mkdtempSync(join(tmpdir(), "seo-loss-")), base = join(root, "website"), config = { ...makeConfig(), budgets: BUDGETS }, state = join(root, "home", config.site);
  t.after(() => rmSync(root, { recursive: true }));
  mkdirSync(join(base, "seo"), { recursive: true });
  put(join(base, "seo/scorecard.config.json"), config);
  const ledger = join(state, "audits", `${AUDIT}.json`), book = budget(ledger, BUDGETS), ask = (key) => budget(join(state, "audits/2027-01-20.json"), BUDGETS).begin(key);
  book.begin("claude/p01/1");
  book.finish("claude/p01/1", { usd: 1, ok: true, outcome: "answered" });
  book.begin("claude/p02/1");
  const show = (...args) => spawnSync(process.execPath, ["--no-warnings", SCORECARD, "budget", "--site", base, ...args], { encoding: "utf8", env: { ...process.env, SCORECARD_HOME: join(root, "home") } });
  return { ledger, state, show, ask, copy: join(state, "spending/ledgers.json") };
}

const LOST = {
  "the ledger is deleted": (p) => rmSync(p.ledger),
  "the whole audits folder is deleted": (p) => rmSync(join(p.state, "audits"), { recursive: true }),
  "one ask is taken out": (p) => { const book = json(p.ledger); delete book.calls["claude/p02/1"]; put(p.ledger, book); },
  "the attempts of an ask are emptied": (p) => { const book = json(p.ledger); book.calls["claude/p01/1"].attempts = []; put(p.ledger, book); },
  "a reservation is made smaller": (p) => { const book = json(p.ledger); book.calls["claude/p02/1"].reserved = 0; put(p.ledger, book); },
  "a hold is made smaller": (p) => { const book = json(p.ledger); book.calls["claude/p02/1"].attempts[0].hold = 1; put(p.ledger, book); },
  "a bill is changed without a note": (p) => { const book = json(p.ledger); book.calls["claude/p01/1"].attempts[0].charge = 0; put(p.ledger, book); },
};

for (const [name, lose] of Object.entries(LOST)) test(`the spending never reads as less when ${name}`, (t) => {
  const p = paid(t);
  const first = p.show();
  assert.match(first.stdout, /\$1\.00 charged, \$2\.00 held/);
  const shown = readFileSync(p.copy, "utf8");
  lose(p);
  const got = p.show();
  assert.deepEqual([got.status, got.stdout], [1, ""], got.stderr);
  assert.match(got.stderr, /gone or were changed: 2026-12-20\/claude\/p0[12]\/1/);
  assert.ok(got.stderr.includes(p.ledger) && got.stderr.includes(p.copy), got.stderr);
  assert.equal(readFileSync(p.copy, "utf8"), shown);
  assert.throws(() => p.ask("claude/p09/1"), /gone or were changed/);
  assert.equal(existsSync(join(p.state, "audits/2027-01-20.json")), false);
  put(p.ledger, json(p.copy)[AUDIT]);
  assert.match(p.show().stdout, /\$1\.00 charged, \$2\.00 held/);
  assert.equal(p.ask("claude/p09/1").ok, true);
});

test("new asks, bills, settlements and a corrected settlement are not a loss", (t) => {
  const p = paid(t), book = budget(p.ledger, BUDGETS);
  p.show();
  assert.equal(p.ask("claude/p09/1").ok, true);
  assert.match(p.show().stdout, /\$4\.00 held/);
  book.finish("claude/p02/1", { usd: null, ok: false, outcome: "cut off" });
  p.show();
  assert.match(p.show("--settle", `${AUDIT}/claude/p02/1`, "--usd", "0.4", "--note", "billing page").stdout, /\$1\.40 charged, \$2\.00 held/);
  const ledger = json(p.ledger);
  ledger.calls["claude/p02/1"].attempts[0].charge = 500000;
  put(p.ledger, ledger);
  assert.match(p.show().stdout, /\$1\.50 charged/);
});

test("a copy nobody can read stops the statement and every new ask, and stays as it is", (t) => {
  const p = paid(t);
  p.show();
  put(p.copy, "{");
  const got = p.show();
  assert.equal(got.status, 1);
  assert.match(got.stderr, /ledgers\.json is not valid JSON/);
  assert.throws(() => p.ask("claude/p09/1"), /not valid JSON/);
  assert.equal(readFileSync(p.copy, "utf8"), "{");
});
