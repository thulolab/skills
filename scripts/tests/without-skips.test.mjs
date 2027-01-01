import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const script = join(import.meta.dirname, "../test-without-skips.mjs");

const run = (t, body) => {
  const dir = mkdtempSync(join(tmpdir(), "skips-")), file = join(dir, "one.test.mjs"), { NODE_TEST_CONTEXT, ...env } = process.env;
  t.after(() => rmSync(dir, { recursive: true }));
  writeFileSync(file, `import { test } from "node:test";\n${body}\n`);
  return spawnSync(process.execPath, [script, file], { encoding: "utf8", env });
};

test("a run counts only when every journey ran and passed", (t) => {
  assert.equal(run(t, 'test("a", () => {});').status, 0);
  const skipped = run(t, 'test("a", () => {});\ntest("b", { skip: "no browser here" }, () => {});');
  assert.equal(skipped.status, 1);
  assert.match(skipped.stderr, /1 passed and 1 were skipped/);
  assert.equal(run(t, 'test("a", () => { throw new Error("x"); });').status, 1);
  assert.equal(run(t, 'test.todo("a");').status, 1);
});
