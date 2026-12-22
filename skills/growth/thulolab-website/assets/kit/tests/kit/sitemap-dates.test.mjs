import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { articleDates, readableDigest } from "../../integrations/sitemap.ts";

const page = (cls, words, description = "A page.") =>
  '<html><head><meta name="description" content="' + description + '"><style>.x{}</style><script>let a = 1;</script></head>'
  + '<body><main class="' + cls + '"><h1>Title</h1><p>' + words + "</p></main></body></html>";

test("a class or markup change keeps a page's lastmod, so a restyle never re-dates the sitemap", () => {
  assert.equal(readableDigest(page("mx-auto [&_p]:mb-4 max-[40rem]:px-2", "Same words.")), readableDigest(page("prose", "Same words.")));
});

test("changed words or a changed description move the lastmod", () => {
  const base = readableDigest(page("prose", "Same words."));
  assert.notEqual(readableDigest(page("prose", "New words.")), base);
  assert.notEqual(readableDigest(page("prose", "Same words.", "Another page.")), base);
});

test("an article's lastmod is its front matter updated date, or published when it has none", () => {
  const root = mkdtempSync(join(tmpdir(), "kit-dates-"));
  const dir = join(root, "content");
  mkdirSync(dir);
  writeFileSync(join(dir, "a.md"), "---\ntitle: A\npath: /a/\npublished: 2026-12-01\nupdated: 2026-12-11\n---\nBody\n");
  writeFileSync(join(dir, "b.md"), "---\ntitle: B\npath: /b/\npublished: 2026-12-05\n---\nBody\n");
  const dates = articleDates(root);
  assert.equal(dates.get("/a/"), "2026-12-11");
  assert.equal(dates.get("/b/"), "2026-12-05");
});
