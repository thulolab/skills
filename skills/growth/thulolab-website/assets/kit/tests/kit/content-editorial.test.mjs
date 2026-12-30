import test from "node:test";
import assert from "node:assert/strict";
import { BODY, context, make, messages } from "./content-helpers.mjs";
import {
  EDITORIAL_RULES, GUIDE_MIN_WORDS, MAX_PER_DAY, MAX_SHARED_HEADING, VERSE_PAGE_MIN_WORDS,
  boilerplate, depth, duplicateText, editorial, freshness, overlap, pace, weekPace,
} from "../../scripts/lib/content-editorial.ts";
import { ownWords } from "../../scripts/lib/content-text.ts";

const sentence = (n, seed) => Array.from({ length: n }, (_, i) => seed + (i % 997)).join(" ");

test("depth: a guide under 1000 words is refused with the count", () => {
  const found = messages(depth, make("g", "## A\n\n" + sentence(300, "w") + "\n"));
  assert.ok(found.some((m) => m.includes("words of its own prose, the floor is 1000 for a guide")));
});

test("depth: a verse page needs 700", () => {
  const short = make("v", "## A\n\n" + sentence(650, "w") + "\n", { section: "verses" });
  assert.ok(messages(depth, short).some((m) => m.includes("the floor is 700 for a verse page")));
  const long = make("v", "## A\n\n" + sentence(720, "w") + "\n", { section: "verses" });
  assert.deepEqual(messages(depth, long), []);
});

test("depth: floors and shortcodes", () => {
  assert.deepEqual([GUIDE_MIN_WORDS, VERSE_PAGE_MIN_WORDS], [1000, 700]);
  const page = make("p", "{{verse PSA 46:10}}\n\n" + sentence(10, "w") + "\n");
  assert.equal(ownWords(page), ownWords(make("p", sentence(10, "w") + "\n")));
});

test("boilerplate: a heading on too many pages is refused but Questions is allowed", () => {
  const pages = Array.from({ length: MAX_SHARED_HEADING + 1 }, (_, i) => make("p" + i, "## Pray it in a breath\n\n" + sentence(30, "u" + i + "_") + "\n\n## Questions\n\n### Q" + i + "?\n\nanswer\n"));
  const found = messages(boilerplate, pages[0], pages);
  assert.ok(found.some((m) => m.includes('"Pray it in a breath" is on 7 pages, the limit is 6')));
  assert.ok(!found.some((m) => m.includes("Questions")));
});

test("boilerplate: paragraphs that open alike are refused", () => {
  const opening = "This long paragraph opens exactly the same way on two different pages of the site so it reads as copied. ";
  const a = make("a", "## A\n\n" + opening + "Then a tail about a.\n");
  const b = make("b", "## A\n\n" + opening + "Then a tail about b.\n");
  assert.ok(messages(boilerplate, a, [a, b]).some((m) => m.includes("open the same way as paragraphs of other pages")));
});

test("duplicate text: pages sharing a quarter of their runs are refused", () => {
  const shared = sentence(120, "same");
  const a = make("a", "## A\n\n" + shared + "\n\n" + sentence(40, "a") + "\n");
  const b = make("b", "## A\n\n" + shared + "\n\n" + sentence(40, "b") + "\n");
  assert.ok(messages(duplicateText, a, [a, b]).some((m) => m.includes("7-word runs also sit in the second, the limit is 15%")));
});

test("duplicate text: different languages do not compare", () => {
  const shared = sentence(120, "same");
  const a = make("a", shared + "\n");
  const b = make("b", shared + "\n", { lang: "es", path: "/es/b/" });
  assert.deepEqual(messages(duplicateText, a, [a, b]), []);
});

test("overlap: three shared verses are refused unless recorded", () => {
  const verses = (...refs) => refs.map((r) => "{{verse " + r + "}}").join("\n\n") + "\n";
  const a = make("a-page", verses("PSA 1:1", "PSA 1:2", "PSA 1:3", "PSA 1:4"));
  const b = make("b-page", verses("PSA 1:1", "PSA 1:2", "PSA 1:3", "ROM 1:1"));
  assert.ok(messages(overlap, a, [a, b]).some((m) => m.includes("quotes 3 of the same quotes as content/b-page.md")));
  const ctx = context([a, b]);
  ctx.reviewedPairs.add(["a-page", "b-page"].sort().join("|"));
  assert.deepEqual(overlap(a, ctx), []);
});

test("overlap: different verses pass", () => {
  const verses = (...refs) => refs.map((r) => "{{verse " + r + "}}").join("\n\n") + "\n";
  const a = make("a-page", verses("PSA 1:1", "PSA 1:2", "PSA 1:3"));
  const b = make("b-page", verses("ROM 8:1", "ROM 8:2", "ROM 8:3"));
  assert.deepEqual(messages(overlap, a, [a, b]), []);
});

test("pace: one day with too many pages is reported once", () => {
  const pages = Array.from({ length: MAX_PER_DAY + 1 }, (_, i) => make("d" + String(i).padStart(2, "0"), BODY, { published: "2026-12-25", updated: "2026-12-25" }));
  const hits = pages.flatMap((p) => messages(pace, p, pages));
  assert.equal(hits.length, 1);
  assert.ok(hits[0].includes("9 pages are published on 2026-12-25, the limit is 8"));
});

test("pace: days before the rule began are history", () => {
  const pages = Array.from({ length: 20 }, (_, i) => make("d" + String(i).padStart(2, "0"), BODY, { published: "2026-12-11" }));
  const rule = EDITORIAL_RULES.find((r) => r.id === "md.pace").check;
  assert.deepEqual(pages.flatMap((p) => messages(rule, p, pages)), []);
  const later = pages.map((_, i) => make("l" + String(i).padStart(2, "0"), BODY, { published: "2026-12-25", updated: "2026-12-25" }));
  assert.equal(later.flatMap((p) => messages(rule, p, later)).length, 1);
});

test("pace: a third article in one week is reported once, and translations count as one", () => {
  const on = (slug, published, alternates = "") => make(slug, BODY, { published, updated: published, alternates });
  const hits = (pages) => pages.flatMap((p) => messages(weekPace, p, pages));
  const two = [on("a", "2027-03-01"), on("b", "2027-03-07")];
  const pair = two.map((p) => p.path).join(" es=");
  assert.deepEqual(hits(two), []);
  assert.deepEqual(hits([...two, on("next-week", "2027-03-08")]), []);
  const three = hits([...two, on("c", "2027-03-03")]);
  assert.equal(three.length, 1);
  assert.match(three[0], /3 articles are published in the week of 2027-03-01, the limit is 2/);
  assert.deepEqual(hits([on("a", "2027-03-01", "en=" + pair), on("b", "2027-03-02", "en=" + pair), on("c", "2027-03-03")]), []);
});

test("freshness: a page untouched for 18 months is refused", () => {
  const old = make("o", BODY, { updated: "2025-01-01", published: "2025-01-01" });
  const found = freshness(old, context([old], "2026-12-21")).map(([, m]) => m);
  assert.ok(found.some((m) => m.includes("days ago")));
  assert.deepEqual(freshness(old, context([old], "2025-06-01")), []);
});

function editorialCheck(body, over = {}) {
  const full = body + "\nSee [the guide](/how-to-stop-doomscrolling/) for more.\n";
  return messages(editorial, make("e", full, over));
}

test("editorial: dashes in body and front matter", () => {
  assert.ok(editorialCheck("A thing \u2014 and another.\n").some((m) => m.includes("em or en dash")));
  assert.ok(editorialCheck("Plain.\n", { lede: "A lede \u2013 with a dash in it that is otherwise long enough to count as an introduction here today." }).some((m) => m.includes("lede has an em or en dash")));
});

test("editorial: stock phrases are named", () => {
  for (const phrase of ["Let us delve into it.", "It's not just a habit, it's a way of life.", "There is no noise, no rush, no pressure here.", "This is a game-changer.", "Whether you're new or not.", "At the end of the day it works."]) {
    assert.ok(editorialCheck(phrase + "\n").some((m) => m.includes("stock phrase")), phrase);
  }
});

test("editorial: plain sentences pass", () => {
  assert.deepEqual(editorialCheck("One breath before the app opens is a fair start.\n"), []);
});

test("editorial: outside links", () => {
  const found = editorialCheck("[a rival](https://example.com/page) and [Apple](https://support.apple.com/guide/iphone/) and [mail](mailto:hi@example.test)\n");
  assert.equal(found.filter((m) => m.includes("external link")).length, 1);
  assert.ok(found.some((m) => m.includes("https://example.com/page")));
});

test("editorial: a page must link another page", () => {
  assert.ok(messages(editorial, make("e", BODY)).some((m) => m.includes("no link in the body to another page")));
});
