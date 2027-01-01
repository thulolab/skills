import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { Doc } from "../../scripts/lib/seo/doc.ts";
import { SITE_RULES } from "../../scripts/lib/seo/rules-site.ts";
import { PDF_RULES } from "../../scripts/lib/seo/rules-pdf.ts";
import { ctx, page } from "./seo-site-helpers.mjs";

function site(files, pages = {}) {
  const root = mkdtempSync(join(tmpdir(), "kit-seo-"));
  mkdirSync(join(root, "content"));
  const put = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
  for (const [path, text] of Object.entries(files)) put(path, text);
  const docs = new Map(), byUrl = new Map(), indexable = new Set();
  for (const [url, html] of Object.entries(pages)) {
    const noindex = /name="robots" content="[^"]*noindex/.test(html);
    docs.set(url, new Doc(url, html));
    byUrl.set(url, { url, text: html, indexable: !noindex });
    if (!noindex) indexable.add(url);
    put(url.endsWith("/") ? url.slice(1) + "index.html" : url.slice(1) + ".html", html);
  }
  const headersText = files["_headers"] ?? "";
  return { root, web: root, docs, pages: byUrl, indexable, headersText, cspScriptHosts: new Set(), pdfs: [], serves: (p) => byUrl.has(p.split("#")[0]) };
}
const siteRule = (id) => SITE_RULES.find((r) => r.id === id);
const run = async (id, c) => (await siteRule(id).run(c)).map(([where, message]) => where + ": " + message).join("\n");
const URLSET = (entries) => '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + entries + "</urlset>";

test("site.robots fails a site closed to crawlers, with no sitemap line, and a Disallow that hides a page", async () => {
  const good = site({ "robots.txt": "User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://example.test/sitemap.xml\n", "sitemap.xml": URLSET("") }, { "/": page("Home") });
  assert.equal(await run("site.robots", good), "");
  const bad = site({ "robots.txt": "User-agent: *\nDisallow: /\nUser-agent: GPTBot\nDisallow: /\n" }, { "/": page("Home"), "/guides/": page("Guides") });
  const out = await run("site.robots", bad);
  assert.match(out, /disallowed from the whole site/);
  assert.match(out, /no Sitemap: line/);
  assert.match(out, /GPTBot is blocked/);
  assert.match(await run("site.robots", site({}, {})), /robots.txt: missing/);
  const hides = site({ "robots.txt": "User-agent: *\nDisallow: /guides/\nSitemap: https://example.test/sitemap.xml\n", "sitemap.xml": URLSET("") }, { "/guides/": page("Guides") });
  assert.match(await run("site.robots", hides), /blocks the indexable page \/guides\//);
});

test("site.sitemap fails a URL on another host, a missing lastmod, a future date, a page that is not indexable and a PDF", async () => {
  const entry = (loc, mod) => "<url><loc>" + loc + "</loc>" + (mod ? "<lastmod>" + mod + "</lastmod>" : "") + "</url>";
  const pages = { "/": page("Home"), "/old/": page("Old", '<meta name="robots" content="noindex">') };
  const good = site({ "sitemap.xml": URLSET(entry("https://example.test/", "2026-12-01")) }, pages);
  assert.equal(await run("site.sitemap", good), "");
  const bad = site({ "card.pdf": "pdf", "sitemap.xml": URLSET(entry("https://example.com/", "2026-12-01") + entry("https://example.test/", "") + entry("https://example.test/old/", "2999-01-01") + entry("https://example.test/?a=1", "2026-12-01") + entry("https://example.test/card.pdf", "2026-12-01")) }, pages);
  const out = await run("site.sitemap", bad);
  assert.match(out, /is not an absolute https URL on https:\/\/example.test/);
  assert.match(out, /has no <lastmod>/);
  assert.match(out, /lastmod 2999-01-01 is in the future/);
  assert.match(out, /\/old\/ is not an indexable page/);
  assert.match(out, /card\.pdf is not an indexable page/);
  assert.match(out, /has a query, fragment or space/);
  assert.match(await run("site.sitemap", site({}, {})), /missing or lists no sitemaps/);
});

test("site.headers fails a missing security header, a header set twice, an unsafe script policy and a noindex over real pages", async () => {
  const full = (extra = "") => "/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=()\n  Strict-Transport-Security: max-age=31536000\n  Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; base-uri 'self'\n" + extra + "\n/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n";
  assert.equal(await run("site.headers", site({ _headers: full() }, { "/": page("Home") })), "");
  assert.match(await run("site.headers", site({}, {})), /_headers: missing/);
  assert.match(await run("site.headers", site({ _headers: full().replace("  X-Frame-Options: DENY\n", "") }, {})), /has no X-Frame-Options/);
  assert.match(await run("site.headers", site({ _headers: full("  X-Frame-Options: DENY") }, {})), /sets X-Frame-Options 2 times/);
  assert.match(await run("site.headers", site({ _headers: full().replace("default-src 'self';", "default-src 'self'; script-src 'unsafe-inline';") }, {})), /unsafe-inline or unsafe-eval/);
  assert.match(await run("site.headers", site({ _headers: full() + "/guides/*\n  X-Robots-Tag: noindex\n" }, { "/guides/": page("Guides") })), /sends noindex and covers the indexable page \/guides\//);
  assert.match(await run("site.headers", site({ _headers: full().replace("/_astro/*", "/x/*") }, {})), /no immutable Cache-Control/);
});

test("site.noindex, site.unique-meta, site.urls and site.entities fail their planted mistakes", async () => {
  const hidden = site({}, { "/": page("Home"), "/thanks/": page("Thanks", '<meta name="robots" content="noindex">'), "/404": page("Missing", '<meta name="robots" content="noindex">') });
  assert.match(await run("site.noindex", hidden), /\/thanks\/: is noindex but not on NOINDEX_OK/);
  assert.doesNotMatch(await run("site.noindex", hidden), /\/404/);
  const same = site({}, { "/a/": page("Same"), "/b/": page("Same") });
  assert.match(await run("site.unique-meta", same), /same title on \/a\/, \/b\//);
  const urls = site({}, { "/Big_Page/": page("A"), "/two--hyphens/": page("B"), "/ok-page/": page("C") });
  const out = await run("site.urls", urls);
  assert.match(out, /Big_Page.*capital letters/);
  assert.match(out, /two--hyphens.*double hyphen/);
  assert.doesNotMatch(out, /ok-page/);
  const org = (name, id) => '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", "@id": id, name, url: id }) + "</script>";
  const split = site({}, { "/a/": page("A", org("Thulolab", "https://thulolab.com/#organization")), "/b/": page("B", org("Example", "https://example.test/#organization")) });
  assert.match(await run("site.entities", split), /2 different Organization identities/);
});

test("site.urls-stable fails a published URL that disappeared and a new URL nobody recorded", async () => {
  const c = site({ "seo/published-urls.txt": "/\n/gone/\n" }, { "/": page("Home"), "/new/": page("New") });
  const out = await run("site.urls-stable", c);
  assert.match(out, /\/gone\/: was published and is gone/);
  assert.match(out, /\/new\/: is a new URL not yet recorded/);
  assert.match(await run("site.urls-stable", site({}, {})), /published-urls.txt: missing/);
  const retired = site({ "seo/published-urls.txt": "/\n/gone/\n", "seo/retired-urls.json": '{"/gone/": "merged into the home page"}' }, { "/": page("Home") });
  assert.equal(await run("site.urls-stable", retired), "");
});

test("site.urls-stable accepts a page that is online and hidden on purpose, not one hidden by mistake", async () => {
  const noindex = '<meta name="robots" content="noindex">';
  const c = site({ "seo/published-urls.txt": "/\n/oops/\n/waitlist/joined/\n" }, { "/": page("Home"), "/waitlist/joined/": page("Thanks", noindex), "/oops/": page("Oops", noindex) });
  const out = await run("site.urls-stable", c);
  assert.doesNotMatch(out, /joined/);
  assert.match(out, /\/oops\/: was published and is gone/);
  assert.match(await run("site.urls-stable", site({ "seo/published-urls.txt": "/\n/waitlist/joined/\n" }, { "/": page("Home") })), /\/waitlist\/joined\/: was published and is gone/);
});

test("site.trust, site.architecture, site.feeds, site.discovery and site.errors fail an empty site", async () => {
  const bare = site({}, { "/": page("Home"), "/orphan/": page("Orphan", "", "Home") });
  assert.match(await run("site.trust", bare), /no About us page[\s\S]*no Privacy policy page/);
  const arch = await run("site.architecture", bare);
  assert.match(arch, /\/orphan\/: not reachable by links from the home page/);
  assert.match(arch, /same H1 "home" on \/, \/orphan\//);
  assert.match(await run("site.feeds", bare), /RSS feed missing[\s\S]*Atom feed missing[\s\S]*site.webmanifest: missing/);
  assert.match(await run("site.discovery", bare), /llms.txt: missing[\s\S]*no IndexNow key file/);
  assert.match(await run("site.errors", bare), /404.html: missing custom 404 page/);
  const fine = site({ "rss.xml": "<rss></rss>", "atom.xml": "<feed></feed>" }, { "/": page("Home") });
  assert.doesNotMatch(await run("site.feeds", fine), /feed missing/);
});

test("site.assets fails an oversized stylesheet, an unminified script and a font with no font-display", async () => {
  const css = "a{color:red}\n".repeat(20000);
  const out = await run("site.assets", site({ "_astro/x.css": css + "@font-face{font-family:A;src:url(/a.woff2)}", "app.js": ("var a = 1;\n").repeat(3000) }, {}));
  assert.match(out, /KB of CSS, the budget is 150 KB/);
  assert.match(out, /@font-face rule has no font-display/);
  assert.match(out, /is over 20 KB and not minified/);
});

test("site.config fails an astro config with no site and no trailingSlash", async () => {
  const out = await run("site.config", site({ "astro.config.mjs": "export default {};" }, { "/": page("Home") }));
  assert.match(out, /site is not an absolute https URL[\s\S]*trailingSlash is not set[\s\S]*build.format is not set/);
  const ok = await run("site.config", site({ "astro.config.mjs": 'export default { site: "https://example.test", trailingSlash: "always", build: { format: "directory" } };' }, { "/": page("Home"), "/a/": page("A") }));
  assert.equal(ok, "");
});

const pdfRule = (id) => PDF_RULES.find((r) => r.id === id);
async function pdf(path, { title, author, lang }) {
  const d = await PDFDocument.create();
  d.addPage();
  if (title) d.setTitle(title);
  if (author) d.setAuthor(author);
  if (lang) d.setLanguage(lang);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, await d.save());
}

test("pdf rules fail a PDF with no author, a short title, no language, a shouting file name and no page linking it", async () => {
  const root = mkdtempSync(join(tmpdir(), "kit-pdf-"));
  await pdf(join(root, "printables/Bad Name.pdf"), { title: "x" });
  await pdf(join(root, "printables/good-card.pdf"), { title: "A good printable card", author: "Thulolab", lang: "en-US" });
  const c = { ...ctx, root, pdfs: [join(root, "printables/Bad Name.pdf"), join(root, "printables/good-card.pdf")], docs: new Map([["/a/", new Doc("/a/", '<a href="/printables/good-card.pdf">Card</a>')]]) };
  const show = async (id) => (await pdfRule(id).run(c)).map(([w, m]) => w + ": " + m).join("\n");
  const files = await show("pdf.files");
  assert.match(files, /Bad Name.pdf: file name has capitals, spaces/);
  assert.match(files, /Bad Name.pdf: no page links to this PDF/);
  assert.doesNotMatch(files, /good-card/);
  const meta = await show("pdf.metadata");
  assert.match(meta, /Bad Name.pdf: PDF title "x" is under 10 characters/);
  assert.match(meta, /Bad Name.pdf: PDF has no author/);
  assert.doesNotMatch(meta, /good-card/);
  assert.match(await show("pdf.lang"), /Bad Name.pdf: PDF has no \/Lang entry/);
});
