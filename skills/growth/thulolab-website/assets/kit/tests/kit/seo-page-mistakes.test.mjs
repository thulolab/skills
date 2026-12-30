import test from "node:test";
import assert from "node:assert/strict";
import { Doc } from "../../scripts/lib/seo/doc.ts";
import { PAGE_RULES } from "../../scripts/lib/seo/rules-page.ts";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ctx, GOOD } from "./seo-helpers.mjs";

const png = (w, h, bytes) => { const b = Buffer.alloc(bytes); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
const assets = mkdtempSync(join(tmpdir(), "kit-assets-"));
mkdirSync(join(assets, "img"), { recursive: true });
writeFileSync(join(assets, "img/big.png"), png(1000, 500, 150_000));
writeFileSync(join(assets, "img/wide.png"), png(100, 50, 2_000));
const withHead = (extra, body = "") => GOOD.replace("</head>", extra + "</head>").replace("</main>", body + "</main>");
const ldPage = (o) => withHead('<script type="application/ld+json">' + JSON.stringify(o) + "</script>");
const articlePage = (extra = "") => '<html><head><meta property="og:type" content="article"><link rel="canonical" href="https://example.test/x/">' + extra + "</head><body><main><h1>One</h1></main></body></html>";
const PLANTED = {
  "html.structure": [GOOD.replace("<!doctype html>", ""), /no doctype/],
  "html.lang": [GOOD.replace('lang="en"', 'lang="xx-yy-zz"'), /is not a language code/],
  "meta.title": [GOOD.replace(/<title>[^<]*/, "<title>Hi"), /floor is 10/],
  "meta.description": [GOOD.replace(/<meta name="description"[^>]*>/, ""), /needs exactly one/],
  "meta.canonical": [GOOD.replace("https://example.test/x/", "http://example.test/x/"), /not an absolute https URL/],
  "meta.robots": [withHead('<meta name="robots" content="index, nofollow">'), /stops link discovery/],
  "meta.robots-limits": [withHead('<meta name="robots" content="index, follow">'), /lacks max-image-preview:large/],
  "meta.hreflang": [withHead('<link rel="alternate" hreflang="es" href="https://example.test/es/x/">'), /no hreflang x-default/],
  "meta.icons": [GOOD, /no <link rel=icon>/],
  "meta.svg-ico-icon": [GOOD, /no SVG icon/],
  "meta.manifest": [GOOD, /no <link rel="manifest">/],
  "meta.feed-links": [GOOD, /no RSS discovery link/],
  "meta.hints": [GOOD, /no <meta name="color-scheme"/],
  "meta.no-duplicates": [withHead('<meta name="theme-color" content="#000"><meta name="theme-color" content="#111">'), /theme-color appears 2 times/],
  "social.open-graph": [GOOD, /missing og:type/],
  "social.twitter": [GOOD, /missing twitter:card/],
  "jsonld.syntax": [ldPage({ "@context": "https://schema.org", "@type": "WebPage", url: "/x/" }), /not absolute/],
  "jsonld.entities": [ldPage({ "@context": "https://schema.org", "@type": "WebPage" }), /no Organization schema/],
  "jsonld.article": [articlePage(), /no BlogPosting \(or Article\) JSON-LD node/],
  "jsonld.honest": [ldPage({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, item: "https://example.test/other/" }] }), /breadcrumb ends at/],
  "a11y.landmarks": [GOOD.replace("<footer></footer>", ""), /no <footer> landmark/],
  "a11y.headings": [GOOD.replace("<h2>One</h2>", "<h4>One</h4>"), /jumps from h1 to h4/],
  "a11y.images": [withHead("", '<img src="/a.webp" width="1" height="1">'), /no alt attribute/],
  "a11y.links": [withHead("", '<a href="#">x</a>'), /goes nowhere/],
  "a11y.controls": [withHead("", "<button></button>"), /<button> has no name/],
  "a11y.article-meta": [articlePage(), /no visible <time datetime>/],
  "a11y.toc": [articlePage().replace("<h1>One</h1>", "<h1>One</h1><p>" + Array(1600).fill("word").join(" ") + "</p>"), /Add a table of contents/],
  "links.internal": [withHead("", '<a href="/a/?utm_source=x">x</a>'), /tracking parameter/],
  "links.external": [withHead("", '<a href="http://example.com/">x</a>'), /plain http/],
  "links.articles": [articlePage(), /contextual internal links/],
  "perf.html": [withHead("", '<link rel="stylesheet" href="/a.css"><link rel="stylesheet" href="/b.css"><link rel="stylesheet" href="/c.css">'), /3 stylesheets/],
  "perf.image-loading": [GOOD.replace("<main", '<main').replace("<h1>", '<img src="/img/wide.png" width="400" height="200" alt="x" loading="lazy"><h1>'), /first image and lazy-loaded/],
  "perf.image-format": [GOOD.replace("<h1>", '<img src="/img/big.png" width="1000" height="500" alt="x"><h1>'), /serve WebP or AVIF/],
  "perf.image-ratio": [GOOD.replace("<h1>", '<img src="/img/wide.png" width="300" height="300" alt="x"><h1>'), /layout shift/],
  "media.names": [withHead("", '<img src="/a/Photo One.jpg" alt="x">'), /capitals, spaces/],
  "media.video": [withHead("", '<video src="/a.mp4"></video>'), /no poster/],
  "content.structure": [GOOD.replace("<h2>One</h2>", "<h1>Two</h1>"), /2 <h1> elements/],
  "content.keywords": [articlePage("<title>Zebra crossing</title>").replace("<h1>One</h1>", "<h1>One</h1><p>some other words only</p>"), /none of the title's keywords/],
  "content.readability": [articlePage().replace("<h1>One</h1>", "<h1>One</h1><p>" + Array(200).fill("word").join(" ") + ".</p>"), /a paragraph is 200 words/],
  "i18n.pages": [GOOD, null],
  "analytics.tags": [GOOD, /GA4\) is not loaded/],
  "security.policy": [withHead("", '<p onclick="go()">x</p>'), /onclick on <p> never runs/],
  "trust.footer": [GOOD, /no link to Privacy/],
};
const pageCtx = { ...ctx, root: assets, headersText: "/*\n  Content-Security-Policy: default-src 'self'\n", serves: (p) => !p.startsWith("/missing") };

test("every page rule has a planted mistake that it reports", () => {
  for (const r of PAGE_RULES) {
    assert.ok(r.id in PLANTED, r.id + " has no planted mistake in tests/seo-checklist.test.mjs");
    const [html, expected] = PLANTED[r.id];
    if (!expected) continue;
    assert.match(r.run(new Doc("/x/", html), pageCtx).join("\n"), expected, r.id);
  }
});
