import test from "node:test";
import assert from "node:assert/strict";
import { STREAM_SIZE, streamUrls, urlsIn, urlsModifiedOn } from "../../scripts/indexnow.ts";

test("indexnow: streamUrls sends unique URLs in batches with pauses", async () => {
  const urls = Array.from({ length: 45 }, (_, i) => "https://example.test/p" + i + "/").concat(["https://example.test/p0/"]);
  const batches = [];
  const sleeps = [];
  await streamUrls(urls, async (list) => { batches.push(list); }, async (ms) => { sleeps.push(ms); });
  assert.equal(batches.length, Math.ceil(45 / STREAM_SIZE));
  assert.deepEqual(batches.map((b) => b.length), [20, 20, 5]);
  assert.equal(sleeps.length, 2);
  assert.ok(sleeps.every((ms) => ms === 3000));
});

test("indexnow: urlsIn and urlsModifiedOn read sitemap entries", () => {
  const xml = '<?xml version="1.0"?><urlset>'
    + '<url><loc>https://example.test/a/</loc><lastmod>2026-12-21</lastmod></url>'
    + '<url><loc>https://example.test/b/</loc><lastmod>2026-12-20</lastmod></url>'
    + '<url><loc>https://example.test/a/</loc><lastmod>2026-12-21</lastmod></url>'
    + "</urlset>";
  assert.deepEqual(urlsIn([xml]), ["https://example.test/a/", "https://example.test/b/", "https://example.test/a/"]);
  assert.deepEqual(urlsModifiedOn([xml], "2026-12-21"), ["https://example.test/a/"]);
});
