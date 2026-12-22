import test from "node:test";
import assert from "node:assert/strict";
import { Doc } from "../../scripts/lib/seo/doc.ts";
import { PAGE_RULES } from "../../scripts/lib/seo/rules-page.ts";
import { ctx } from "./seo-site-helpers.mjs";

const rule = (id) => PAGE_RULES.find((r) => r.id === id);

test("the X card must repeat the Open Graph title, text and picture", () => {
  const head = '<link rel="canonical" href="https://example.test/x/"><meta property="og:title" content="One"><meta name="twitter:title" content="Two"><meta property="og:image" content="https://example.test/a.jpg"><meta name="twitter:image" content="https://example.test/b.jpg">';
  const out = rule("social.open-graph").run(new Doc("/x/", "<html><head>" + head + "</head></html>"), ctx).join("\n");
  assert.match(out, /og:title and twitter:title differ/);
  assert.match(out, /og:image and twitter:image differ/);
});

test("a page's feed link must be in its own language", () => {
  const html = '<html><head><link rel="canonical" href="https://example.test/es/x/"><link rel="alternate" type="application/rss+xml" href="/rss.xml"><link rel="alternate" type="application/atom+xml" href="/es/atom.xml"></head></html>';
  assert.match(rule("meta.feed-links").run(new Doc("/es/x/", html), ctx).join("\n"), /rss\.xml is not in the page's language \(es\)/);
});

const article = (main) => '<html><head><meta property="og:type" content="article"><link rel="canonical" href="https://example.test/x/"></head><body><main id="main">' + main + "</main></body></html>";
const doc = (url, type = "article") => new Doc(url, '<html><head><meta property="og:type" content="' + type + '"></head></html>');

test("a guide needs 4 links in its own text; the read-next list does not count for them", () => {
  const c = { ...ctx, docs: new Map([["/a/", doc("/a/")], ["/b/", doc("/b/")], ["/c/", doc("/c/")]]) };
  const related = '<aside><ul><li><a href="/a/">A</a></li><li><a href="/b/">B</a></li><li><a href="/c/">C</a></li></ul></aside>';
  const run = (html) => rule("links.articles").run(new Doc("/x/", html), c).join("\n");
  const two = article('<p><a href="/a">One</a> and <a href="/b">Two</a> <a href="https://apps.apple.com/app/id1">App</a></p>' + related);
  assert.match(run(two), /2 contextual internal links/);
  const four = article('<p><a href="/a">One</a> <a href="/b">Two</a> <a href="/c">Three</a> <a href="/d">Four</a> <a href="https://apps.apple.com/app/id1">App</a></p>' + related);
  assert.equal(run(four), "");
  const noRelated = article('<p><a href="/a">One</a> <a href="/b">Two</a> <a href="/c">Three</a> <a href="/d">Four</a> <a href="https://apps.apple.com/app/id1">App</a></p>');
  assert.match(run(noRelated), /related-articles list/);
  assert.match(run(four.replace("https://apps.apple.com/app/id1", "/support/")), /no App Store link/);
});

test("a hero image must load eagerly; thumbnails in a list may be lazy after the first row only", () => {
  const hero = '<main><header><figure><img src="/a.webp" width="400" height="300" alt="x" loading="lazy"></figure></header></main>';
  assert.match(rule("perf.image-loading").run(new Doc("/x", hero), ctx).join("\n"), /first image and lazy-loaded/);
  const cards = (loading) => "<main><ul>" + Array.from({ length: 14 }, (_, i) => `<li><img src="/c${i}.webp" width="700" height="906" alt="" loading="${loading(i)}"></li>`).join("") + "</ul></main>";
  assert.deepEqual(rule("perf.image-loading").run(new Doc("/x", cards((i) => (i < 4 ? "eager" : "lazy"))), ctx), []);
  assert.match(rule("perf.image-loading").run(new Doc("/x", cards(() => "eager")), ctx).join("\n"), /thumbnail 13 and not loading="lazy"/);
});
