import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runWithInput } from "../with-input.mjs";

const root = join(import.meta.dirname, "../..");
const HANDS = /\b(?:spawnSync|execFileSync|execSync)\((?:(?!\b(?:spawnSync|execFileSync|execSync)\()[^;])*?[{,]\s*input\s*[:,}]/;

test("a child gets its whole input from a plain file, so its end never depends on the parent", () => {
  const text = JSON.stringify("é".repeat(1 << 20));
  const seen = runWithInput(process.execPath, ["-e", 'const fs = require("node:fs"); console.log(fs.fstatSync(0).isFile(), fs.readFileSync(0, "utf8").length)'], text);
  assert.equal(seen.stdout.trim(), `true ${text.length}`);
});

test("a child that does not end is stopped and reported as not finished", () => {
  assert.throws(() => runWithInput(process.execPath, ["-e", "setInterval(() => {}, 1000)"], "", { timeout: 500 }), /did not finish/);
});

test("a command that does not exist is an error, never an answer", () => {
  assert.throws(() => runWithInput(join(root, "no-such-command"), [], ""), /did not finish.*ENOENT/);
});

test("nothing in the repository hands a child its input through the input option", () => {
  assert.match('spawnSync("a", [], { encoding: "utf8", input: text })', HANDS);
  assert.match('execFileSync("a", [], { input })', HANDS);
  const files = execFileSync("git", ["ls-files", "-z", "--", "*.mjs", "*.ts", "*.js"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const own = "scripts/tests/with-input.test.mjs";
  assert.ok(files.length > 100, String(files.length));
  assert.deepEqual(files.filter((file) => file !== own && HANDS.test(readFileSync(join(root, file), "utf8"))), [], "use runWithInput of scripts/with-input.mjs: on macOS a busy machine can leave the child waiting for the end of its input");
});
