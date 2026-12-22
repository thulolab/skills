import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { restoreState, saveState, stateSidecar } from "../../scripts/lib/build-cache-state.mjs";

const dir = () => mkdtempSync(join(tmpdir(), "kit-cache-state-"));

test("the state saved with a cached build comes back over a different state on disk", () => {
  const d = dir();
  const cached = join(d, "abc123");
  const state = join(d, "sitemap-lastmod.json");
  writeFileSync(state, '{"/a/":{"lastmod":"2027-02-15"}}');
  saveState(cached, state);
  writeFileSync(state, '{"/a/":{"lastmod":"2026-12-17"}}');
  assert.equal(restoreState(cached, state), true);
  assert.equal(readFileSync(state, "utf8"), '{"/a/":{"lastmod":"2027-02-15"}}');
});

test("a cache entry without a saved state leaves the state on disk alone", () => {
  const d = dir();
  const state = join(d, "sitemap-lastmod.json");
  writeFileSync(state, "kept");
  assert.equal(restoreState(join(d, "none"), state), false);
  assert.equal(readFileSync(state, "utf8"), "kept");
});

test("saving with no state file writes nothing, and the sidecar sits beside the cache entry, not inside dist/", () => {
  const d = dir();
  saveState(join(d, "abc"), join(d, "missing.json"));
  assert.equal(restoreState(join(d, "abc"), join(d, "target.json")), false);
  assert.equal(stateSidecar("/c/abc"), "/c/abc.sitemap-state.json");
});
