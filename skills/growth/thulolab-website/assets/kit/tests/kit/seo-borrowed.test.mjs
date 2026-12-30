import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Doc } from "../../scripts/lib/seo/doc.ts";
import { retiredTargets } from "../../scripts/lib/seo/link-graph.ts";
import { allowsUrl } from "../../scripts/lib/seo/policy.ts";
import { SITE_RULES } from "../../scripts/lib/seo/rules-site.ts";
import { ctx, GOOD, rule } from "./seo-helpers.mjs";
import { page } from "./seo-site-helpers.mjs";

const HIDDEN = '<meta name="robots" content="noindex">';
const body = (html) => GOOD.replace("<h2>One</h2>", html);
const messages = (id, html, more = {}) => rule(id).run(new Doc("/x/", html), { ...ctx, ...more }).join("\n");

function site(files, pages) {
  const root = mkdtempSync(join(tmpdir(), "kit-borrowed-"));
  const put = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
  mkdirSync(join(root, "content"));
  for (const [path, text] of Object.entries(files)) put(path, text);
  const docs = new Map(), byUrl = new Map(), indexable = new Set();
  for (const [url, html] of Object.entries(pages)) {
    docs.set(url, new Doc(url, html));
    byUrl.set(url, { url, text: html });
    if (!html.includes("noindex")) indexable.add(url);
  }
  return { ...ctx, root, web: root, docs, pages: byUrl, indexable, serves: (p) => byUrl.has(p) };
}
const run = async (id, c) => (await SITE_RULES.find((r) => r.id === id).run(c)).map(([where, message]) => where + ": " + message).join("\n");

test("site.hidden-lists names a hidden page in llms.txt or a feed and accepts a visible one", async () => {
  const pages = { "/": page("Home"), "/open/": page("Open"), "/shut/": page("Shut", HIDDEN) };
  const link = (path) => `<rss version="2.0"><item><link>https://example.test${path}</link></item></rss>`;
  const bad = await run("site.hidden-lists", site({ "llms.txt": "# A\n- [Shut](https://example.test/shut/): x\n", "es/rss.xml": link("/shut/"), "sitemap.xml": "<urlset><loc>https://example.test/shut/</loc></urlset>" }, pages));
  assert.match(bad, /^\/llms.txt: lists \/shut\/, which is hidden from search/m);
  assert.match(bad, /^\/es\/rss.xml: lists \/shut\//m);
  assert.doesNotMatch(bad, /sitemap/);
  assert.equal(await run("site.hidden-lists", site({ "llms.txt": "# A\n- [Open](https://example.test/open/): x\n", "rss.xml": link("/open/") }, pages)), "");
});

test("site.redirects follows each retired URL to a page people can find", async () => {
  const pages = { "/": page("Home"), "/open/": page("Open"), "/shut/": page("Shut", HIDDEN) };
  const check = (map) => run("site.redirects", site({ "seo/retired-urls.json": JSON.stringify(map) }, pages));
  assert.equal(await check({ "/old/": "/open/", "/older/": "merged into /open/", "/gone/": "removed, nobody read it", "/fair/": "/" }), "");
  assert.match(await check({ "/old/": "merged into /nowhere/" }), /\/old\/: redirects to \/nowhere\/, which is not in the build/);
  assert.match(await check({ "/old/": "/shut/" }), /which is hidden from search/);
  assert.match(await check({ "/old/": "/older/", "/older/": "/open/" }), /\/old\/: takes 2 redirects to reach \/open\//);
  assert.match(await check({ "/old/": "/older/", "/older/": "/old/" }), /redirects in a circle/);
  assert.match(await check({ "/a/": "/", "/b/": "/", "/c/": "/", "/d/": "/" }), /4 retired URLs go to the home page/);
  assert.equal(await run("site.redirects", site({}, pages)), "");
});

test("retired addresses are read as a path or as a sentence that names one", () => {
  const { web } = site({ "seo/retired-urls.json": JSON.stringify({ "/a/": "/b/", "/c/": "merged into /d/", "/e/": "Moved to https://example.test/f/.", "/g/": "merged into the home page", "/h/": "gone since 2025" }) }, {});
  assert.deepEqual(retiredTargets(web), { "/a/": "/b/", "/c/": "/d/", "/e/": "/f/" });
});

test("meta.hreflang fails a visible page that names a hidden translation", () => {
  const html = GOOD.replace("</head>", '<link rel="alternate" hreflang="es" href="https://example.test/es/x/"></head>');
  const pages = new Map([["/x/", {}], ["/es/x/", {}]]);
  assert.match(messages("meta.hreflang", html, { pages, indexable: new Set(["/x/"]) }), /es names \/es\/x\/, which is hidden from search/);
  assert.doesNotMatch(messages("meta.hreflang", html, { pages, indexable: new Set(["/x/", "/es/x/"]) }), /hidden from search/);
});

test("jsonld.syntax fails a reference to a block that is not on the page", () => {
  const ld = (node) => body(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [node, { "@type": "Organization", "@id": "https://example.test/#org", name: "A" }] })}</script>`);
  const work = (id) => ld({ "@type": "WebPage", "@id": "https://example.test/x/#page", publisher: { "@id": id } });
  assert.match(messages("jsonld.syntax", work("https://example.test/#nobody")), /points at "https:\/\/example.test\/#nobody"/);
  assert.doesNotMatch(messages("jsonld.syntax", work("https://example.test/#org")), /points at/);
});

test("a cut-off description, an empty alt text and a vague link are named", () => {
  const cut = GOOD.replace("and how to pray them today.", "and how to pray them...");
  assert.match(messages("meta.description", cut), /ends in an ellipsis/);
  assert.doesNotMatch(messages("meta.description", GOOD), /ellipsis/);
  const alt = (text) => messages("a11y.images", body(`<img src="/a.webp" width="1" height="1" alt="${text}">`));
  for (const text of ["Image", "IMG_1234", "Frame 12", "Screenshot 2026-12-01", "Bild"]) assert.match(alt(text), /does not say what the picture shows/, text);
  for (const text of ["A lamp on a wooden table", "Frame of an old window", "Psalm 23"]) assert.doesNotMatch(alt(text), /does not say/, text);
  for (const text of ["Mehr erfahren", "Haz clic aquí", "Cliquez ici", "더보기"]) assert.match(messages("a11y.links", body(`<a href="/a/">${text}</a>`)), /./, text);
});

const POLICY = (value) => ({ headersText: `/*\n  Content-Security-Policy: ${value}\n` });
test("security.policy names code, styles and files the policy blocks", () => {
  const strict = POLICY("default-src 'self'; img-src 'self' data: https://img.example.com; frame-src *.video.example");
  assert.match(messages("security.policy", body("<script>go()</script>"), strict), /inline script never runs/);
  assert.match(messages("security.policy", body('<p style="color:red">x</p>'), strict), /style on <p> is ignored/);
  assert.match(messages("security.policy", body("<style>p{color:red}</style>"), strict), /inline style sheet is ignored/);
  assert.match(messages("security.policy", body('<img src="https://other.example/a.webp" alt="x">'), strict), /never loads/);
  const fine = '<script type="application/ld+json">{}</script><script src="/a.js"></script><img src="/a.webp" alt=""><img src="data:image/png;base64,AA" alt=""><img src="https://img.example.com/a.webp" alt=""><iframe src="https://a.video.example/1"></iframe><!-- <script>old()</script> -->';
  assert.equal(messages("security.policy", body(fine), strict), "");
  assert.equal(messages("security.policy", body("<script>go()</script>"), { headersText: "" }), "");
});

test("security.policy accepts a hash, a nonce and unsafe-inline styles", () => {
  const hash = createHash("sha256").update("go()").digest("base64");
  assert.equal(messages("security.policy", body("<script>go()</script>"), POLICY(`script-src 'self' 'sha256-${hash}'`)), "");
  assert.match(messages("security.policy", body("<script>stop()</script>"), POLICY(`script-src 'self' 'sha256-${hash}'`)), /never runs/);
  assert.equal(messages("security.policy", body('<script nonce="n">go()</script>'), POLICY("script-src 'nonce-n'")), "");
  assert.equal(messages("security.policy", body('<p style="color:red">x</p>'), POLICY("default-src 'self'; style-src 'self' 'unsafe-inline'")), "");
  assert.equal(allowsUrl(["https:"], "https://any.example/a"), true);
  assert.equal(allowsUrl(["'none'"], "/a"), false);
});
