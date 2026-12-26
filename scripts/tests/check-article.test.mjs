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
    "visitor-1.json": { by: "reader two", text: hashOf(path), mark: 8 },
    "visitor-2.json": { by: "reader three", text: hashOf(path), mark: 9 },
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
