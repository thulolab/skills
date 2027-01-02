import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { checkRounds } from "../../skills/growth/thulolab-article/scripts/finish.mjs";
import { personOf } from "../../skills/growth/thulolab-seo/scripts/person.mjs";
import { source } from "./seo-bundles.mjs";

const NAMES = ["Sam Lee", "sam  lee", " SAM\u00a0LEE ", "Sam\u2003Lee\n", "Zo\u00eb", "Zoe\u0308", "\u00c9LODIE", "\u0130pek", "\u039f\u0394\u039f\u03a3", "\ufeffSam Lee", "", "  "];

test("the scripts and the certificates fold a name in the same way", () => {
  const python = JSON.parse(execFileSync("python3", ["-I", "-B", "-c", "import json, sys; sys.path[:0] = [sys.argv[1]]; from reading import person; print(json.dumps([person(name) for name in json.loads(sys.argv[2])]))", join(source, "assurance"), JSON.stringify(NAMES)], { encoding: "utf8" }));
  assert.deepEqual(NAMES.map(personOf), python);
  assert.equal(new Set(NAMES.slice(0, 4).map(personOf)).size, 1);
  assert.equal(personOf("Zo\u00eb"), personOf("ZOE\u0308"));
  assert.notEqual(personOf("Sam Lee"), personOf("Samlee"));
  assert.equal(personOf(null), "");
});

test("the article finisher knows the writer in other letters", () => {
  assert.throws(() => checkRounds({ writer: "Zo\u00eb Lee", rounds: [{}, {}] }, { "questions-1.json": { by: "zoe\u0308  lee" } }, [], {}), /independent questioner/);
});
