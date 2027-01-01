import assert from "node:assert/strict";
import { test } from "node:test";
import { caught, forums, run, swap } from "./article-fixture.mjs";

const droop = swap("See [pots]", "## Why is my basil drooping?\n\nToo much water. Lift the pot, and if it is heavy, wait.\n\nSee [pots]");
const day = (before) => new Date(Date.now() - before * 86400000).toISOString().slice(0, 10);
const heard = (change) => ({ page: { forums: { ...forums, ...change } } });
const first = (change) => heard({ threads: forums.threads.map((one, index) => (index ? one : { ...one, ...change })) });
const every = (change) => heard({ threads: forums.threads.map((one, index) => ({ ...one, ...change(index) })) });

test("what people say to each other has to be read", () => {
  caught({ page: { forums: undefined } }, /search page: nobody read what people say to each other/);
  caught(heard({ searches: ["Basil dying", "basil dying ", "\"basil\" dying"] }), /forums needs 5 different searches, it has 1/);
  caught(heard({ threads: forums.threads.slice(0, 8) }), /forums has 8 threads from 3 sites, it needs 10 from 3/);
  caught(every((index) => ({ url: `https://herbs.example/${index}` })), /12 threads from 1 sites/);
  caught(every((index) => ({ read: index > 1 ? "listing" : "thread" })), /2 forum threads were read to the end, it needs 5/);
  caught(first({ read: undefined }), /whether the thread or only the listing was read/);
  caught(first({ posts: undefined }), /is marked as read\. Write in posts how many posts you read/);
  caught(first({ posts: 1 }), /Write in posts how many posts you read/);
  caught(first({ replies: "it depends" }), /is marked as read\. Say in replies, in your own words, what the others answered/);
  assert.doesNotMatch(run(first({ read: "listing", posts: undefined, replies: undefined })).out, /search page:/);
  caught({ page: { site: "https://herbs.example" } }, /is on our own site/);
});

test("what people need in a forum has to be answered", () => {
  caught(first({ asks: "watering" }), /does not say what the person needs/);
  caught(first({ title: "Help! My basil is dying again", asks: "my basil is dying again" }), /repeats its title in asks/);
  caught(first({ asks: "how to save a plant that already rotted" }), /people are shown "how to save a plant that already rotted" and the article does not say/);
  caught({ page: { skipped: { "how to cut it without killing it": "Another reader has this problem, not ours." } } }, /several forum threads ask "how to cut it without killing it" and the article skips it/);
});

test("a forum thread says when it was written and when it was read", () => {
  caught(first({ readOn: undefined }), /needs readOn, the day you opened it/);
  caught(first({ readOn: "2026-02-31" }), /needs readOn/);
  caught(first({ readOn: "2999-01-01" }), /needs readOn/);
  caught(first({ date: undefined }), /needs date, when its first post was written/);
  caught(first({ date: "last spring" }), /needs date/);
  caught(first({ date: "2026-12", readOn: "2026-11-30" }), /was read on 2026-11-30, before it was written/);
  assert.doesNotMatch(run(first({ date: "2026", readOn: day(0) })).out, /search page:/);
  assert.doesNotMatch(run(first({ read: "listing", posts: undefined, replies: undefined, date: undefined })).out, /search page:/);
});

const asking = (change) => heard({ threads: forums.threads.map((one, index) => (index === 1 ? { ...one, ...change } : one)) });
const counted = (count) => Array.from({ length: count }, (_, index) => `leaf${index}`).join(" ");

test("a thread that carries a question keeps its date and the person's own words", () => {
  const listing = { read: "listing", posts: undefined, replies: undefined };
  caught(asking({ ...listing, date: undefined }), /forum thread "Basil, thread 1" needs date/);
  for (const said of [undefined, "", counted(5), counted(16)]) caught(asking({ ...listing, said }), /forum thread "Basil, thread 1" needs said, 6 to 15 words in a row/);
  caught(first({ said: undefined }), /forum thread "Basil, thread 0" needs said/);
  assert.doesNotMatch(run(asking({ said: "水をやっても葉が落ちてしまいます" })).out, /search page:/);
  for (const count of [6, 15]) assert.doesNotMatch(run(asking({ ...listing, said: counted(count) })).out, /search page:/);
  assert.doesNotMatch(run(first({ ...listing, said: undefined, date: undefined })).out, /search page:/);
  caught(first({ ...listing, said: counted(16) }), /forum thread "Basil, thread 0" needs said/);
});

test("a forum thread is as old as the results page may be", () => {
  caught(first({ readOn: day(31) }), /forum thread "Basil, thread 0" was read on [\d-]+, and it must be from the last 30 days/);
  caught(every(() => ({ date: "2014", readOn: "2019-05-01" })), /was read on 2019-05-01, and it must be from the last 30 days/);
  assert.doesNotMatch(run(first({ readOn: day(30) })).out, /search page:/);
});

test("what a person wrote in a forum never stands in the article", () => {
  const copied = (line, said) => ({ ...first({ said }), ...swap("See [pots]", `${line}\n\nSee [pots]`) });
  caught(copied("One of you wrote: I keep watering mine, and the leaves still fall off.", forums.threads[0].said), /the article repeats "i keep watering mine and the leaves still" from the forum thread "Basil, thread 0"/);
  caught(copied("My basil died in the dark.", "my basil died in the dark"), /the article repeats "my basil died in the dark"/);
  assert.doesNotMatch(run(copied("My basil died in the sun.", "my basil died in the dark")).out, /the article repeats/);
});

test("words an article shares with a forum record are pointed out", () => {
  const replies = "they say that damp soil and wet roots can rot if the soil is damp";
  const copied = run(first({ replies }));
  assert.equal(copied.code, 0, copied.out);
  assert.match(copied.out, /^look: "wet roots can rot if the soil is" also stands in the forum record of "Basil, thread 0"/m);
  assert.doesNotMatch(run().out, /forum record/);
});

test("questions from a forum are asked and answered on the page", () => {
  caught(every(() => ({ question: "Where do I cut basil?" })), /1 questions were taken from the forums, it needs 3/);
  const asked = first({ question: "Why is my basil drooping?" }).page, covered = { "whether damp soil means waiting": "Too much water." };
  const searches = [{ text: "grow basil indoors", kind: "volume", count: 900 }, { text: "why is my basil drooping", kind: "autocomplete" }];
  caught({ page: { ...asked, searches } }, /a forum asks "Why is my basil drooping\?", and no heading in the article asks it/);
  caught({ page: { ...asked, searches }, ...droop }, /the answer to "Why is my basil drooping\?" has to stand in the first paragraph/);
  assert.doesNotMatch(run({ page: { ...asked, searches, covered }, ...droop }).out, /search page:/);
});

test("a subject nobody talks about needs the reason", () => {
  const silent = (none) => ({ page: { forums: { searches: forums.searches, none } } });
  caught(silent("nothing"), /forums has no threads/);
  assert.doesNotMatch(run(silent("Three searches in English and two sites came back with recipes only.")).out, /search page:/);
});
