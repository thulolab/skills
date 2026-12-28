import test from "node:test";
import assert from "node:assert/strict";
import { openingFaults } from "../../skills/growth/thulolab-seo/scripts/article-opening.mjs";
import { run } from "./article-fixture.mjs";

const what = "Pinching is taking off the top pair of leaves";
const why = "so the plant grows wide and doesn’t flower early";
const who = "You can do it with one pot on a windowsill.";
const how = "## How to pinch basil\n\nFind the second pair of leaves and nip just above it.\n\n";
const opening = { what, why, who };
const preface = `## What is pinching?\n\n${what}, ${why}. ${who}\n\n`;
const faults = (body, record = opening) => openingFaults({ opening: record, body }).join("\n");

test("a page that opens with what, why and who passes", () => {
  assert.equal(faults(preface + how), "");
  assert.equal(faults(`${what}, ${why}. ${who}\n\n${how}`), "");
});

test("a page that starts with the instructions is refused, even when it explains itself later", () => {
  assert.match(faults(how + preface), /says what this is[\s\S]*says why people do it[\s\S]*says who it is for/);
  assert.match(faults(how, undefined), /says what this is/);
});

test("each missing part is named, and one passage cannot stand for two", () => {
  for (const [part, message] of [["what", /what this is/], ["why", /why people/], ["who", /who it is for/]])
    assert.match(faults(preface + how, { ...opening, [part]: "words that stand nowhere" }), message);
  assert.match(faults(preface + how, { ...opening, why: what }), /two parts/);
});

test("the article command refuses a record without an opening", () => {
  assert.match(JSON.stringify(run({ record: (one) => { delete one.opening; } })), /says what this is/);
});
