import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { caught, run, swap } from "./article-fixture.mjs";
import { searchFor } from "../../skills/growth/thulolab-seo/scripts/search-page-lib.ts";

const command = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/search-page.ts");
const droop = swap("See [pots]", "## Why is my basil drooping?\n\nToo much water. Lift the pot, and if it is heavy, wait.\n\nSee [pots]");
const part = (heading) => swap("See [pots]", `## ${heading}\n\nLift the pot first.\n\nSee [pots]`);

test("an article nobody researched is refused", () => {
  assert.doesNotMatch(run().out, /search page:/);
  caught({ record: (r) => { delete r.search.page; } }, /search page: nobody recorded/);
  caught({ page: { on: "2025-01-01" } }, /search page: the research is dated 2025-01-01/);
  caught({ page: { listings: [] } }, /search page: 0 search results/);
  caught({ page: { answer: undefined } }, /search page: answer must list/);
  caught({ page: { ranking: [] } }, /search page: 0 other sites that rank/);
});

test("a heading nobody searches and a question nobody answers are refused", () => {
  caught(part("A sad little pot"), /search page: nobody searches for "A sad little pot"/);
  const searches = [{ text: "grow basil indoors", kind: "volume", count: 900 }, { text: "why is my basil drooping", kind: "people-also-ask" }];
  caught({ page: { searches } }, /search page: people are shown "why is my basil drooping"/);
  assert.doesNotMatch(run({ page: { searches, covered: { "why is my basil drooping": "Too much water." } }, ...droop }).out, /search page:/);
  caught({ page: { searches, covered: { "why is my basil drooping": "Wet roots can rot." } } }, /no heading in the article asks it/);
  caught({ page: { searches, covered: { "why is my basil drooping": "Too much water." } }, ...swap("See [pots]", "## Why is my basil drooping?\n\nYou come home and there it hangs.\n\nToo much water.\n\nSee [pots]") }, /first paragraph under its heading/);
  caught({ page: { searches, covered: { "why is my basil drooping": "It wants a bigger pot." } } }, /those words are not in it/);
});

test("a page is not a list of typed questions", () => {
  const ask = (mark) => Array.from({ length: 6 }, (_, index) => `${mark} How often do I water pot ${index + 1}?\n\nWhen it feels light.\n\n`).join("");
  caught(swap("See [pots]", ask("##") + "See [pots]"), /parts have a question for a title/);
  assert.doesNotMatch(run(swap("See [pots]", "## Questions people ask\n\n" + ask("###") + "See [pots]")).out, /parts have a question for a title/);
});

test("a heading that only shares the main search matches nothing", () => {
  const searches = [{ text: "bible verses for new year", kind: "volume", count: 1 }, { text: "bible verses for grief", kind: "volume", count: 1 }];
  assert.equal(searchFor("Somebody is missing this New Year", searches, "bible verses for new year"), undefined);
  assert.equal(searchFor("Bible verses for grief at New Year", searches, "bible verses for new year").text, "bible verses for grief");
});

test("two quotations with nothing between them are refused", () => {
  const quote = "> Basil likes warm feet and a dry collar.\n>\n> Garden Book, page 12\n\n";
  caught(swap("A 2019 study", quote + "A 2019 study"), /quotes: two quotations with nothing between them/);
  assert.doesNotMatch(run(swap("A 2019 study", "And once more, for the tired:\n\n" + quote + "A 2019 study")).out, /quotes:/);
});

test("the command checks a record and names what is missing", () => {
  const folder = mkdtempSync(join(tmpdir(), "page-")), file = join(folder, "a.md");
  writeFileSync(file, "# A\n");
  const missing = spawnSync("node", [command, file, "--record", join(folder, "none.json"), "--check"], { encoding: "utf8" });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /nobody researched this article/);
});

test("the command without a file explains how to start it", () => {
  const { status, stderr } = spawnSync("node", [command], { encoding: "utf8" });
  assert.equal(status, 2);
  assert.match(stderr, /usage: search-page\.ts article\.md --record/);
});
