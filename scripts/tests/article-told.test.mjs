import test from "node:test";
import assert from "node:assert/strict";
import { TOLD, toldFaults } from "../../skills/growth/thulolab-seo/scripts/article-told.mjs";

const start = "Ruth Stout watered her basil every morning";
const turn = "the roots went brown and the leaves fell";
const after = "By August she watered twice a month and picked until the frost.";
const did = "Lin at Wageningen set 40 pots on bright and dark sills for six weeks";
const found = "the bright ones weighed twice as much";
const short = "It was one kind of basil, and it never went outdoors.";
const filler = "She wrote it all down in the diary that her sister kept in a drawer for years, with the weather and the price of seed beside it, and she never hid the bad weeks.";
const article = () => [`${start}, and [her diary](https://diary.example/) says ${turn}. ${filler} ${after}`, `${did}, [the report says](https://trial.example/). They used the same soil, the same seed and the same cup of water whenever the top went dry, and at the end ${found}. ${short} So yours may do better or worse.`];
const evidence = () => [
  { kind: "story", quote: start, link: "https://diary.example/", named: "Ruth Stout", standing: "her own printed diary", told: { start, turn, after } },
  { kind: "study", quote: found, link: "https://trial.example/", named: "Lin", standing: "a university report", told: { did, found, short } },
];
const faults = (change = () => {}, text = (all) => all) => {
  const all = evidence();
  change(all);
  return toldFaults({ evidence: all, parts: text(article()) }).join("\n");
};

test("a story and a study told in full pass", () => assert.equal(faults(), ""));

test("a page that needs neither is left alone", () => assert.deepEqual(toldFaults({ evidence: { none: "a list of verses" }, parts: article() }), []));

test("a source mentioned in one sentence is refused", () => {
  assert.match(faults(() => {}, ([one, two]) => [one.replace(filler + " ", ""), two]), /is told in \d+ words/);
  assert.match(faults((all) => { delete all[0].told; }), /leaves out where the person began/);
  assert.match(faults((all) => { all[1].told.short = all[1].told.found; }), /one passage for two steps/);
});

test("each missing step is named", () => {
  for (const [index, step, message] of [[0, "start", /where the person began/], [0, "turn", /what went wrong/], [0, "after", /how it ended/], [1, "did", /what the people in it did/], [1, "found", /what came out/], [1, "short", /where it falls short/]]) {
    assert.match(faults((all) => { all[index].told[step] = "words that stand nowhere"; }), message);
    assert.match(faults((all) => { delete all[index].told[step]; }), message);
  }
});

test("nobody named, no standing and no number of people are refused", () => {
  assert.match(faults((all) => { all[0].named = "Somebody Else"; }), /does not tell the reader who it was/);
  assert.match(faults((all) => { delete all[1].named; }), /does not tell the reader who it was/);
  assert.match(faults((all) => { all[1].standing = "blog"; }), /lacks "standing"/);
  assert.match(faults((all) => { all[1].told.did = did.replace("40", "some"); }, ([one, two]) => [one, two.replace("40", "some")]), /how many took part/);
});

test("the telling stands in the part of its source", () => assert.match(faults(() => {}, ([one, two]) => [one.replace(after, ""), `${two} ${after}`]), /leaves out how it ended/));

test("a long page tells three", () => {
  const long = (all) => [...all, "word ".repeat(TOLD.long)];
  assert.match(faults(() => {}, long), /2 told in a page of/);
  assert.doesNotMatch(faults((all) => all.push(evidence()[0]), long), /told in a page of/);
});

test("two people with short names may not share a paragraph", () => {
  const rename = (who) => [(all) => {
    Object.assign(all[0], { named: "Mei Li", quote: start.replace("Ruth Stout", "Mei Li") });
    all[0].told.start = all[0].quote;
    all[1].named = who;
    all[1].told.did = did.replace("Lin at Wageningen", who);
  }, ([one, two], ...more) => [one.replace("Ruth Stout", "Mei Li"), two.replace("Lin at Wageningen", who), ...more]];
  const told = (who, ...more) => { const [change, text] = rename(who); return faults(change, (all) => text(all, ...more)); };
  assert.equal(told("Bo Wu"), "");
  assert.match(told("Bo Wu", "Li watered less, and Wu would have told her why."), /tells of Li and Wu in one paragraph/);
  assert.equal(told("Ofcom UK", "Li never grew basil in the UK."), "");
});

test("one paragraph tells of one person", () => {
  assert.match(faults(() => {}, ([one, two]) => [one, `${two}\n\nStout watered less, and Lin would have told her why.`]), /tells of Stout and Lin in one paragraph/);
  assert.equal(faults(() => {}, ([one, two]) => [`${one}\n\n${two}`]), "");
  assert.equal(faults(() => {}, ([one, two]) => [one, `${two}\n\nStout grew her basil on linen.`]), "");
});
