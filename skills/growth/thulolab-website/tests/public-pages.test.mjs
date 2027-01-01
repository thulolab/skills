import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { put } from "./gate-fixture.mjs";
import { ORIGIN, run, sampleSite } from "./sample-site.mjs";

const { site } = sampleSite();
const SEO = resolve(import.meta.dirname, "../../thulolab-seo");
process.env.THULOLAB_SEO_DIR = SEO;
const check = (...args) => { const answer = run(site, "scripts/public-pages.ts", ...args); return { code: answer.status, out: answer.stdout + answer.stderr }; };

function changed(files, work) {
  const before = Object.keys(files).map((path) => [path, existsSync(join(site, path)) ? readFileSync(join(site, path)) : null]);
  try {
    for (const [path, next] of Object.entries(files)) put(site, path, typeof next === "function" ? next(readFileSync(join(site, path), "utf8")) : next);
    return work();
  } finally {
    for (const [path, bytes] of before) if (bytes === null) rmSync(join(site, path)); else writeFileSync(join(site, path), bytes);
  }
}
const swap = (from, to) => (text) => { assert.ok(text.includes(from), "nothing to change: " + from); return text.replaceAll(from, () => to); };
const without = (pattern) => (text) => { assert.match(text, pattern); return text.replaceAll(new RegExp(pattern, "g"), ""); };
const inHead = (html) => swap("</head>", html + "</head>");
const calm = "dist/calm/index.html", ld = (value) => '<script data-x type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", ...value }) + "</script>";

test("a sound site passes, and the record counts what was built", () => {
  const { code, out } = check();
  assert.equal(code, 0, out);
  assert.match(out, /5 open, 2 hidden, 5 in the sitemap, 1 retired/);
});

const UNLINK = without(/<a href="\/about\/">[^<]*<\/a>/);
const faults = {
  "a hidden page in the sitemap": [{ "dist/sitemap.xml": swap("</urlset>", "<url><loc>" + ORIGIN + "/thanks/</loc><lastmod>2026-12-01</lastmod></url></urlset>") }, /\/thanks\/: is in the sitemap and is hidden from search/],
  "a page twice in the sitemap": [{ "dist/sitemap.xml": swap("</urlset>", "<url><loc>" + ORIGIN + "/calm/</loc><lastmod>2026-12-01</lastmod></url></urlset>") }, /\/calm\/: is in the sitemap twice/],
  "a page missing from the sitemap": [{ "dist/sitemap.xml": swap(ORIGIN + "/about/<", ORIGIN + "/<") }, /\/about\/: is open to search and not in the sitemap/],
  "a sitemap index that names a missing file": [{ "dist/sitemap.xml": "<?xml version=\"1.0\"?><sitemapindex><sitemap><loc>" + ORIGIN + "/sitemap-en.xml</loc></sitemap></sitemapindex>" }, /build: cannot read sitemap-en\.xml/],
  "a one-way language link": [{ "dist/es/calma/index.html": without(/<link rel="alternate" hreflang="[^>]*>/) }, /\/calm\/: links \/es\/calma\/ as es-419, and that page does not have the same list/],
  "a language link the article does not declare": [{ "content/calm.md": swap("es=/es/calma/", ""), "content/calma.md": swap("en=/calm/ ", "") }, /\/calm\/: links \/es\/calma\/ as its translation, and the article does not declare it/],
  "a redirect chain": [{ "seo/retired-urls.json": '{"/old/": "/older/", "/older/": "/about/"}' }, /\/old\/: redirects to \/older\/, which is retired/],
  "a redirect to a page that waits": [{ "seo/retired-urls.json": '{"/old/": "/later/"}' }, /\/old\/: redirects to \/later\/, which waits for its date/],
  "a retired page that is still built": [{ "seo/retired-urls.json": '{"/old/": "/", "/about/": "/"}' }, /\/about\/: is retired and is still built/],
  "a published page that is gone": [{ "seo/retired-urls.json": "{}" }, /\/old\/: was published and is gone/],
  "a canonical that does not exist": [{ [calm]: swap('rel="canonical" href="' + ORIGIN + "/calm/", 'rel="canonical" href="' + ORIGIN + "/kalm/") }, /\/calm\/: its canonical is \/kalm\/, not the page itself/],
  "a canonical without its host": [{ [calm]: swap('rel="canonical" href="' + ORIGIN + "/calm/", 'rel="canonical" href="/calm/') }, /\/calm\/: its canonical is \(no host\) \/calm\//],
  "a headline the page does not show": [{ [calm]: swap('"headline":"How to keep a room calm"', '"headline":"The calmest room on earth"') }, /\/calm\/: its JSON-LD says headline "The calmest room on earth"/],
  "a date the page does not show": [{ [calm]: swap('"dateModified":"2026-12-01"', '"dateModified":"2026-12-09"') }, /says dateModified "2026-12-09", and the page shows "2026-12-01"/],
  "an author the page does not name": [{ [calm]: swap('"name":"Ana Perez"', '"name":"Dr. Nobody"') }, /says author "Dr\. Nobody"/],
  "a rating nobody can see": [{ "dist/about/index.html": inHead(ld({ "@type": "AggregateRating", ratingValue: 4.9 })) }, /\/about\/: its JSON-LD says ratingValue "4\.9", and the page does not show it/],
  "an answer nobody can read": [{ "dist/about/index.html": inHead(ld({ "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: "Who runs this site", acceptedAnswer: { "@type": "Answer", text: "A secret society" } }] })) }, /says answer "A secret society"/],
  "structured data about a missing page": [{ "dist/about/index.html": inHead(ld({ "@type": "WebPage", name: "x", description: "y", url: ORIGIN + "/nowhere/" })) }, /its JSON-LD names \/nowhere\/, which is not in the build/],
  "a block that does not parse": [{ "dist/about/index.html": inHead('<script type="application/ld+json">{</script>') }, /1 JSON-LD block\(s\) cannot be read/],
  "a page no open page links": [Object.fromEntries(["dist/index.html", "dist/es/index.html", calm, "dist/es/calma/index.html"].map((path) => [path, UNLINK])), /\/about\/: no links lead to it from the home page through open pages/],
  "a page robots.txt closes to one crawler": [{ "dist/robots.txt": (text) => text + "\nUser-agent: GPTBot\nDisallow: /calm/\n" }, /\/calm\/: is open to search and robots\.txt for GPTBot keeps crawlers out/],
  "a page a header hides": [{ "dist/_headers": (text) => text + "/calm/\n  X-Robots-Tag: none\n" }, /X-Robots-Tag on \/calm\/ keeps crawlers out/],
  "a page that should be hidden": [{ "dist/thanks/index.html": swap("noindex, follow", "index, follow") }, /\/thanks\/: is on noindexPages and is built open to search/],
  "a hidden page in llms.txt": [{ "dist/llms.txt": (text) => text + "See " + ORIGIN + "/thanks/.\n" }, /\/llms\.txt: names \/thanks\/, which is hidden from search/],
  "a hidden page in a feed": [{ "dist/rss.xml": swap("</channel>", "<item><link>" + ORIGIN + "/thanks/</link></item></channel>") }, /\/rss\.xml: lists \/thanks\/, which is hidden from search/],
  "a feed that misses an article": [{ "dist/atom.xml": without(/<entry>.*<\/entry>/) }, /\/atom\.xml: misses \/calm\//],
  "a dead internal link": [{ [calm]: swap("</main>", '<a href="/nowhere/">x</a></main>') }, /\/calm\/: links to \/nowhere\//],
  "a waiting page that is built": [{ "dist/later/index.html": "<!doctype html><html><head></head><body></body></html>" }, /\/later\/: is built before its date/],
};
for (const [name, [files, message]] of Object.entries(faults)) test("caught: " + name, () => changed(files, () => {
  const { code, out } = check();
  assert.equal(code, 1, out);
  assert.match(out, message);
}));

const refusing = (...names) => (text) => text + names.map((name) => "\nUser-agent: " + name + "\nDisallow: /\n").join("");
const policy = (training, ...blocked) => (text) => JSON.stringify({ ...JSON.parse(text), crawlers: { training, blocked } });
const TRAINING = ["Amazonbot", "Applebot-Extended", "Bytespider", "CCBot", "ClaudeBot", "Google-Extended", "GPTBot", "meta-externalagent"];
const robotsRule = () => { const answer = run(site, "scripts/check-seo.ts", "--rule", "site.robots"); return { code: answer.status, out: answer.stdout + answer.stderr }; };
const allowed = {
  "training declined": { "dist/robots.txt": refusing(...TRAINING), "site.config.json": policy("declined") },
  "one crawler refused by name, in any case": { "dist/robots.txt": refusing("perplexitybot"), "site.config.json": policy("", "PerplexityBot") },
  "training declined at the edge, so the built file does not say it": { "site.config.json": policy("declined") },
};
for (const [name, files] of Object.entries(allowed)) test("the owner's crawler policy is kept: " + name, () => changed(files, () => {
  for (const { code, out } of [robotsRule(), check()]) assert.equal(code, 0, out);
}));
const refusedAnyway = {
  "training crawlers, and no policy": [{ "dist/robots.txt": refusing("GPTBot"), "site.config.json": policy("") }, "GPTBot"],
  "another crawler than the policy names": [{ "dist/robots.txt": refusing("PerplexityBot"), "site.config.json": policy("declined") }, "PerplexityBot"],
  "Googlebot, with training declined": [{ "dist/robots.txt": refusing("Googlebot"), "site.config.json": policy("declined") }, "Googlebot"],
  "Googlebot in one group with a training crawler": [{ "dist/robots.txt": (text) => text + "\nUser-agent: GPTBot\nUser-agent: Googlebot\nDisallow: /\n", "site.config.json": policy("declined") }, "Googlebot"],
  "everyone, with training declined": [{ "dist/robots.txt": (text) => text.replace("Allow: /", "Disallow: /"), "site.config.json": policy("declined") }, "\\*"],
  "Bingbot, named in the policy": [{ "dist/robots.txt": refusing("Bingbot"), "site.config.json": policy("", "Bingbot") }, "Bingbot"],
};
for (const [name, [files, bot]] of Object.entries(refusedAnyway)) test("a closed crawler still fails: " + name, () => changed(files, () => {
  const rule = robotsRule(), lists = check();
  assert.equal(rule.code, 1, rule.out);
  assert.match(rule.out, new RegExp(bot + ".* is disallowed from the whole site"));
  assert.equal(lists.code, 1, lists.out);
  assert.match(lists.out, new RegExp("robots\\.txt for .*" + bot));
}));
test("the kit and verify-live.mjs name the same crawlers", async () => {
  const live = await import("../../thulolab-seo/scripts/live/crawlers.mjs");
  const kit = run(site, "--input-type=module", "-e", 'import * as c from "./scripts/lib/seo/crawlers.ts"; console.log(JSON.stringify([c.SEARCH, c.WELCOME, c.TRAINING]));');
  assert.equal(kit.status, 0, kit.stderr);
  assert.deepEqual(JSON.parse(kit.stdout), [live.SEARCH, live.WELCOME, live.TRAINING]);
});
test("a crawler policy that closes search or cannot be read is named", () => {
  for (const [value, message] of [[policy("", "Googlebot"), /crawlers\.blocked names Googlebot, which is a search crawler/], [policy("", "Gogglebot"), /crawlers\.blocked names Gogglebot, which is not one of/], [policy("no"), /crawlers\.training must be "declined" or empty/]]) changed({ "site.config.json": value }, () => {
    const { code, out } = robotsRule();
    assert.equal(code, 1, out);
    assert.match(out, message);
  });
});

const harmless = {
  "a verification file that is no page": { "dist/google1234.html": "google-site-verification: google1234.html" },
  "a sentence that ends after an address": { "dist/llms.txt": (text) => text + "More at " + ORIGIN + "/about/.\n" },
  "a link without its last slash": { [calm]: swap("</main>", '<a href="/about">x</a></main>') },
  "a rating that the page shows with a comma": { "dist/about/index.html": (html) => swap("</main>", "<p>4,8 of 1,200 reviews</p></main>")(inHead(ld({ "@type": "AggregateRating", ratingValue: "4.8", ratingCount: 1200 }))(html)) },
  "a free offer": { "dist/about/index.html": inHead(ld({ "@type": "Offer", price: "0" })) },
  "a tracked link in a feed": { "dist/rss.xml": swap("/calm/</link>", "/calm/?from=rss</link>") },
};
for (const [name, files] of Object.entries(harmless)) test("allowed: " + name, () => changed(files, () => { const { code, out } = check(); assert.equal(code, 0, out); }));

test("the gate fails on it and no baseline can excuse it", () => changed({ "dist/llms.txt": (text) => text + "[x](" + ORIGIN + "/nowhere/)\n", "seo/baseline.json": (text) => text }, () => {
  const gate = () => run(site, "scripts/check-seo.ts", "--rule", "site.public-pages");
  assert.equal(gate().status, 1);
  const written = run(site, "scripts/check-seo.ts", "--write-baseline", "--by", "owner");
  assert.doesNotMatch(readFileSync(join(site, "seo/baseline.json"), "utf8"), /public-pages/, written.stdout + written.stderr);
  const after = gate();
  assert.equal(after.status, 1);
  assert.match(after.stdout, /\/nowhere\//);
}));

test("an emptied list of published addresses fails the gate", () => changed({ "seo/published-urls.txt": "" }, () => {
  const { status, stdout } = run(site, "scripts/check-seo.ts", "--rule", "site.urls-stable");
  assert.equal(status, 1);
  assert.match(stdout, /\/calm\/: is a new URL not yet recorded/);
}));

test("the record of a build is certified, and another build or an edited record is refused", () => {
  const made = run(site, "scripts/public-pages.ts", "--certify");
  const certify = () => run(site, join(SEO, "scripts/certify.mjs"), "check", "--kind", "public-pages", "--bundle", join(site, "seo/public-pages"));
  assert.equal(made.status, 0, made.stdout + made.stderr);
  assert.match(made.stdout, /CERTIFIED seo\.public-pages for example\.test/);
  assert.equal(check("--check").code, 0);
  changed({ "dist/logo.png": "another logo" }, () => assert.match(check("--check").out, /release\.json is not the record of this build/));
  changed({ "seo/public-pages/release.json": swap('"hidden": true', '"hidden": false') }, () => assert.notEqual(certify().status, 0));
  assert.equal(certify().status, 0);
});
