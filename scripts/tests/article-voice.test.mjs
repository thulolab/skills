import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { article, caught, run, script, swap } from "./article-fixture.mjs";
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
const source = "> Basil likes warm feet and a dry collar.\n>\n> Garden Book, page 12\n\n";
const part = (text) => swap("See [pots]", "## It keeps drooping\n\n" + source + text + "\n\nSee [pots]");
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
  caught({ ...part(day + story + help), readings: answer({ now: "nothing" }) }, /left the reader with nothing/);
  caught({ readings: (all) => { delete all["person-1.json"]; } }, /no person\*\.json/);
  caught({ readings: (all) => { all["person-1.json"].by = "writer"; } }, /someone who has not worked on the page has to answer/);
  caught({ readings: (all) => { all["person-1.json"].text = "0123456789abcdef"; } }, /person: read another text/);
});

const facts = "Basil came to Europe from Asia, and it has soft leaves, and it stands in many kitchens. It flowers in summer, and the flowers are white, and bees come to them. ";
const use = "If your kitchen faces north, buy a small lamp or choose mint instead.";
const plainPart = (text) => swap("See [pots]", "## Which window\n\n" + text + "\n\nSee [pots]");
const plain = (change = {}, page = {}) => (all) => {
  all["listener-1.json"].retold = [{ part: "Which window", said: "a dark kitchen needs a lamp or another plant" }];
  Object.assign(all["person-1.json"], { parts: [{ part: "Which window", use, now: "I know what to buy for my dark kitchen", ...change }] }, page);
};

test("a part without a quotation gives the reader something to use", () => {
  assert.doesNotMatch(run({ ...plainPart(facts + facts + use), readings: plain() }).out, /person:/);
  caught({ ...plainPart(facts + facts), readings: plain() }, /person: "Which window" gives the reader nothing to use/);
  caught({ ...plainPart(facts + facts + use), readings: plain({ use: "" }) }, /gives the reader nothing to use/);
  caught({ ...plainPart(facts + facts + use), readings: plain({ now: "nothing" }) }, /left the reader with nothing/);
});

test("a page answers what the reader came for and leaves no two decisions open", () => {
  const open = { quote: "Choose a bright sill.", decide: "which window to use" };
  caught({ readings: (all) => { all["person-1.json"].answer = ""; } }, /person: the page does not answer what the reader came for: "When do I water it\?"/);
  caught({ readings: (all) => { all["person-1.json"].came = ""; } }, /question the reader came with is missing/);
  assert.doesNotMatch(run({ readings: (all) => { all["person-1.json"].open = [open]; } }).out, /person:/);
  caught({ readings: (all) => { all["person-1.json"].open = [open, { ...open, decide: "how much sun" }]; } }, /person: the reader cannot decide "how much sun"/);
});

test("a sentence the reader could not decide after stands on the page", () => {
  caught({ readings: (all) => { all["person-1.json"].open = [{ quote: "Growers disagree about the sun.", decide: "which window to use" }]; } }, /person: "Growers disagree about the sun\." is not on the page/);
  caught({ readings: (all) => { all["person-1.json"].open = [{ decide: "which window to use" }]; } }, /person: "" is not on the page/);
});

test("words that stand on the page and are too short are refused for their length", () => {
  const brief = run({ readings: (all) => { all["person-1.json"].answer = "Wet roots can rot."; } });
  assert.equal(brief.code, 1, brief.out);
  assert.match(brief.out, /person: "Wet roots can rot\." stands on the page in 18 characters, the least is 25/);
  assert.doesNotMatch(brief.out, /does not answer/);
  const part = run({ readings: (all) => { all["person-1.json"].parts[0].helps = "Wet roots can rot."; } });
  assert.match(part.out, /18 characters, the least is 25/);
  assert.doesNotMatch(part.out, /does not say how it helps/);
});

test("the question names every part that needs an answer", () => {
  const folder = mkdtempSync(join(tmpdir(), "ask-"));
  const path = join(folder, "article.md");
  writeFileSync(path, article.replace("See [pots]", "## Droop\n\n" + source + story + "\n\n## Which window\n\n" + facts + facts + "\n\n## Quiz\n\n" + [1, 2, 3].map((n) => n + ". " + facts + " Which one?").join("\n") + "\n\nSee [pots]"));
  const { status, stdout } = spawnSync("node", [script, path, "--ask"], { encoding: "utf8" });
  assert.equal(status, 0);
  assert.match(stdout, /How to Grow Basil on a Windowsill/);
  assert.match(stdout, /- Droop \[life\]\n   - Which window\n/);
  assert.doesNotMatch(stdout, /- Quiz/);
});

test("talking to somebody is not a lesson, and neither is a longer sentence", () => {
  const talk = "They had a go, and ten minutes later you notice that they have not said a word since then. ";
  assert.doesNotMatch(run(swap("See [pots]", Array.from({ length: 15 }, (_, i) => talk.replace("They", "Friend " + i)).join("\n\n") + "\n\nSee [pots]")).out, /voice:/);
});

test("somebody new has to hear the page once and tell it back", () => {
  caught({ readings: (all) => { delete all["listener-1.json"]; } }, /no listener\*\.json/);
  caught({ readings: (all) => { all["listener-1.json"].by = "editor"; } }, /someone who has not worked on the page/);
  caught({ readings: (all) => { all["listener-1.json"].text = "0123456789abcdef"; } }, /heard another text/);
  caught({ readings: (all) => { all["listener-1.json"].twice = ["one", "two", "three"]; } }, /needed 3 sentences twice, the limit is 2/);
  caught(swap("See [pots]", "## Light\n\nA bright sill.\n\nSee [pots]"), /could not say what "Light" was about/);
});
