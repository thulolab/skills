import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { unlistedImports } from "../shipped-imports.mjs";

const root = join(import.meta.dirname, "../..");
const scripts = join(root, "skills/growth/thulolab-seo/scripts");

const pack = (t, files) => {
  const dir = mkdtempSync(join(tmpdir(), "shipped-"));
  t.after(() => rmSync(dir, { recursive: true }));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return (shipped, listed = shipped) => unlistedImports(dir, shipped, listed);
};

test("a file that a shipped file loads has to be listed", (t) => {
  const find = pack(t, {
    "certify.mjs": 'import { join } from "node:path";\nimport { KINDS } from "./assurance/kinds.mjs";\n',
    "assurance/kinds.mjs": 'import { files } from "./bundles.mjs";\n',
    "assurance/bundles.mjs": "export const files = [];\n",
    "assurance/quotes.py": "import json\nfrom reading import need\nimport QuotePolicy as policy\n",
    "assurance/reading.py": "import re\n",
    "assurance/kernel/quotes/QuotePolicy.py": "",
  });
  const all = ["certify.mjs", "assurance/kinds.mjs", "assurance/bundles.mjs", "assurance/quotes.py", "assurance/reading.py"];
  const kernel = "assurance/kernel/quotes/QuotePolicy.py";
  assert.deepEqual(find(all, [...all, kernel]), []);
  assert.deepEqual(find(all), [`assurance/quotes.py loads ${kernel}`]);
  assert.deepEqual(find(["certify.mjs", "assurance/kinds.mjs"]), ["assurance/kinds.mjs loads assurance/bundles.mjs"]);
  assert.deepEqual(find(["assurance/quotes.py"], ["assurance/quotes.py", kernel]), ["assurance/quotes.py loads assurance/reading.py"]);
});

test("every released manifest lists what its files load", () => {
  const folder = join(scripts, "assurance/manifest");
  for (const name of readdirSync(folder)) {
    const { kind, checker } = JSON.parse(readFileSync(join(folder, name), "utf8")), listed = Object.keys(checker.files);
    if (!kind) continue;
    assert.deepEqual(unlistedImports(scripts, listed.filter((path) => !path.includes("/kernel/")), listed), [], name);
  }
});
