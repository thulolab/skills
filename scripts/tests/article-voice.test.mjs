import test from "node:test";
import { caught, run, swap } from "./article-fixture.mjs";
import assert from "node:assert/strict";

const told = "He was afraid, and he asked for help, and somebody came. You can ask too, and you can say it badly. ";
const lesson = "One verse earlier the writer slips. Notice the order. “Careful” is an old word for full of care. In verse 8 he sings. ";

test("an article that teaches instead of telling is refused", () => {
  caught(swap("See [pots]", Array.from({ length: 15 }, (_, i) => told.replace("somebody", "somebody " + i)).join("\n\n") + "\n\n" + lesson + "\n\n" + lesson.replace("slips", "falls") + "\n\nSee [pots]"), /voice: sounds like a lesson.*One verse earlier/);
  assert.doesNotMatch(run(swap("See [pots]", Array.from({ length: 15 }, (_, i) => told.replace("somebody", "somebody " + i)).join("\n\n") + "\n\nSee [pots]")).out, /voice:/);
});

test("short sentences are not enough: statements, semicolons and picked-out words are refused", () => {
  const page = (line) => swap("See [pots]", Array.from({ length: 15 }, (_, i) => line.replace("somebody", "somebody " + i)).join("\n\n") + "\n\nSee [pots]");
  caught(page("The night was long. He asked for help. Then somebody came to the door. You can ask too. "), /voice: \d+% of the sentences are joined/);
  caught(page("He was afraid; and he asked, and somebody came to the door, and the night went by. "), /voice: .*semicolons and colons/);
  caught(page("He was afraid, and he said it, *if it be possible*, and somebody came to the door. "), /voice: .*pieces of the quotation/);
});

const day = "You water it every morning, and you still find it hanging over the edge of the pot. ";
const story = "A gardener once kept forty pots in one window, and she lost most of them in a week, and she thought the light was to blame. She moved them twice before she lifted one and felt how heavy it was. ";
const help = "So a drooping plant does not mean that you care too little, and you can stop blaming yourself.";
const part = (text) => swap("See [pots]", "## It keeps drooping\n\n" + text + "\n\nSee [pots]");
const answer = (change = {}) => (all) => {
  all["listener-1.json"].retold = [{ part: "It keeps drooping", said: "she watered too much, and so do I" }];
  all["person-1.json"].parts = [{ part: "It keeps drooping", mine: day.trim(), helps: help, now: "I stop feeling guilty and lift the pot first", ...change }];
};

test("each part shows the reader's own life and says how it helps them", () => {
  assert.doesNotMatch(run({ ...part(day + story + help), readings: answer() }).out, /person:/);
  const quiz = (count) => part(Array.from({ length: count }, (_, i) => `**${i + 1}. Water.** ${story.replace("forty", "forty" + i)}`).join("\n\n"));
  assert.doesNotMatch(run({ ...quiz(3), readings: answer() }).out, /person:/);
  caught({ ...quiz(2), readings: answer() }, /person: "It keeps drooping" does not show/);
  caught({ ...part(day + story), readings: answer() }, /person: "It keeps drooping" does not say how it helps the reader/);
  caught({ ...part(story + help), readings: answer() }, /person: "It keeps drooping" does not show the reader's own life/);
  caught({ ...part(day + story + help), readings: answer({ helps: "" }) }, /does not say how it helps/);
  caught({ ...part(day + story + help), readings: answer({ helps: day.trim() }) }, /the same words/);
  caught({ ...part(day + story + help), readings: answer({ now: "nothing" }) }, /changed nothing for the reader/);
  caught({ readings: (all) => { delete all["person-1.json"]; } }, /no person\*\.json/);
  caught({ readings: (all) => { all["person-1.json"].by = "writer"; } }, /someone who has not worked on the page has to answer/);
  caught({ readings: (all) => { all["person-1.json"].text = "0123456789abcdef"; } }, /person: read another text/);
});

test("somebody new has to hear the page once and tell it back", () => {
  caught({ readings: (all) => { delete all["listener-1.json"]; } }, /no listener\*\.json/);
  caught({ readings: (all) => { all["listener-1.json"].by = "editor"; } }, /someone who has not worked on the page/);
  caught({ readings: (all) => { all["listener-1.json"].text = "0123456789abcdef"; } }, /heard another text/);
  caught({ readings: (all) => { all["listener-1.json"].twice = ["one", "two", "three"]; } }, /needed 3 sentences twice, the limit is 2/);
  caught(swap("See [pots]", "## Light\n\nA bright sill.\n\nSee [pots]"), /could not say what "Light" was about/);
});
