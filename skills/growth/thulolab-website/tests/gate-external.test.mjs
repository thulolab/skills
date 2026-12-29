import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { gate, inside, makeSite } from "./gate-fixture.mjs";

const HOME = { url: "/", body: '<a href="/a/">First example</a>' };
const A = { url: "/a/", title: "First example page to read" };

test("external checks are awaited before the report is written, and a crash is not a violation", () => {
  const { site } = makeSite([HOME, A], { external: [
    ["slow", "setTimeout(() => { console.log('late words'); }, 400)"],
    ["finds", "console.log('1 fault'); process.exit(1)"],
    ["throws", "throw new Error('boom')"],
    ["hangs", "setInterval(() => {}, 1000)"],
  ] });
  const { json, status } = gate(site, "--with-ext", "--ext-timeout", "4");
  assert.equal(status, 1);
  const by = Object.fromEntries(json.evidence.external.map((x) => [x.name, x]));
  assert.equal(by.slow.outcome, "pass");
  assert.match(by.slow.tail, /late words/);
  assert.equal(by.finds.outcome, "violations");
  assert.equal(by.throws.outcome, "crash");
  assert.equal(by.hangs.outcome, "timeout");
});

test("a command that cannot start is a spawn error", () => {
  const { site } = makeSite([HOME]);
  const out = inside(site, 'const { runExternal } = await import("./scripts/lib/seo/gate-external.ts"); console.log(JSON.stringify(await runExternal("x", "/no/such/program", [], ".")));');
  assert.equal(out.outcome, "spawn-error");
  assert.match(out.out, /did not start/);
});

test("a build that changes during the run is reported", () => {
  const change = 'import { appendFileSync } from "node:fs"; appendFileSync("dist/index.html", " ");';
  const { site } = makeSite([HOME, A], { external: [["touch", change]] });
  const { json } = gate(site, "--with-ext");
  assert.equal(json.evidence.buildUnchanged, false);
  assert.equal(gate(site).json.evidence.buildUnchanged, true);
  assert.deepEqual(readdirSync(join(site, "..")).filter((name) => name.includes(".partial")), []);
});

test("a check whose own child keeps the pipe open still ends at the limit", () => {
  const { site } = makeSite([HOME]);
  const code = 'require("child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 9000)"], { stdio: "inherit" }); setInterval(() => {}, 1000)';
  const out = inside(site, `const { runExternal } = await import("./scripts/lib/seo/gate-external.ts"); const at = Date.now(); const got = await runExternal("x", process.execPath, ["-e", ${JSON.stringify(code)}], ".", 1); console.log(JSON.stringify({ ...got, took: Date.now() - at })); process.exit(0);`);
  assert.equal(out.outcome, "timeout");
  assert.ok(out.took < 6000, String(out.took));
});
