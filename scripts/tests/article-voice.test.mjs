import test from "node:test";
import { caught, run, swap } from "./article-fixture.mjs";
import assert from "node:assert/strict";

const told = "He was afraid, and he asked for help, and somebody came. You can ask too, and you can say it badly. ";
const lesson = "One verse earlier the writer slips. Notice the order. “Careful” is an old word for full of care. In verse 8 he sings. ";

test("an article that teaches instead of telling is refused", () => {
  caught(swap("See [pots]", Array.from({ length: 15 }, (_, i) => told.replace("somebody", "somebody " + i)).join("\n\n") + "\n\n" + lesson + "\n\n" + lesson.replace("slips", "falls") + "\n\nSee [pots]"), /voice: sounds like a lesson.*One verse earlier/);
  assert.doesNotMatch(run(swap("See [pots]", Array.from({ length: 15 }, (_, i) => told.replace("somebody", "somebody " + i)).join("\n\n") + "\n\nSee [pots]")).out, /voice:/);
});

test("somebody new has to hear the page once and tell it back", () => {
  caught({ readings: (all) => { delete all["listener-1.json"]; } }, /no listener\*\.json/);
  caught({ readings: (all) => { all["listener-1.json"].by = "editor"; } }, /someone who has not worked on the page/);
  caught({ readings: (all) => { all["listener-1.json"].text = "0123456789abcdef"; } }, /heard another text/);
  caught({ readings: (all) => { all["listener-1.json"].twice = ["one", "two", "three"]; } }, /needed 3 sentences twice, the limit is 2/);
  caught(swap("See [pots]", "## Light\n\nA bright sill.\n\nSee [pots]"), /could not say what "Light" was about/);
});
