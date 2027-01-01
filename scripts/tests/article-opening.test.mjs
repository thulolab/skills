import test from "node:test";
import assert from "node:assert/strict";
import { openingFaults, prefaceFaults } from "../../skills/growth/thulolab-seo/scripts/article-opening.mjs";
import { article, run } from "./article-fixture.mjs";

const what = "Pinching is taking off the top pair of leaves";
const why = "so the plant grows wide and doesn’t flower early";
const who = "You can do it with one pot on a windowsill.";
const trust = "Three growers who lost their first plants pinch every week now and pick until October.";
const began = "Growers in Genoa were pinching basil for the market in the 1800s";
const changed = "and kitchen gardeners copied them once pots were sold in shops.";
const filler = "The plant keeps two buds under every pair of leaves and wakes them when the top is gone. ".repeat(8).trim();
const opening = { what, why, who, trust };
const background = { began, changed };
const preface = `${what}, ${why}. ${who}\n\n${trust} ${filler}\n\n`;
const history = `## Where does pinching come from?\n\n${began}, ${changed} ${filler}\n\n`;
const how = `## How to pinch basil\n\nFind the second pair of leaves and nip just above it. ${filler}\n\n`;
const page = preface + history + how;
const faults = (body, record = opening, past = background) => openingFaults({ opening: record, background: past, body }).join("\n");

test("a page with a preface and its background passes", () => {
  assert.equal(faults(page), "");
  assert.deepEqual(prefaceFaults(page), []);
});

test("a page that starts on a heading is refused without any record", () => {
  assert.match(prefaceFaults(history + how).join(), /starts on the heading "Where does pinching come from\?"/);
  assert.match(prefaceFaults(`> Basil likes warm feet.\n\n{{verse MAT 4:1-2}}\n\n${history}${how}`).join(), /starts on the heading/);
  assert.match(JSON.stringify(run({ article: (one) => one.replace("Water basil when", "## When do I water basil?\n\nWater basil when") })), /preface: starts on the heading/);
});

test("a line or two before the first heading is no preface", () => {
  assert.match(prefaceFaults(`${what}, ${why}. ${who}\n\n${history}${how}`).join(), /\d+ words before the first heading/);
});

test("a preface with next to nothing after it is too shallow", () => {
  const thin = `${what}, ${why}. ${who} ${trust} ${"It wakes two buds under the leaves. ".repeat(9)}\n\n## Can I pinch basil?\n\nYes, you can.\n\n${how}`;
  assert.match(prefaceFaults(thin).join(), /\d+ words before the second heading/);
});

test("a preface that introduces its maker is refused, and an ordinary we is not", () => {
  const having = (line) => prefaceFaults(`${what}, ${why}. ${who} ${line} ${filler}\n\n${history}${how}`);
  for (const line of ["We’re a small studio making an iPhone app for basil.", "We are building a tool for growers.", "Our app reminds you to pinch."])
    assert.match(having(line).join(), /introduces its maker/);
  assert.deepEqual(having("When we are tired we make mistakes, and I’m no better."), []);
  assert.deepEqual(prefaceFaults(`${page}## What helps\n\nOur app reminds you.\n`), []);
});

test("a paragraph right under its heading counts", () => {
  const tight = page.replace(/^(## .+)\n\n/gm, "$1\n");
  assert.notEqual(tight, page);
  assert.deepEqual(prefaceFaults(tight), []);
});

test("the opening limits are 100, 250 and 30", () => {
  const long = (count) => "word ".repeat(count).trim();
  const opens = (before, both) => prefaceFaults(`${long(before)}\n\n## One\n\n${long(both - before)}\n\n## Two\n\n${long(300)}`).join();
  assert.match(opens(99, 300), /^99 words before the first heading, the floor is 100/);
  assert.equal(opens(100, 250), "");
  assert.match(opens(100, 249), /^249 words before the second heading, the floor is 250/);
  assert.match(faults(preface + how, opening, { none: "x".repeat(29) }), /where it comes from/);
  assert.equal(faults(preface + how, opening, { none: "x".repeat(30) }), "");
});

test("a page with no headings has nothing to jump over", () => assert.deepEqual(prefaceFaults("Water basil when the soil feels dry."), []));

test("what, why, who and trust must stand in the preface, not under a heading", () => {
  assert.match(faults(`${filler}\n\n## What is pinching?\n\n${what}, ${why}. ${who} ${trust}\n\n${history}${how}`), /what this is[\s\S]*why people do it[\s\S]*who it is for[\s\S]*what it rests on/);
  assert.match(faults(page, {}), /says what this is/);
});

test("each missing part is named, and one passage cannot stand for two", () => {
  for (const [part, message] of [["what", /what this is/], ["why", /why people/], ["who", /who it is for/], ["trust", /what it rests on/]])
    assert.match(faults(page, { ...opening, [part]: "words that stand nowhere" }), message);
  assert.match(faults(page, { ...opening, why: what }), /two parts/);
});

test("the background says where it began and how it came to today, before the second part ends", () => {
  assert.match(faults(page, opening, null), /where it comes from and when it began[\s\S]*how it came to be/);
  assert.match(faults(preface + how + history, opening), /where it comes from/);
  assert.match(faults(page, opening, { ...background, changed: began }), /two parts/);
});

test("a subject without a history says why", () => {
  assert.equal(faults(preface + how, opening, { none: "A setting on one phone, new this year. It has no past to tell." }), "");
  assert.match(faults(preface + how, opening, { none: "no" }), /where it comes from/);
});

test("the article command refuses a record without an opening or a background", () => {
  assert.ok(article.length);
  assert.match(JSON.stringify(run({ record: (one) => { delete one.opening; } })), /says what this is/);
  assert.match(JSON.stringify(run({ record: (one) => { delete one.background; } })), /where it comes from/);
});
