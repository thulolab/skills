import test from "node:test";
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hookErrors, HOOKS, installedHookErrors } from "../../scripts/lib/hooks-installed.ts";

const web = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

test("an unset or foreign hooks path fails and names git config core.hooksPath", () => {
  const all = () => true;
  assert.match(hookErrors("/r", null, all)[0], /not set.*git config core\.hooksPath \.githooks/);
  assert.match(hookErrors("/r", ".git/hooks", all)[0], /not \.githooks.*git config core\.hooksPath \.githooks/);
  assert.deepEqual(hookErrors("/r", ".githooks", all), []);
  assert.deepEqual(hookErrors("/r", "/r/.githooks", all), []);
});

test("a missing or non-executable website hook fails and names the file", () => {
  const errors = hookErrors("/r", ".githooks", (path) => !path.endsWith("pre-push.d/website"));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^\.githooks\/pre-push\.d\/website is missing or not executable/);
  assert.ok(HOOKS.includes(".githooks/pre-commit.d/website-content"));
});

test("this checkout has the repository hooks installed", { skip: process.env.CI ? "CI runs no commits" : false }, (t) => {
  const errors = installedHookErrors(web);
  if (errors === null) return t.skip("not a git checkout");
  assert.deepEqual(errors, []);
});
