import test from "node:test";
import assert from "node:assert/strict";
import { Context } from "../../scripts/lib/content-context.ts";
import { Doc } from "../../scripts/lib/content-doc.ts";
import {
  externalLinks, head, images, jsonldFaq, jsonldHonest, jsonldSyntax, length, markdownLeak, structure,
} from "../../scripts/lib/content-pages.ts";
import { architecture, uniqueMeta } from "../../scripts/lib/content-site.ts";

function page(url = "/x/", main = "<h1>Title here</h1><h2>A</h2><p>one</p><h2>B</h2><p>two</p>", title = "A fair title for a page", description = "d".repeat(130), extra = "", lang = "en") {
  return new Doc(url, '<html lang="' + lang + '"><head><title>' + title + '</title><meta name="description" content="' + description + '">' + extra + '</head><body><main id="main">' + main + "</main></body></html>");
}

function ctxFor(...docs) {
  const ctx = new Context([], { today: "2026-12-21" });
  ctx.docs = Object.fromEntries(docs.map((d) => [d.url, d]));
  return ctx;
}

function run(rule, doc, articles = ["/x/"]) {
  const ctx = ctxFor(doc);
  ctx.articles = Object.fromEntries(articles.map((a) => [a, {}]));
  return rule(doc, ctx).map(([, m]) => m);
}

test("length: thin and bloated", () => {
  assert.ok(run(length, page("/x/", "<h1>T</h1>" + "<p>word</p>".repeat(100))).some((m) => m.includes("thin content") && m.includes("the floor is 600")));
  assert.ok(run(length, page("/x/", "<p>" + "word ".repeat(6000) + "</p>")).some((m) => m.includes("the ceiling is 5000")));
  assert.deepEqual(run(length, page("/x/", "<p>" + "word ".repeat(700) + "</p>")), []);
});

test("length: utility pages are exempt", () => {
  assert.deepEqual(run(length, page("/support/", "<p>short</p>")), []);
});

test("head: hubs need a title and description of the right size", () => {
  const found = run(head, page("/guides/", undefined, "x", "short"), []);
  assert.equal(found.length, 2);
});

test("head: articles are checked at the source", () => {
  assert.deepEqual(run(head, page("/x/", undefined, "x", "short")), []);
});

test("structure: two h1s, missing h2s and jumps", () => {
  const found = run(structure, page("/x/", "<h1>A</h1><h1>B</h1><h4>deep</h4>"));
  assert.ok(found.some((m) => m.includes("2 h1 elements")));
  assert.ok(found.some((m) => m.includes("0 h2 sections")));
  assert.ok(found.some((m) => m.includes("jumps from h1 to h4")));
});

test("structure: a clean page passes", () => {
  assert.deepEqual(run(structure, page()), []);
});

test("leak: markdown and shortcodes showing", () => {
  assert.ok(run(markdownLeak, page("/x/", "<p>See [a](/b/) now</p>")).some((m) => m.includes("markup that did not render")));
  assert.ok(run(markdownLeak, page("/x/", "<p>{{verse PSA 1:1}}</p>")).some((m) => m.includes("markup that did not render")));
  assert.deepEqual(run(markdownLeak, page("/x/", '<p>See <a href="/b/">a</a> now</p>')), []);
});

test("images: alt rules", () => {
  const found = run(images, page("/x/", '<img src="/a.png"><img src="/b.png" alt="image of a lamp"><img src="/c.png" alt="' + "x".repeat(130) + '"><img src="/d.png" alt="">'));
  assert.equal(found.length, 3);
});

test("links: hidden and tracked external links", () => {
  const main = '<a href="https://example.com/?utm_source=a">x</a><span aria-hidden="true"><a href="https://spam.example/">y</a></span><a href="http://plain.example/">z</a>';
  const found = run(externalLinks, page("/x/", main));
  assert.equal(found.length, 3);
});

test("links: Apple Support links pass", () => {
  assert.deepEqual(run(externalLinks, page("/x/", '<a href="https://support.apple.com/guide/iphone/">Apple</a>')), []);
});

const ld = (payload) => '<script type="application/ld+json">' + payload + "</script>";

test("jsonld: required properties and parse errors", () => {
  const found = run(jsonldSyntax, page("/x/", undefined, undefined, undefined, ld('{"@context":"https://schema.org","@type":"Article","headline":"x"}') + ld("{nope")));
  assert.ok(found.some((m) => m.includes("Article JSON-LD lacks datePublished")));
  assert.ok(found.some((m) => m.includes("does not parse")));
});

test("jsonld: FAQ text must be on the page", () => {
  const faq = '{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Why?","acceptedAnswer":{"@type":"Answer","text":"Because it helps."}}]}';
  assert.deepEqual(run(jsonldFaq, page("/x/", "<h3>Why?</h3><p>Because it helps.</p>", undefined, undefined, ld(faq))), []);
  const found = run(jsonldFaq, page("/x/", "<h3>Why?</h3><p>Another reason.</p>", undefined, undefined, ld(faq)));
  assert.ok(found.some((m) => m.includes("answer is not visible")));
});

test("jsonld: breadcrumbs must point at built pages", () => {
  const crumbs = '{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Gone","item":"https://example.test/gone/"}]}';
  assert.ok(run(jsonldHonest, page("/x/", undefined, undefined, undefined, ld(crumbs))).some((m) => m.includes("/gone/ is not a built page")));
});

test("site: shared titles are refused", () => {
  const a = page("/a/", undefined, "Same title here"), b = page("/b/", undefined, "Same title here");
  const found = uniqueMeta(ctxFor(a, b)).map(([, m]) => m);
  assert.ok(found.some((m) => m.includes("title is shared with 1 other")));
});

test("site: orphans and deep pages", () => {
  const home = page("/", '<a href="/a/">a</a>');
  const a = page("/a/", '<a href="/b/">b</a>');
  const b = page("/b/", '<a href="/c/">c</a>');
  const c = page("/c/", '<a href="/d/">d</a>');
  const d = page("/d/", "<p>end</p>");
  const orphan = page("/lost/", "<p>nobody links here</p>");
  const found = architecture(ctxFor(home, a, b, c, d, orphan)).map(([, m]) => m);
  assert.ok(found.some((m) => m.includes("/d/: 4 clicks from the home page, the limit is 3")));
  assert.ok(found.some((m) => m.includes("/lost/: no path of links reaches")));
});
