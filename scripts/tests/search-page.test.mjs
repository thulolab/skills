import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { caught, forums, run, swap } from "./article-fixture.mjs";
import { researchProblems, searchFor } from "../../skills/growth/thulolab-seo/scripts/search-page-lib.ts";

const command = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/search-page.ts");
const droop = swap("See [pots]", "## Why is my basil drooping?\n\nToo much water. Lift the pot, and if it is heavy, wait.\n\nSee [pots]");
const part = (heading) => swap("See [pots]", `## ${heading}\n\nLift the pot first.\n\nSee [pots]`);

test("an article nobody researched is refused", () => {
  assert.doesNotMatch(run().out, /search page:/);
  caught({ record: (r) => { delete r.search.page; } }, /search page: nobody recorded/);
  caught({ page: { on: "2025-01-01" } }, /search page: the research is dated 2025-01-01/);
  caught({ page: { listings: [] } }, /search page: 0 search results/);
  caught({ page: { answer: undefined } }, /search page: answer must list/);
  caught({ page: { ranking: [] } }, /search page: 0 other sites that rank/);
});

test("a record made for another article is refused", () => {
  caught({ page: { path: "another-article.md" } }, /search page: it is about another-article\.md/);
  let record;
  run({ record: (one) => { record = one.search.page; } });
  const own = join(dirname(record), "article.md"), other = join(dirname(record), "other.md"), before = readFileSync(record, "utf8");
  writeFileSync(other, readFileSync(own, "utf8"));
  const start = (file, ...more) => spawnSync("node", [command, file, "--record", record, ...more], { encoding: "utf8" });
  assert.equal(start(own, "--check").status, 0);
  const borrowed = start(other, "--check");
  assert.equal(borrowed.status, 1, borrowed.stdout);
  assert.match(borrowed.stdout, /it is about .*article\.md/);
  const taken = start(other, "--lang", "en");
  assert.equal(taken.status, 1, taken.stdout);
  assert.match(taken.stderr, /is about .*article\.md.*record of its own/);
  assert.equal(readFileSync(record, "utf8"), before);
});

const day = (before) => new Date(Date.now() - before * 86400000).toISOString().slice(0, 10);
const sites = (names, change = () => ({})) => names.split("").map((site, index) => ({ url: `https://${site}.example/basil`, title: "Growing basil", headings: ["Water and light"], text: "What the page says", ...change(index) }));
const only = (read) => (index) => (index ? {} : { read });
const volumes = (...reads) => reads.map((read, index) => ({ text: index ? `grow basil ${index}` : "grow basil indoors", kind: "volume", count: 900, read }));

test("the oldest row that is needed decides how old the research is", () => {
  const needed = { ranking: ["abc", "abcd"], listings: ["abcde", "abcdef"] };
  for (const [key, [least, more]] of Object.entries(needed)) {
    caught({ page: { [key]: sites(least, only("2026-03-01")) } }, /search page: the research is dated 2026-03-01/);
    caught({ page: { [key]: sites(least, only(day(31))) } }, /search page: the research is dated/);
    assert.doesNotMatch(run({ page: { [key]: sites(least, only(day(30))) } }).out, /search page:/);
    assert.doesNotMatch(run({ page: { [key]: sites(more, only("2026-03-01")) } }).out, /search page:/);
  }
  caught({ page: { searches: volumes("2026-03-01") } }, /search page: the research is dated 2026-03-01/);
  assert.doesNotMatch(run({ page: { searches: volumes("2026-03-01", day(0)) } }).out, /search page:/);
  caught({ page: { on: "2999-01-01" } }, /search page: the research is dated 2999-01-01/);
  caught({ page: { ranking: sites("abc", only("2999-01-01")) } }, /search page: a ranking page has no day it was read, or one that has not come/);
});

test("a record of an older release names the command that gives its rows a day", () => {
  caught({ page: { ranking: sites("abc", only(undefined)) } }, /search page: a ranking page has no day it was read.*search-page\.ts .*--page/);
  caught({ page: { listings: sites("abcde", only(undefined)) } }, /search page: a search result has no day it was read.*search-page\.ts .*--results/);
  caught({ page: { searches: volumes(undefined) } }, /search page: a count has no day it was read.*search-page\.ts .*--volume/);
});

test("a page that is read again changes only its own row", () => {
  let record;
  const old = "2026-03-01", rows = (names) => sites(names, () => ({ read: old }));
  run({ page: { on: old, ranking: rows("abc"), listings: rows("abcde"), searches: volumes(old) }, record: (one) => { record = one.search.page; } });
  const folder = dirname(record), own = join(folder, "article.md"), at = (name, text) => (writeFileSync(join(folder, name), text), join(folder, name));
  const web = at("web.mjs", 'globalThis.fetch = async (url) => (String(url).includes("suggestqueries") ? new Response(JSON.stringify(["x", []])) : Object.defineProperty(new Response("<h1>Growing basil</h1><h2>Water and light</h2>"), "url", { value: String(url) }));');
  const start = (...more) => spawnSync("node", ["--import", web, command, own, "--record", record, ...more], { encoding: "utf8" });
  const read = () => JSON.parse(readFileSync(record, "utf8")), days = (key) => read()[key].map((one) => one.read);
  const again = start("--lang", "en", "--page", "https://a.example/basil", "--results", at("empty.json", "{}"));
  assert.equal(again.status, 1, again.stdout);
  assert.deepEqual([read().on, days("ranking"), new Set(days("listings")), days("searches")], [old, [day(0), old, old], new Set([old]), [old]]);
  assert.equal(start("--check").status, 1);
  const listings = JSON.stringify({ listings: sites("abcde").map(({ url, title, text }) => ({ url, title, text })) });
  const whole = start("--lang", "en", "--page", "https://b.example/basil", "--page", "https://c.example/basil", "--results", at("results.json", listings), "--volume", "grow basil indoors=800");
  assert.equal(whole.status, 0, whole.stdout + whole.stderr);
  assert.deepEqual([read().on, ...["ranking", "listings", "searches"].map((key) => [...new Set(days(key))])], [day(0), [day(0)], [day(0)], [day(0)]]);
});

test("a heading nobody searches and a question nobody answers are refused", () => {
  caught(part("A sad little pot"), /search page: nobody searches for "A sad little pot"/);
  const searches = [{ text: "grow basil indoors", kind: "volume", count: 900 }, { text: "why is my basil drooping", kind: "people-also-ask" }];
  caught({ page: { searches } }, /search page: people are shown "why is my basil drooping"/);
  assert.doesNotMatch(run({ page: { searches, covered: { "why is my basil drooping": "Too much water." } }, ...droop }).out, /search page:/);
  caught({ page: { searches, covered: { "why is my basil drooping": "Wet roots can rot." } } }, /no heading in the article asks it/);
  caught({ page: { searches, covered: { "why is my basil drooping": "Too much water." } }, ...swap("See [pots]", "## Why is my basil drooping?\n\nYou come home and there it hangs.\n\nToo much water.\n\nSee [pots]") }, /first paragraph under its heading/);
  caught({ page: { searches, covered: { "why is my basil drooping": "It wants a bigger pot." } } }, /those words are not in it/);
});

test("an answer right under its heading counts as its first paragraph", () => {
  const searches = [{ text: "grow basil indoors", kind: "volume", count: 900 }, { text: "why is my basil drooping", kind: "people-also-ask" }];
  const tight = swap("See [pots]", "## Why is my basil drooping?\nToo much water. Lift the pot, and if it is heavy, wait.\n\nSee [pots]");
  assert.doesNotMatch(run({ page: { searches, covered: { "why is my basil drooping": "Too much water." } }, ...tight }).out, /search page:/);
});

test("the limits on answers, original headings and demand hold at the edge", () => {
  const found = (research, text) => researchProblems({ path: "a.md", query: "grow basil", ...research }, "a.md", text).join("\n");
  const searches = [{ text: "why is my basil drooping", kind: "people-also-ask" }];
  const answer = (count) => found({ searches, covered: { [searches[0].text]: "Too much water. word" } }, `## Why is my basil drooping?\n\nToo much water. ${"word ".repeat(count - 3).trim()}\n`);
  assert.doesNotMatch(answer(60), /Google shows about/);
  assert.match(answer(61), /has 61 words, Google shows about 60/);
  const known = [{ text: "basil light", kind: "autocomplete" }];
  const heads = (own, all) => found({ searches: known }, Array.from({ length: all }, (_, index) => index < own ? `## Sad pot ${index}\n` : `## Basil light ${index}\n`).join("\n"));
  for (const [own, all] of [[1, 4], [1, 9], [2, 10]]) assert.doesNotMatch(heads(own, all), /match no search, the limit/);
  for (const [own, all] of [[2, 9], [3, 10]]) assert.match(heads(own, all), new RegExp(`${own} of ${all} headings match no search, the limit is ${own - 1}`));
  const demand = (kind, count) => found({ searches: [{ text: "grow basil", kind, count }] }, "# A\n");
  for (const [kind, count] of [["volume", 0], ["volume", -1], ["search-console", undefined], ["autocomplete", 50]]) assert.match(demand(kind, count), /no search has a count/);
  for (const kind of ["volume", "search-console"]) assert.doesNotMatch(demand(kind, 1), /no search has a count/);
});

test("a page is not a list of typed questions", () => {
  const ask = (mark) => Array.from({ length: 6 }, (_, index) => `${mark} How often do I water pot ${index + 1}?\n\nWhen it feels light.\n\n`).join("");
  caught(swap("See [pots]", ask("##") + "See [pots]"), /parts have a question for a title/);
  assert.doesNotMatch(run(swap("See [pots]", "## Questions people ask\n\n" + ask("###") + "See [pots]")).out, /parts have a question for a title/);
});

test("a heading that only shares the main search matches nothing", () => {
  const searches = [{ text: "bible verses for new year", kind: "volume", count: 1 }, { text: "bible verses for grief", kind: "volume", count: 1 }];
  assert.equal(searchFor("Somebody is missing this New Year", searches, "bible verses for new year"), undefined);
  assert.equal(searchFor("Bible verses for grief at New Year", searches, "bible verses for new year").text, "bible verses for grief");
});

test("two quotations with nothing between them are refused", () => {
  const quote = "> Basil likes warm feet and a dry collar.\n>\n> Garden Book, page 12\n\n";
  caught(swap("A 2019 study", quote + "A 2019 study"), /quotes: two quotations with nothing between them/);
  assert.doesNotMatch(run(swap("A 2019 study", "And once more, for the tired:\n\n" + quote + "A 2019 study")).out, /quotes:/);
});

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
  assert.doesNotMatch(run(first({ date: "2026", readOn: "2026-11-30" })).out, /search page:/);
  assert.doesNotMatch(run(first({ read: "listing", posts: undefined, replies: undefined, date: undefined })).out, /search page:/);
});

test("a need is only left to a page that exists", () => {
  const need = "how to cut it without killing it";
  caught({ page: { skipped: { [need]: "Our page on cutting answers this, see /nowhere/ for it" } } }, /the article leaves "how to cut it without killing it" to \/nowhere\/, which is not in the list of pages/);
  assert.doesNotMatch(run({ page: { skipped: { [need]: "Our page on cutting answers this, see /cut-basil/ for it" } } }).out, /search page:/);
});

test("the search page command looks up the page a skipped need is left to", () => {
  let record;
  const need = "how to cut it without killing it";
  const check = (place, ...more) => {
    run({ page: { skipped: { [need]: `Our page on cutting answers this, see ${place} for it` } }, record: (one) => { record = one.search.page; } });
    const folder = dirname(record);
    const { status, stdout, stderr } = spawnSync("node", [command, join(folder, "article.md"), "--record", record, "--check", ...more.map((one) => (one.startsWith("--") ? one : join(folder, one)))], { encoding: "utf8" });
    return { code: status, out: stdout + stderr };
  };
  const sound = check("/cut-basil/", "--pages", "pages.tsv");
  assert.equal(sound.code, 0, sound.out);
  assert.doesNotMatch(sound.out, /not checked/);
  const lost = check("/nowhere/", "--pages", "pages.tsv");
  assert.equal(lost.code, 1, lost.out);
  assert.match(lost.out, /to \/nowhere\/, which is not in the list of pages/);
  const unread = check("/nowhere/");
  assert.equal(unread.code, 0, unread.out);
  assert.match(unread.out, /not checked: whether our pages named in skipped exist, --pages is missing/);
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

test("the command checks a record and names what is missing", () => {
  const folder = mkdtempSync(join(tmpdir(), "page-")), file = join(folder, "a.md");
  writeFileSync(file, "# A\n");
  const missing = spawnSync("node", [command, file, "--record", join(folder, "none.json"), "--check"], { encoding: "utf8" });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /nobody researched this article/);
});

test("a volume is a count in plain digits, or nothing is looked up and nothing is written", () => {
  const folder = mkdtempSync(join(tmpdir(), "page-")), file = join(folder, "a.md"), record = join(folder, "search.json");
  writeFileSync(file, "# A\n");
  for (const count of ["", "0x10", "1e3", "-5", "6,600", "many"]) {
    const out = spawnSync("node", [command, file, "--record", record, "--lang", "en", "--country", "us", "--query", "meal plan", "--volume", "meal plan=" + count], { encoding: "utf8" });
    assert.equal(out.status, 1);
    assert.match(out.stderr, /--volume takes "words=count" with the count in plain digits/);
    assert.equal(existsSync(record), false);
  }
});

test("the command in ARTICLE.md asks for everything a first record needs", () => {
  const page = readFileSync(join(import.meta.dirname, "../../skills/growth/thulolab-seo/ARTICLE.md"), "utf8");
  const printed = /^node .*search-page\.ts .*--results .*$/m.exec(page)[0];
  for (const flag of ["--lang", "--country", "--query", "--results", "--page", "--volume", "--learned"]) assert.ok(printed.includes(`${flag} `), flag);
});

test("the command without a file explains how to start it", () => {
  const { status, stderr } = spawnSync("node", [command], { encoding: "utf8" });
  assert.equal(status, 2);
  assert.match(stderr, /usage: search-page\.ts article\.md --record/);
});
