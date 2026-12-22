import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addDays, shiftSchedule, updatedText } from "../../scripts/shift-release.ts";

function article(dir, name, meta, body = "Body\n") {
  const head = Object.entries(meta).map(([k, v]) => k + ": " + v).join("\n");
  writeFileSync(join(dir, name), "---\n" + head + "\n---\n\n" + body);
}

test("shift-release: addDays handles month and year boundaries", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2027-01-02", -3), "2026-12-30");
  assert.throws(() => addDays("December", 1), /not a date/);
});

test("shift-release: formats updated_text in both languages", () => {
  assert.equal(updatedText("2027-01-05", "en"), "5 January 2027");
  assert.equal(updatedText("2027-01-05", "es"), "5 de enero de 2027");
});

test("shift-release: moves published, updated and updated_text from the cutoff", () => {
  const root = mkdtempSync(join(tmpdir(), "kit-shift-"));
  const dir = join(root, "content");
  mkdirSync(dir);
  article(dir, "en.md", { title: "En", path: "/en/", published: "2026-12-20", updated: "2026-12-20", updated_text: "20 December 2026", lang: "en" });
  article(dir, "es.md", { title: "Es", path: "/es/es/", published: "2026-12-25", updated: "2026-12-25", updated_text: "25 de diciembre de 2026", lang: "es" });
  article(dir, "old.md", { title: "Old", path: "/old/", published: "2026-12-19", updated: "2026-12-19", updated_text: "19 December 2026", lang: "en" });
  const moved = shiftSchedule(root, "2026-12-20", 3);
  assert.equal(moved.length, 2);
  assert.deepEqual(moved.map(([file]) => file.split("/").pop()).sort(), ["en.md", "es.md"]);
  const en = readFileSync(join(dir, "en.md"), "utf8");
  assert.ok(en.includes("published: 2026-12-23"));
  assert.ok(en.includes("updated: 2026-12-23"));
  assert.ok(en.includes("updated_text: 23 December 2026"));
  const es = readFileSync(join(dir, "es.md"), "utf8");
  assert.ok(es.includes("published: 2026-12-28"));
  assert.ok(es.includes("updated_text: 28 de diciembre de 2026"));
  assert.ok(readFileSync(join(dir, "old.md"), "utf8").includes("published: 2026-12-19"));
});

test("shift-release: dry-run reports without writing", () => {
  const root = mkdtempSync(join(tmpdir(), "kit-shift-dry-"));
  const dir = join(root, "content");
  mkdirSync(dir);
  article(dir, "en.md", { title: "En", path: "/en/", published: "2026-12-20", updated: "2026-12-20", updated_text: "20 December 2026", lang: "en" });
  const before = readFileSync(join(dir, "en.md"), "utf8");
  assert.equal(shiftSchedule(root, "2026-12-20", 2, true).length, 1);
  assert.equal(readFileSync(join(dir, "en.md"), "utf8"), before);
});
