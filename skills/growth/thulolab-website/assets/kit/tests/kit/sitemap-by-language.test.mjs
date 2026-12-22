import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { folder, withConfig } from "./with-config.mjs";

const LAYOUT = { sitemap: { layout: "by-language", skipImages: [".svg"] } };
const html = (words, extra = "") => "<html><head><title>T</title>" + extra + '</head><body><img src="/a.webp" alt="a"><img src="/b.svg" alt="b">' + words + "</body></html>";
const build = () => folder({
  "index.html": html("home", '<link rel="alternate" hreflang="es" href="https://example.test/es/">'),
  "es/index.html": html("inicio"),
  "hidden/index.html": html("no", '<meta name="robots" content="noindex">'),
  "card.pdf": "pdf",
  "sitemap-fr.xml": "left over",
});
const write = (root, state, day, env = {}) => withConfig(LAYOUT,
  'import { writeSitemapsByLanguage } from "./integrations/sitemap-by-language.ts"; process.stdout.write(JSON.stringify(await writeSitemapsByLanguage(' + JSON.stringify(root) + ")));",
  { SITE_TODAY: day, SITE_STATE_FILE: state, CI: "", WORKERS_CI: "", ...env });

test("each language and its PDFs get a sitemap, named by one index, and a noindex page is in none", () => {
  const root = build(), state = join(root, "../" + root.split("/").pop() + "-state.json");
  assert.equal(write(root, state, "2026-12-01").urls, 3);
  const read = (name) => readFileSync(join(root, name), "utf8");
  assert.deepEqual([...read("sitemap.xml").matchAll(/<loc>([^<]+)/g)].map((m) => m[1]), ["sitemap-en.xml", "sitemap-en-pdf.xml", "sitemap-es.xml"].map((n) => "https://example.test/" + n));
  assert.match(read("sitemap-en.xml"), /hreflang="es" href="https:\/\/example\.test\/es\/"/);
  assert.match(read("sitemap-en.xml"), /<image:loc>https:\/\/example\.test\/a\.webp/);
  assert.doesNotMatch(read("sitemap-en.xml"), /b\.svg|hidden/);
  assert.match(read("sitemap-en-pdf.xml"), /card\.pdf/);
  assert.equal(existsSync(join(root, "sitemap-fr.xml")), false);
});

test("a page keeps its date until its words change, and a read-only state is left alone", () => {
  const root = build(), state = join(folder({ "state.json": "{}" }), "state.json");
  write(root, state, "2026-12-01");
  writeFileSync(join(root, "es/index.html"), html("nuevo"));
  const before = readFileSync(state, "utf8");
  write(root, state, "2026-12-05", { SITE_STATE_READONLY: "1" });
  assert.equal(readFileSync(state, "utf8"), before);
  write(root, state, "2026-12-05");
  const dates = Object.fromEntries(Object.entries(JSON.parse(readFileSync(state, "utf8"))).map(([url, e]) => [url, e.lastmod]));
  assert.deepEqual(dates, { "/": "2026-12-01", "/card.pdf": "2026-12-01", "/es/": "2026-12-05" });
});

test("in CI, more unknown pages than the limit fail the build", () => {
  const root = folder(Object.fromEntries(Array.from({ length: 21 }, (_, i) => ["p" + i + "/index.html", html("p" + i)])));
  assert.throws(() => write(root, join(root, "none.json"), "2026-12-01", { CI: "1" }), /21 pages are not in tools\/data\/sitemap-lastmod\.json/);
});
