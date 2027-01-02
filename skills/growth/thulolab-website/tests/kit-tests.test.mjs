import assert from "node:assert/strict";
import { mkdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { run, sampleSite } from "./sample-site.mjs";

const count = (text, name) => Number(new RegExp("^. " + name + " (\\d+)$", "m").exec(text)?.[1]);

test("the kit's own tests all pass in a fresh site, and none is skipped", () => {
  const { site } = sampleSite();
  const done = run(site, "scripts/run-tests.mjs");
  assert.equal(done.status, 0, done.stdout.slice(done.stdout.indexOf("failing tests")) + done.stderr);
  assert.ok(count(done.stdout, "tests") > 250, done.stdout.slice(-400));
  assert.equal(count(done.stdout, "pass"), count(done.stdout, "tests"));
  assert.equal(count(done.stdout, "skipped"), 0);
  mkdirSync(join(site, "away"));
  renameSync(join(site, "tests/kit"), join(site, "away/kit"));
  const empty = run(site, "scripts/run-tests.mjs");
  assert.equal(empty.status, 1);
  assert.match(empty.stderr, /holds no test/);
});
