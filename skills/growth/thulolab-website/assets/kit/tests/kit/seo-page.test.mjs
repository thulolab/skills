import test from "node:test";
import assert from "node:assert/strict";
import { Doc } from "../../scripts/lib/seo/doc.ts";
import { ctx, rule, errors, GOOD } from "./seo-helpers.mjs";

test("html.structure fails a page with no doctype, a late charset and a blocked zoom", () => {
  assert.deepEqual(errors("html.structure", GOOD), []);
  const bad = '<html lang="en"><head><title>x</title><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no"></head><body></body></html>';
  const out = errors("html.structure", bad).join("\n");
  assert.match(out, /no doctype/);
  assert.match(out, /charset> is not the first element/);
  assert.match(out, /blocks zoom/);
});

test("html.lang accepts es-419 and fails a page whose language disagrees with its folder", () => {
  assert.deepEqual(errors("html.lang", GOOD.replace('lang="en"', 'lang="es-419"'), "/es/x/"), []);
  assert.match(errors("html.lang", GOOD, "/es/x/").join(), /but the URL is in es/);
});

test("meta.canonical fails a tracking parameter, another page, and a second canonical", () => {
  const page = (c) => GOOD.replace(/<link rel="canonical"[^>]*>/, c);
  assert.deepEqual(errors("meta.canonical", GOOD), []);
  assert.match(errors("meta.canonical", page('<link rel="canonical" href="https://example.test/x/?utm_source=a">')).join(), /tracking parameter/);
  assert.match(errors("meta.canonical", page('<link rel="canonical" href="https://example.test/y/">')).join(), /not the page's own URL/);
  assert.match(errors("meta.canonical", page('<link rel="canonical" href="https://example.test/x/"><link rel="canonical" href="https://example.test/x/">')).join(), /2 canonical links/);
});

test("meta.title and meta.description fail outside their ranges", () => {
  assert.deepEqual(errors("meta.title", GOOD), []);
  assert.match(errors("meta.title", GOOD.replace(/<title>[^<]*/, "<title>" + "x".repeat(70))).join(), /70 characters, the limit is 60/);
  assert.deepEqual(errors("meta.description", GOOD), []);
  assert.match(errors("meta.description", GOOD.replace(/content="What the Bible[^"]*"/, 'content="Short."')).join(), /write 120 to 155/);
  assert.match(errors("meta.description", GOOD.replace(/content="What the Bible[^"]*"/, 'content="' + "x".repeat(160) + '"')).join(), /160 characters/);
});

test("a11y rules fail a skipped heading level, missing alt, size and filler alt, a generic link and an unsafe new tab", () => {
  assert.deepEqual(errors("a11y.headings", GOOD), []);
  assert.match(errors("a11y.headings", "<h1>a</h1><h3>b</h3>").join(), /jumps from h1 to h3/);
  const imgs = errors("a11y.images", '<img src="/a.webp"><img src="/b.webp" alt="Image of a cat" width="1" height="1">').join("\n");
  assert.match(imgs, /no alt attribute/);
  assert.match(imgs, /no width and height/);
  assert.match(imgs, /Screen readers already say/);
  assert.match(errors("a11y.links", '<a href="/x/">click here</a>').join(), /says nothing about the target/);
  assert.match(errors("a11y.links", '<a href="https://e.com/" target="_blank">e</a>').join(), /noopener/);
});

test("a11y.controls fails an unlabelled field, a duplicate id, a dead jump link and an unnamed button", () => {
  const out = errors("a11y.controls", '<input type="text" name="q"><p id="a"></p><p id="a"></p><a href="#nowhere">x</a><button></button>').join("\n");
  assert.match(out, /has no label/);
  assert.match(out, /id="a" is used 2 times/);
  assert.match(out, /no element with that id/);
  assert.match(out, /<button> has no name/);
});

test("a11y.landmarks and a11y.article-meta fail a page with no main and an article with no byline", () => {
  assert.deepEqual(errors("a11y.landmarks", GOOD), []);
  assert.match(errors("a11y.landmarks", "<body><h1>x</h1></body>").join("\n"), /no <header> landmark[\s\S]*0 <main> elements/);
  const article = (extra) => '<html><head><meta property="og:type" content="article"><meta property="article:published_time" content="2026-12-01"></head><body><main><time datetime="2026-12-01">1 December 2026</time>' + extra + "</main></body></html>";
  assert.match(errors("a11y.article-meta", article("")).join(), /no visible byline/);
  assert.deepEqual(errors("a11y.article-meta", article('<p class="byline">By Thulolab</p>')), []);
  assert.deepEqual(errors("a11y.article-meta", article("<p>Por Thulolab</p>")), []);
});

test("social rules name each missing tag", () => {
  const og = rule("social.open-graph").run(new Doc("/x/", GOOD), ctx).join("\n");
  for (const k of ["og:type", "og:image", "og:image:alt", "og:locale"]) assert.match(og, new RegExp("missing " + k));
  assert.match(rule("social.twitter").run(new Doc("/x/", GOOD), ctx).join(), /missing twitter:card/);
});

test("jsonld rules fail a wrong context, a relative url and a rating nobody can see", () => {
  const ld = (o) => GOOD.replace("</head>", '<script type="application/ld+json">' + JSON.stringify(o) + "</script></head>");
  assert.match(errors("jsonld.syntax", ld({ "@context": "http://example.com", "@type": "WebPage", url: "/x/" })).join("\n"), /@context/);
  assert.match(errors("jsonld.syntax", ld({ "@context": "https://schema.org", "@type": "WebPage", url: "/x/" })).join("\n"), /not absolute/);
  assert.match(errors("jsonld.honest", ld({ "@context": "https://schema.org", "@type": "AggregateRating", ratingValue: 5 })).join(), /no visible rating/);
  assert.match(errors("jsonld.entities", ld({ "@context": "https://schema.org", "@type": "WebPage", url: "https://example.test/x/" })).join("\n"), /no Organization schema/);
});

test("jsonld.article fails an article whose schema lacks the properties the page shows", () => {
  const page = '<html><head><meta property="og:type" content="article"><link rel="canonical" href="https://example.test/x/"><script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@type": "Article", headline: "Other", mainEntityOfPage: "https://example.test/x/" }) + "</script></head><body><main><h1>Real</h1></main></body></html>";
  const out = errors("jsonld.article", page).join("\n");
  assert.match(out, /BlogPosting lacks datePublished/);
  assert.match(out, /headline "Other" differs from the visible H1 "Real"/);
});

test("links rules fail a tracking parameter, plain http, a local host and an article with outside links", () => {
  assert.match(errors("links.internal", '<a href="/x/?utm_source=a">x</a>').join(), /tracking parameter/);
  assert.match(errors("links.external", '<a href="http://example.com/">x</a><a href="https://localhost:3000/">y</a>').join("\n"), /plain http[\s\S]*local or staging host/);
  const article = '<html><head><meta property="og:type" content="article"></head><body><main><p><a href="/a/">A</a><a href="https://example.com/x">out</a></p></main></body></html>';
  assert.match(errors("links.articles", article).join("\n"), /links outside Example, Thulolab and Apple/);
});

test("content.keywords fails one word that fills the page", () => {
  const words = Array(400).fill("verses").join(" ");
  assert.match(errors("content.keywords", GOOD.replace("</main>", "<p>" + words + " and some other text.</p></main>")).join(), /"verses" is/);
});

test("content.structure and content.readability fail two h1s and a page whose sentences run long", () => {
  assert.deepEqual(errors("content.structure", GOOD), []);
  assert.match(errors("content.structure", GOOD.replace("</main>", "<h1>again</h1></main>")).join(), /2 <h1> elements/);
  const long = '<html><head><meta property="og:type" content="article"></head><body><main><p>' + Array(60).fill("word").join(" ") + ". " + Array(60).fill("word").join(" ") + ".</p></main></body></html>";
  assert.match(errors("content.readability", long).join(), /sentences average/);
});

test("perf and media rules fail a heavy page, a blocking script pair, a camera file name and an unsized hero", () => {
  assert.match(errors("perf.html", "<html><head><script src='/a.js'></script><script src='/b.js'></script></head><body></body></html>").join(), /2 render-blocking scripts/);
  ctx.headersText = "/*\n  X-Frame-Options: DENY";
  assert.match(errors("perf.html", '<html><head><script src="https://evil.example/x.js" async></script></head></html>').join(), /not allowed by the Content-Security-Policy/);
  ctx.headersText = "";
  assert.match(errors("media.names", '<img src="/a/IMG_1234.jpg" alt="x">').join(), /capitals/);
  assert.match(errors("media.video", "<video src='/a.mp4'></video>").join("\n"), /no poster[\s\S]*no VideoObject/);
});

test("i18n.pages fails a translated page that keeps the English title", () => {
  const en = new Doc("/x/", GOOD);
  const es = '<html lang="es"><head><title>Bible Verses About Peace: What They Say</title><meta name="description" content="x"><link rel="alternate" hreflang="en" href="https://example.test/x/"></head></html>';
  const out = rule("i18n.pages").run(new Doc("/es/x/", es), { ...ctx, docs: new Map([["/x/", en]]) });
  assert.match(out.join(), /title is identical to the en page/);
});

test("analytics.tags and trust.footer fail a page with no analytics script and a footer without Privacy", () => {
  assert.match(errors("analytics.tags", GOOD).join(), /ga.js \(GA4\) is not loaded/);
  assert.deepEqual(errors("analytics.tags", GOOD.replace("</head>", '<script src="/ga.js" defer></script></head>')), []);
  assert.match(errors("trust.footer", GOOD.replace("<footer></footer>", '<footer><a href="/support/">Support</a></footer>')).join(), /no link to Privacy/);
  assert.deepEqual(errors("trust.footer", GOOD.replace("<footer></footer>", '<footer><a href="/support/">Support</a><a href="https://thulolab.com/privacy">Privacy</a></footer>')), []);
});

test("a link with no text is not named by an image in a later link; an ICO favicon passes", () => {
  assert.match(errors("a11y.links", '<a href="/a/"></a><a href="/b/"><img src="/x.png" alt="Badge"></a>').join(), /\/a\/.*no accessible name/);
  assert.deepEqual(errors("a11y.links", '<a href="/b/"><img src="/x.png" alt="Badge"></a>'), []);
  const head = (links) => GOOD.replace("</head>", links + "</head>");
  assert.deepEqual(errors("meta.svg-ico-icon", head('<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/i.svg" type="image/svg+xml">')), []);
  assert.match(errors("meta.svg-ico-icon", head('<link rel="icon" href="/i.png" type="image/png">')).join("\n"), /no SVG icon[\s\S]*no ICO fallback/);
});

const tabbed = (inside, skip = '<a href="#main">Skip to content</a>', main = '<main id="main" tabindex="-1">') => "<body>" + skip + '<header><a href="/">Home</a></header><nav></nav>' + main + inside + "</main><footer></footer></body>";

test("a11y.controls passes a page whose first Tab stop is the skip link, and a11y.landmarks a main that takes the focus", () => {
  const page = tabbed('<div role="region" aria-label="Table: Week"></div><div role="region" aria-labelledby="other"></div><table><tr><td></td><th>Week</th></tr></table>');
  assert.deepEqual(errors("a11y.controls", page), []);
  assert.deepEqual(errors("a11y.landmarks", page), []);
});

test("a11y.controls fails a page with no skip link, or with something Tab reaches before it", () => {
  for (const skip of ["", '<a href="/news/">News</a><a href="#main">Skip</a>', '<button>Menu</button><a href="#main">Skip</a>']) assert.match(errors("a11y.controls", tabbed("", skip)).join("\n"), /first thing Tab reaches/);
});

test("a11y.landmarks fails a main that the skip link can't move the focus to", () => {
  for (const main of ['<main id="main">', '<main tabindex="-1">', '<main id="content" tabindex="-1">']) assert.match(errors("a11y.landmarks", tabbed("", undefined, main)).join("\n"), /tabindex="-1"/);
});

test("a11y.controls fails a region with no name, two regions with one name, and an empty table heading", () => {
  const out = (inside) => errors("a11y.controls", tabbed(inside)).join("\n");
  assert.match(out('<div role="region"></div>'), /a scrolling region has no name/);
  assert.match(out('<div role="region" aria-label="Table"></div><div role="region" aria-label="Table"></div>'), /two regions are both called “Table”/);
  assert.match(out("<table><tr><th> </th><th>Week</th></tr></table>"), /empty table heading/);
});
