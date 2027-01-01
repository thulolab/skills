import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkQuotes } from "../../skills/growth/thulolab-article/scripts/check-quotes.mjs";

const PASSAGE = "We followed forty people for a month. Those who set a limit slept twenty minutes longer, but only on work nights. The rest slept as before, and nobody was asked why that happened to them.";
const quote = (text, more = {}) => ({ id: "q1", quote: text, attribution: "Mara Lind", source: { url: "https://journal.example/sleep", read: "2026-12-20", passage: PASSAGE }, ...more });
const check = (article, quotes, more = {}) => checkQuotes(article, { version: 1, quotes }, { today: "2026-12-29", ...more }).findings;
const kinds = (found) => found.map((f) => f.kind);

test("an accurate quotation passes, whatever its quotation marks, dashes and line breaks", () => {
  assert.deepEqual(check('Mara Lind wrote: \u201cWe followed forty\npeople for a month.\u201d', [quote("We followed forty people for a month.")]), []);
  assert.deepEqual(check("As Mara Lind put it:\n\n> The rest slept as before, and nobody was asked **why** that happened to them.", [quote("The rest slept as before, and nobody was asked why that happened to them.")]), []);
});

test("one changed word is an altered quotation, and it names the word", () => {
  const found = check('Mara Lind wrote: "We followed fifty people for a month."', [quote("We followed fifty people for a month.")]);
  assert.deepEqual(kinds(found), ["altered"]);
  assert.match(found[0].text, /"fifty"/);
  assert.deepEqual(kinds(check('Mara Lind wrote: "We followed forty persons."', [quote("We followed forty people")])).slice(0, 1), ["altered"]);
});

test("a qualifier left out is found, marked or not, and a person can settle it", () => {
  const cut = "Those who set a limit slept twenty minutes longer", marked = "Those who set a limit slept twenty minutes longer ... The rest slept as before";
  for (const words of [cut, marked]) {
    const article = `Mara Lind wrote: "${words}"`, found = check(article, [quote(words)]);
    assert.ok(found.some((f) => f.kind === "omission" && /only on work nights/.test(f.text)), words);
    assert.deepEqual(check(article, [quote(words, { decision: { by: "ana", date: "2026-12-21", reason: "the next sentence says it" } })]), []);
  }
  assert.deepEqual(kinds(check('Mara Lind wrote: "Those who set a limit slept longer"', [quote("Those who set a limit slept longer")])), ["altered"]);
  assert.deepEqual(kinds(check('Mara Lind wrote: "We followed forty [office] people for a month."', [quote("We followed forty [office] people for a month.")])), ["omission"]);
});

test("missing attribution, an unread source and an unrecorded quotation are told apart", () => {
  const words = "We followed forty people for a month.", article = `One study said: "${words}"`;
  assert.deepEqual(kinds(check(article, [quote(words)])), ["attribution"]);
  for (const source of [{ read: "2026-12-20", passage: PASSAGE }, { url: "https://a.org", passage: PASSAGE }, { url: "https://a.org", read: "2027-02-01", passage: PASSAGE }, { url: "https://a.org", read: "2026-12-20" }]) assert.ok(kinds(check(`Mara Lind: "${words}"`, [quote(words, { source })])).includes("source"));
  assert.deepEqual(kinds(check('She said "it was a very long night" and left.', [])), ["source"]);
  assert.deepEqual(kinds(check("> A long night for everyone.", [])), ["source"]);
});

test("copied text outside the quotation is found, and the verified span is not", () => {
  const words = "We followed forty people for a month.";
  const article = `Mara Lind wrote: "${words}"\n\nIn the end the rest slept as before, and nobody was asked why that happened to them at all.`;
  const found = check(article, [quote(words)]);
  assert.deepEqual(kinds(found), ["copied"]);
  assert.match(found[0].text, /the rest slept as before and nobody was asked why/);
  assert.deepEqual(kinds(check("Our lamp turns itself off at ten and nobody has to think about it.", [], { against: [["old.md", "It turns itself off at ten and nobody has to think, ever."]] })), ["copied"]);
});

test("the command exits 0, 1 and 2", () => {
  const dir = mkdtempSync(join(tmpdir(), "quotes-")), script = join(import.meta.dirname, "../../skills/growth/thulolab-article/scripts/check-quotes.mjs");
  const run = (article, record) => { writeFileSync(join(dir, "a.md"), article); writeFileSync(join(dir, "q.json"), JSON.stringify(record)); return spawnSync(process.execPath, [script, join(dir, "a.md"), join(dir, "q.json")], { encoding: "utf8" }); };
  const words = "We followed forty people for a month.", good = { version: 1, quotes: [quote(words)] };
  assert.match(run(`Mara Lind: "${words}"`, good).stdout, /1 verified/);
  assert.equal(run('Mara Lind: "We followed four people."', good).status, 1);
  assert.equal(run("x", { quotes: [] }).status, 2);
  assert.equal(spawnSync(process.execPath, [script]).status, 2);
});

test("the record must hold the whole quotation, and only that quotation is exempt", () => {
  const short = "We followed forty people for a month.", long = `${short} It proved that limits always work.`;
  assert.ok(kinds(check(`Mara Lind wrote: "${long}"`, [quote(short)])).includes("altered"));
  assert.deepEqual(kinds(check(`Mara Lind wrote that ${short}`, [quote(short)])), ["altered"]);
  const words = "Those who set a limit slept twenty minutes longer, but only on work nights.";
  const twice = check(`Mara Lind wrote: "${words}"\n\n${words}`, [quote(words)]);
  assert.ok(kinds(twice).length > 0);
});

test("a title in the metadata is no quotation, and copied words there are still found", () => {
  const front = (title) => `---\ntitle: "${title}"\ndescription: "What a limit does to a night of sleep."\n---\n\nA short text.`;
  assert.deepEqual(check(front("How to sleep longer on work nights"), []), []);
  assert.deepEqual(kinds(checkQuotes(front("We followed forty people for a month. Those who set a limit slept"), { version: 1, quotes: [] }, { against: [["the study", PASSAGE]] }).findings), ["copied"]);
});

test("the last line of a block quotation names its source", () => {
  const words = "The rest slept as before, and nobody was asked why that happened to them.";
  assert.deepEqual(check(`> ${words}\n>\n> Mara Lind, 2026`, [quote(words)]), []);
  assert.deepEqual(kinds(check(`> ${words}\n>\n> Somebody else`, [quote(words)])), ["attribution", "copied"]);
  const two = "Those who set a limit slept twenty minutes longer, but only on work nights. The rest slept as before, and nobody was asked why that happened to them.";
  assert.deepEqual(check(`Mara Lind wrote:\n\n> Those who set a limit slept twenty minutes longer, but only on work nights.\n>\n> ${words}`, [quote(two)]), []);
});
