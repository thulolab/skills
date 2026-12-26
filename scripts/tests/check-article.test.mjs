import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/check-article.mjs");
const article = `---
title: "How to Grow Basil on a Windowsill"
description: "Basil on a windowsill needs light, a pot that drains and a pinch above the leaves."
---

Water basil when the top of the soil feels dry, and not before.

If yours keeps dying, you are probably being too kind to it.

> Basil likes warm feet and a dry collar.
>
> Garden Book, page 12

A 2019 study found that basil on a bright sill grew twice as fast.

See [pots](/pots/), [light](/light/), [herbs](/herbs/) and [soil](/soil/).
`;

const run = (change = {}) => {
  const folder = mkdtempSync(join(tmpdir(), "article-"));
  const at = (name, text) => (writeFileSync(join(folder, name), text), join(folder, name));
  const path = at("article.md", (change.article ?? ((one) => one))(article));
  const record = {
    writer: "writer",
    search: { query: "grow basil indoors", country: "United States", ranking: ["a", "b", "c"].map((site) => ({ title: "Growing Basil", site })) },
    answer: "Water basil when the top of the soil feels dry",
    moment: "you are probably being too kind to it",
    claims: ["Water basil when the top", "If yours keeps dying", "Basil likes warm feet", "A 2019 study found that basil on a bright sill grew twice as fast.", "you are probably being"].map((quote) => ({ quote, opened: "Garden Book page 12", says: "the same, in the same strength", against: "looked for a second study", verdict: "confirmed" })),
    planted: [{ real: "feels dry", false: "feels soaked" }, { real: "twice as fast", false: "ten times as fast" }],
  };
  const text = readFileSync(path, "utf8");
  const copy = at("copy.md", record.planted.reduce((all, { real, false: wrong }) => all.replace(real, wrong), text));
  const hashOf = (one) => spawnSync("node", [script, "--hash", one], { encoding: "utf8" }).stdout.trim();
  const readings = {
    "facts-1.json": { by: "reader one", text: hashOf(copy), wrong: [{ quote: "the top of the soil feels soaked" }, { quote: "grew ten times as fast" }] },
    "editor-1.json": { by: "editor", text: hashOf(path), questions: ["When do I water?", "Why does it die?", "How much light?"].map((question) => ({ question, critical: true, score: 3, where: "you are probably being too kind to it" })), ratings: { promise: 3, coverage: 3, evidence: 3, explanation: 4, payoff: 3, limits: 3, contribution: 4, economy: 3 }, contribution: { quote: "you are probably being too kind to it", why: "every other page tells the reader to water more, and this one says why that kills it" }, blockers: [] },
    "questions-1.json": { by: "editor", questions: ["When do I water?", "Why does it die?", "How much light?"].map((question) => ({ question, critical: true })) },
    "visitor-1.json": { by: "reader two", text: hashOf(path), mark: 8, remember: "you are probably being too kind to it", send: "my sister, whose basil always dies" },
    "visitor-2.json": { by: "reader three", text: hashOf(path), mark: 9, remember: "you are probably being too kind to it", send: "a neighbour with a new kitchen" },
  };
  change.record?.(record);
  change.readings?.(readings);
  mkdirSync(join(folder, "readings"));
  for (const [name, reading] of Object.entries(readings)) at(join("readings", name), JSON.stringify(reading));
  const result = spawnSync("node", [script, path, "--readings", join(folder, "readings"), "--record", at("record.json", JSON.stringify(record)), "--source", at("source.tsv", "GB\t12\tBasil likes warm feet and a dry collar."), "--pages", at("pages.tsv", "/pots/\tPots\n/light/\tLight\n/herbs/\tHerbs\n/soil/\tSoil\n")], { encoding: "utf8" });
  return { code: result.status, out: result.stdout + result.stderr };
};
const caught = (change, message) => {
  const { code, out } = run(change);
  assert.equal(code, 1, out);
  assert.match(out, message);
};
const swap = (from, to) => ({ article: (text) => { assert.ok(text.includes(from)); return text.replace(from, () => to); } });

test("a checked article is verified", () => {
  const { code, out } = run();
  assert.equal(code, 0, out);
  assert.match(out, /^verified: [0-9a-f]{16}/m);
});

test("mistakes in the text are named", () => {
  caught(swap("a dry collar", "a wet collar"), /quote: not word for word/);
  caught(swap("[soil](/soil/)", "soil"), /links: 3 pages/);
  caught(swap("(/soil/)", "(/compost/)"), /\/compost\/ is not in/);
  caught(swap("(/soil/)", "(/pots/)"), /\/pots\/ is linked twice/);
  caught(swap("[soil](/soil/)", "[soil](https://example.org/)"), /links: leaves the site/);
  caught(swap("If yours keeps dying", "Call 911 for a stroke. If yours keeps dying"), /care: an emergency in the first 150 words/);
  caught(swap("If yours keeps dying", "Before you judge your skill, wait. If yours keeps dying"), /care: hands the reader a hurt/);
  caught(swap("See [pots]", "This is the useful word here. This is the useful word here. This is the useful word here. See [pots]"), /repeat: "this is the useful word"/);
});

test("writing that readers left at is named", () => {
  caught(swap("If yours keeps dying", "Imagine a woman named Aiko who loves basil. If yours keeps dying"), /invented: a person nobody knows/);
  caught(swap("Water basil when", "This guide covers basil. Water basil when"), /opening: talks about the page/);
  caught(swap("Water basil when", "Read 1:2, 3:4 and 5:6 first. Water basil when"), /opening: packs three or more references/);
  caught(swap("See [pots]", "In one study, basil liked music. See [pots]"), /evidence: an unnamed study/);
  caught(swap("[pots](/pots/)", "pots ([more on pots](/pots/))"), /links: dropped into brackets/);
  caught(swap("See [pots]", Array.from({ length: 6 }, (_, index) => `> Basil likes warm feet and a dry collar.\n>\n> Garden Book, page 12\n\nComment number ${index} here.`).join("\n\n") + "\n\nSee [pots]"), /rhythm: quotation, one comment/);
});

test("an independent editor can hold a well written page", () => {
  caught({ readings: (all) => { delete all["editor-1.json"]; } }, /no editor\*\.json/);
  caught({ readings: (all) => { all["editor-1.json"].by = "writer"; } }, /the editor is the writer/);
  caught({ readings: (all) => { all["editor-1.json"].questions[1].score = 2; } }, /coverage: 2 of 3: "Why does it die/);
  caught({ readings: (all) => { all["editor-1.json"].questions[0].where = "nowhere in this article"; } }, /is not in the text where the editor says/);
  caught({ readings: (all) => { all["editor-1.json"].questions.pop(); } }, /fewer than 3 questions/);
  caught({ readings: (all) => { all["editor-1.json"].contribution = {}; } }, /contribution: the editor found nothing/);
  caught({ readings: (all) => { all["editor-1.json"].blockers = ["the headline promises a cure"]; } }, /blocker: the headline promises a cure/);
  caught({ readings: (all) => { all["editor-1.json"].ratings.evidence = 0; } }, /rates evidence 0 of 4/);
  caught({ readings: (all) => { delete all["questions-1.json"]; } }, /before seeing the draft/);
  caught({ readings: (all) => { all["questions-1.json"].questions.push({ question: "What pests come?", critical: true }); } }, /dropped after reading the draft: "What pests come/);
  caught({ readings: (all) => { all["visitor-1.json"].remember = ""; } }, /could not name a line/);
  caught({ readings: (all) => { all["visitor-2.json"].send = "nobody"; } }, /would send it to nobody/);
});

test("filler, unproven experience and a copied page are named", () => {
  assert.match(run(swap("If yours keeps dying", "It is important to note that light helps. If yours keeps dying")).out, /^look: "It is important to note"[\s\S]*^verified/m);
  caught(swap("See [pots]", "We tested 14 windowsills for a year. See [pots]"), /nobody checked: "We tested 14 windowsills/);
  const folder = mkdtempSync(join(tmpdir(), "archive-"));
  writeFileSync(join(folder, "old.md"), article.replace("Windowsill", "Balcony"));
  const path = join(mkdtempSync(join(tmpdir(), "draft-")), "new.md");
  writeFileSync(path, article);
  const out = spawnSync("node", [script, path, "--archive", folder], { encoding: "utf8" }).stdout;
  assert.match(out, /archive: old\.md already says/);
});

test("a statement nobody checked is named", () => {
  caught(swap("See [pots]", "Most growers drown it, according to the trade. See [pots]"), /claims: nobody checked: "Most growers drown it/);
});

test("a record without real checking is refused", () => {
  caught({ record: (one) => { one.claims[0].against = ""; } }, /lacks what was looked for that would prove it wrong/);
  caught({ record: (one) => { one.claims[1].verdict = "unsure"; } }, /claims: unsure/);
  caught({ record: (one) => { one.claims[2].quote = "Words that are nowhere in it"; } }, /claims: not in the article/);
  caught({ record: (one) => { one.search.ranking.pop(); } }, /titles of 3 ranking pages/);
  caught({ record: (one) => { one.planted.pop(); } }, /1 mistakes planted/);
});

test("only the readers' own files count, for this exact text", () => {
  caught({ readings: (all) => { all["facts-1.json"].by = "writer"; } }, /facts: the reader is the writer/);
  caught({ readings: (all) => { all["facts-1.json"].wrong.pop(); } }, /missed a planted mistake/);
  caught({ readings: (all) => { all["facts-1.json"].wrong.push({ quote: "If yours keeps dying" }); } }, /still in the text: "If yours keeps dying"/);
  caught({ readings: (all) => { all["facts-1.json"].text = all["visitor-1.json"].text; } }, /facts: read another text/);
  caught({ readings: (all) => { delete all["visitor-1.json"]; } }, /1 visitors read this exact text/);
  caught({ readings: (all) => { all["visitor-2.json"].mark = 8.5; } }, /8, 8.5 on this text/);
  caught({ readings: (all) => { all["visitor-2.json"].text = "0123456789abcdef"; } }, /visitor: read another text/);
  caught({ readings: (all) => { all["visitor-2.json"].by = "reader two"; } }, /1 visitors read this exact text/);
});

test("the editor cannot replace the brief or count a question twice", () => {
  caught({ readings: (all) => { all["questions-1.json"].questions = []; } }, /brief needs 3 distinct/);
  caught({ readings: (all) => { all["questions-1.json"].by = "someone else"; } }, /same editor/);
  caught({ readings: (all) => { for (const key of ["questions-1.json", "editor-1.json"]) all[key].questions[1].question = " When do I water "; } }, /duplicate question/);
  caught({ readings: (all) => { all["editor-1.json"].ratings.economy = 3.5; } }, /rates economy/);
});

test("an editorial hold outweighs a high score", () => {
  caught({ readings: (all) => { all["editor-1.json"].verdict = "HOLD FOR VERIFICATION"; } }, /HOLD FOR VERIFICATION/);
  caught({ readings: (all) => { delete all["editor-1.json"].verdict; } }, /READY FOR EDITOR/);
  caught({ readings: (all) => { delete all["editor-1.json"].blockers; } }, /explicit blockers/);
});

test("each visitor must be independent and mark out of ten", () => {
  caught({ readings: (all) => { all["visitor-1.json"].by = " Writer "; } }, /independent visitor/);
  caught({ readings: (all) => { all["visitor-1.json"].mark = 90; } }, /0 to 10/);
  caught({ readings: (all) => { all["visitor-3.json"] = all["visitor-2.json"]; } }, /duplicate visitor/);
});

test("the archive skips the actual draft but checks another file with the same slug", () => {
  const dir = mkdtempSync(join(tmpdir(), "article-self-"));
  const file = join(dir, "draft.md");
  const check = () => spawnSync("node", [script, file, "--archive", dir, "--source", file], { encoding: "utf8" });
  writeFileSync(file, article);
  const self = check();
  assert.equal(self.status, 0, self.stdout);
  const text = article.replace("title:", "slug: basil\ntitle:");
  writeFileSync(file, text);
  writeFileSync(join(dir, "copy.md"), text);
  const copy = check();
  assert.equal(copy.status, 1, copy.stdout);
  assert.match(copy.stdout, /archive: copy.md already says/);
});
