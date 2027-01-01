import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { budget } from "../../skills/growth/thulolab-seo/scripts/scorecard/budget.mjs";

const source = pathToFileURL(join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/scorecard/budget.mjs")).href;
const caps = (more = {}) => ({ prompts: 99, usd: 1, usdPerCall: 0.5, retries: 0, acceptOverrun: true, ...more });
const day = (n) => new Date(Date.UTC(2026, 11, 1) + n * 86400000).toISOString();
const home = (t) => {
  const folder = mkdtempSync(join(tmpdir(), "seo-budget-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return (name) => join(folder, name);
};

test("two ledgers opened together cannot both spend the last of the cap", (t) => {
  const at = home(t), first = budget(at("a.json"), caps({ usd: 0.5 })), second = budget(at("b.json"), caps({ usd: 0.5 }));
  assert.equal(first.begin("p1").ok, true);
  assert.equal(second.begin("p2").code, "usd");
});

test("twelve processes asking at once stay inside the cap", async (t) => {
  const at = home(t);
  const ask = (n) => `import { budget } from ${JSON.stringify(source)}; const got = budget(${JSON.stringify(at(`${n}.json`))}, ${JSON.stringify(caps({ usd: 2 }))}).begin("p${n}"); process.exitCode = got.ok ? 0 : got.code === "usd" ? 7 : 9;`;
  const codes = await Promise.all(Array.from({ length: 12 }, async (_, n) => (await once(spawn(process.execPath, ["--no-warnings", "--input-type=module", "-e", ask(n)], { stdio: "inherit" }), "close"))[0]));
  assert.deepEqual(codes.sort(), [0, 0, 0, 0, 7, 7, 7, 7, 7, 7, 7, 7]);
});

test("a bill above the hold is kept as it is and stops every ledger until the owner settles it", (t) => {
  const at = home(t), first = budget(at("a.json"), caps({ usd: 100 })), other = budget(at("b.json"), caps({ usd: 100 }));
  first.begin("p1");
  first.finish("p1", { usd: 5, ok: true, outcome: "answered" });
  assert.equal(first.committed(), 5);
  assert.equal(first.begin("p2").code, "halt");
  assert.equal(other.begin("q1").code, "halt");
  assert.throws(() => first.settle("p1", { usd: 5, note: " " }), /note/);
  first.settle("p1", { usd: 5, note: "read the invoice" });
  assert.equal(first.committed(), 5);
  assert.equal(other.begin("q1").ok, true);
});

test("an ask with an unknown end keeps its hold past the window and is not asked again", (t) => {
  const at = home(t);
  let now = day(0);
  const open = () => budget(at("a.json"), caps({ retries: 2, usd: 2 }), () => now);
  open().begin("p1");
  now = day(90);
  assert.equal(open().committed(), 1.5);
  assert.equal(open().begin("p1").code, "unknown");
  assert.equal(open().begin("p2").code, "usd");
  open().settle("p1", { usd: 0.25, note: "billing page" });
  assert.equal(open().begin("p1").ok, true);
});

test("a settled charge leaves the window after 28 days, counted from its end", (t) => {
  const at = home(t);
  let now = day(0);
  const ledger = budget(at("a.json"), caps({ usd: 0.5 }), () => now);
  ledger.begin("p1");
  now = day(3);
  ledger.finish("p1", { usd: 0.5, ok: true, outcome: "answered" });
  now = day(30);
  assert.equal(ledger.begin("p2").code, "usd");
  now = day(31);
  assert.equal(ledger.begin("p2").ok, true);
  assert.equal(ledger.begin("p1").code, "settled");
});

test("a retry at a lower price is checked against all the money already held", (t) => {
  const at = home(t);
  const dear = budget(at("a.json"), caps({ usd: 3, usdPerCall: 1, retries: 2 }));
  dear.begin("p1");
  dear.finish("p1", { usd: 0.1, ok: false, outcome: "no" });
  const cheap = budget(at("a.json"), caps({ usd: 2, usdPerCall: 0.1, retries: 2 }));
  assert.equal(cheap.committed(), 3);
  assert.equal(cheap.begin("p1").code, "usd");
});

test("money is counted in whole millionths and a charge is rounded up", (t) => {
  const at = home(t), ledger = budget(at("a.json"), caps({ usd: 0.3, usdPerCall: 0.1 }));
  for (const key of ["p1", "p2", "p3"]) assert.equal(ledger.begin(key).ok, true);
  assert.equal(ledger.begin("p4").code, "usd");
  ledger.finish("p1", { usd: 0.0123456789, ok: true, outcome: "answered" });
  ledger.finish("p2", { usd: 1e-9, ok: true, outcome: "answered" });
  const stored = JSON.parse(readFileSync(at("a.json"), "utf8"));
  assert.deepEqual([stored.calls.p1.attempts[0].charge, stored.calls.p2.attempts[0].charge], [12346, 1]);
  assert.throws(() => budget(at("b.json"), caps({ usdPerCall: 0.0000001 })), /millionth/);
});

test("a cost nobody can read is unknown and never free", (t) => {
  const at = home(t), ledger = budget(at("a.json"), caps());
  for (const [key, usd] of [["p1", Number.NaN], ["p2", -1]]) {
    ledger.begin(key);
    ledger.finish(key, { usd, ok: true, outcome: "answered" });
  }
  assert.equal(ledger.committed(), 1);
});

test("an ask that was never sent stays on record and costs nothing", (t) => {
  const at = home(t), ledger = budget(at("a.json"), caps({ prompts: 1 }));
  ledger.begin("p1");
  ledger.release("p1", "did not start");
  assert.equal(ledger.committed(), 0);
  assert.equal(JSON.parse(readFileSync(at("a.json"), "utf8")).calls.p1.attempts.length, 1);
  assert.equal(ledger.begin("p1").ok, true);
});

test("no paid ask without an accepted overrun", (t) => {
  const at = home(t);
  assert.equal(budget(at("a.json"), caps()).allowed, true);
  const unset = budget(at("a.json"), caps({ acceptOverrun: undefined }));
  assert.equal(unset.allowed, false);
  assert.equal(unset.begin("p1").code, "bound");
});

test("an old ledger keeps every charge and hold, and a broken one stops paid work", (t) => {
  const at = home(t), tried = (usd, hold, outcome) => ({ startedAt: day(0), finishedAt: usd === null ? null : day(0), usd, hold, outcome });
  writeFileSync(at("old.json"), JSON.stringify({ version: 1, calls: { p1: { reserved: 0.5, settled: true, attempts: [tried(0.1 + 0.2, 0.5, "answered")] }, p2: { reserved: 0.5, settled: false, attempts: [tried(null, 0.5, "started")] } } }));
  const ledger = budget(at("new.json"), caps({ usd: 1.3 }), () => day(1));
  assert.equal(ledger.begin("p3").ok, false);
  assert.equal(budget(at("new.json"), caps({ usd: 1.300001 }), () => day(1)).begin("p3").ok, true);
  writeFileSync(at("bad.json"), JSON.stringify({ version: 1, calls: { p1: { reserved: 0.5, settled: false, attempts: [tried(null, "half", "started")] } } }));
  assert.throws(() => budget(at("new.json"), caps({ usd: 9 }), () => day(1)).begin("p4"), /bad\.json/);
});
