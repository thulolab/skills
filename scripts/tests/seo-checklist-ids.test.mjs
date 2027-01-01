import assert from "node:assert/strict";
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { commit, ok, put, read, refused, run, site } from "./page-groups-site.mjs";

const IDS = "seo/checklist-ids.txt";
const write = (made) => run(made, "scripts/check-seo.ts", "--write-ids");
const coverage = (made) => run(made, "scripts/check-seo.ts", "--coverage");
const change = (made, edit) => {
  const file = "seo/checklist/" + readdirSync(join(made, "seo/checklist")).filter((name) => /^\d+-.*md$/.test(name)).sort()[0];
  const lines = read(made, file).split("\n");
  const end = lines.findIndex((line, at) => at > lines.findIndex((one) => one.startsWith("## ")) && line.startsWith("## "));
  const items = lines.flatMap((line, at) => (line.startsWith("* ") && (end < 0 || at < end) ? [at] : []));
  edit(lines, items);
  put(made, file, lines.join("\n"));
};
const swap = (lines, [a, b]) => { [lines[a], lines[b]] = [lines[b], lines[a]]; };

for (const [name, edit, said] of [
  ["two swapped items", swap, /1\.1 is ".*", and it was given to ".*"/],
  ["an id that is used again for another item", (lines, items) => { lines[items.at(-1)] = "* Another thing."; }, /is "Another thing\.", and it was given to/],
  ["a new item in the middle", (lines, [a]) => { lines.splice(a, 0, "* Another thing."); }, /1\.1 is "Another thing\."/],
  ["a removed item", (lines, items) => { lines.splice(items.at(-1), 1); }, /is no longer in the checklist/],
]) test(name + " is refused by --write-ids and by --coverage, and the file stays", () => {
  const made = site(), before = read(made, IDS);
  change(made, edit);
  refused(write(made), said);
  assert.equal(read(made, IDS), before);
  refused(coverage(made), said);
});

test("a new item at the end of a section is added, and no other id moves", () => {
  const made = site(), before = read(made, IDS).trim().split("\n");
  change(made, (lines, items) => { lines.splice(items.at(-1) + 1, 0, "* Another thing."); });
  refused(coverage(made), /"Another thing\." is new: map it in coverage\.ts/);
  ok(write(made), /1 new/);
  const after = read(made, IDS).trim().split("\n");
  assert.deepEqual(after.filter((line) => !before.includes(line)).map((line) => line.split("\t")[1]), ["Another thing."]);
  assert.ok(before.every((line) => after.includes(line)));
});

test("a deleted snapshot is compared with the last commit, so deleting it reuses no id", () => {
  const made = site();
  commit(made);
  change(made, swap);
  rmSync(join(made, IDS));
  refused(write(made), /and it was given to/);
  change(made, swap);
  ok(write(made), /0 new/);
});
