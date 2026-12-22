import test from "node:test";
import assert from "node:assert/strict";
import { BODY, context, make, messages } from "./content-helpers.mjs";
import { articleBody, faq, frontMatter, headingOrder, language, linkHygiene, readiness, unique } from "../../scripts/lib/content-source.ts";

test("front matter: a complete page passes", () => {
  assert.deepEqual(messages(frontMatter, make()), []);
});

test("front matter: missing keys are named", () => {
  const found = messages(frontMatter, make("pray-first", BODY, { lede: null, updated_text: null }));
  assert.ok(found.some((m) => m.includes("lacks lede")));
  assert.ok(found.some((m) => m.includes("lacks updated_text")));
});

test("front matter: title and description lengths", () => {
  const found = messages(frontMatter, make("x", BODY, { title: "x".repeat(61), description: "short" }));
  assert.ok(found.some((m) => m.includes("title is 61 characters") && m.includes("10 to 60")));
  assert.ok(found.some((m) => m.includes("description is 5 characters") && m.includes("120 to 155")));
});

test("front matter: quoted values would print on the page", () => {
  const found = messages(frontMatter, make("pray-first", BODY, { title: '"Praying before you scroll | Example"' }));
  assert.ok(found.some((m) => m.includes("starts with a quotation mark")));
});

test("front matter: a short lede is not an introduction", () => {
  const found = messages(frontMatter, make("pray-first", BODY, { lede: "Too short to answer anything." }));
  assert.ok(found.some((m) => m.includes("lede has 5 words")));
});

test("front matter: description must share a keyword with the title", () => {
  const found = messages(frontMatter, make("pray-first", BODY, { description: "Completely unrelated sentence about gardens and vegetables that is long enough to pass the length check by itself." }));
  assert.ok(found.some((m) => m.includes("shares no keyword")));
});

test("front matter: dates", () => {
  let found = messages(frontMatter, make("pray-first", BODY, { published: "2026-12-20", updated: "2026-12-19", updated_text: "19 December 2026" }));
  assert.ok(found.some((m) => m.includes("updated 2026-12-19 is before published")));
  found = messages(frontMatter, make("pray-first", BODY, { updated: "2027-03-01", updated_text: "1 March 2027" }));
  assert.ok(found.some((m) => m.includes("is in the future")));
  found = messages(frontMatter, make("pray-first", BODY, { published: "2027-03-01", updated: "2027-03-01", updated_text: "1 March 2027" }));
  assert.ok(!found.some((m) => m.includes("is in the future")));
  found = messages(frontMatter, make("pray-first", BODY, { updated_text: "3 March 2025" }));
  assert.ok(found.some((m) => m.includes("does not show the updated date")));
  found = messages(frontMatter, make("pray-first", BODY, { published: "20 December" }));
  assert.ok(found.some((m) => m.includes("is not YYYY-MM-DD")));
});

test("front matter: path shape", () => {
  const found = messages(frontMatter, make("pray-first", BODY, { path: "Pray_First" }));
  assert.ok(found.some((m) => m.includes("must be lowercase ASCII")));
});

test("uniqueness: same title in one language is refused", () => {
  const a = make("one"), b = make("two");
  const found = unique(a, context([a, b])).map(([, m]) => m);
  assert.ok(found.some((m) => m.includes("title is the same as content/two.md")));
});

test("uniqueness: same title in two languages is allowed", () => {
  const a = make("one"), b = make("uno", undefined, { lang: "es", path: "/es/uno/" });
  const found = unique(a, context([a, b])).map(([, m]) => m).filter((m) => m.includes("title"));
  assert.deepEqual(found, []);
});

test("language: Spanish pages live under es", () => {
  const found = messages(language, make("uno", undefined, { lang: "es" }));
  assert.ok(found.some((m) => m.includes("lacks the /es/ prefix")));
});

test("language: related and alternates must exist", () => {
  const found = messages(language, make("pray-first", BODY, { related: "/missing/", alternates: "en=/pray-first/ es=/es/nada/" }));
  assert.ok(found.some((m) => m.includes("related /missing/ points at no page")));
  assert.ok(found.some((m) => m.includes("alternates es=/es/nada/ points at no page")));
});

test("headings: h1 skips and repeats", () => {
  const found = messages(headingOrder, make("h", "# Title\n\n## A\n\n#### Deep\n\n## A\n"));
  assert.ok(found.some((m) => m.includes("H1 in the body")));
  assert.ok(found.some((m) => m.includes("jumps from h2 to h4")));
  assert.ok(found.some((m) => m.includes('heading "A" is repeated')));
});

test("headings: a clean outline passes", () => {
  assert.deepEqual(messages(headingOrder, make()), []);
});

test("links: generic, http, tracking and missing targets", () => {
  const body = "[click here](/pray-first/) and [Apple](http://support.apple.com/x) and [site](https://example.test/?utm_source=a) and [gone](/not-a-page/)\n";
  const found = messages(linkHygiene, make("pray-first", body));
  assert.ok(found.some((m) => m.includes("says nothing about the target")));
  assert.ok(found.some((m) => m.includes("is plain http")));
  assert.ok(found.some((m) => m.includes("tracking parameter")));
  assert.ok(found.some((m) => m.includes("/not-a-page/ points at no page")));
});

test("readiness: placeholders, invisible characters and long paragraphs", () => {
  const body = "TODO write this\n\nzero\u200bwidth\n\n" + "word ".repeat(170) + "\n";
  const found = messages(readiness, make("pray-first", body));
  assert.ok(found.some((m) => m.includes('placeholder text "TODO"')));
  assert.ok(found.some((m) => m.includes("invisible character")));
  assert.ok(found.some((m) => m.includes("a paragraph is 170 words")));
});

test("readiness: lowercase todo in Spanish is allowed", () => {
  assert.deepEqual(messages(readiness, make("pray-first", "Es todo lo que hay.\n")), []);
});

test("article body: two sections and keywords", () => {
  const found = messages(articleBody, make("pray-first", "One paragraph about gardens only.\n", { lede: "Gardens grow in spring when the rain returns and the ground softens enough to dig the rows." }));
  assert.ok(found.some((m) => m.includes("0 sections")));
  assert.ok(found.some((m) => m.includes("none of the h1's keywords")));
});

test("faq: needs three answered questions", () => {
  const found = messages(faq, make("pray-first", "## Questions\n\n### One thing?\n\nAn answer that is plenty long enough to count as one, since it runs well past the eighty character floor of the check.\n"));
  assert.ok(found.some((m) => m.includes("1 answered questions")));
});

test("faq: answers are plain paragraphs and questions end in a mark", () => {
  const body = "## Questions\n\n### Is it so\n\nAn answer that is plenty long enough to count as one, since it runs well past the eighty character floor of the check.\n\n### What list?\n\nThis answer is long enough to pass, since it runs well past the eighty character floor of the check.\n\n- item one\n";
  const found = messages(faq, make("pray-first", body));
  assert.ok(found.some((m) => m.includes("does not end with a question mark")));
  assert.ok(found.some((m) => m.includes("holds a list")));
});

test("faq: a trailing shortcode is not part of the answer", () => {
  assert.deepEqual(messages(faq, make("pray-first", BODY + "\n{{waitlist}}\n")), []);
});
