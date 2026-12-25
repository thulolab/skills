import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { restoreState, saveState, stateSidecar } from "../../scripts/lib/build-cache-state.mjs";

const dir = () => mkdtempSync(join(tmpdir(), "kit-cache-state-"));

test("every file saved with a cached build comes back over a different one on disk", () => {
  const d = dir();
  const cached = join(d, "abc123");
  const files = [join(d, "sitemap-lastmod.json"), join(d, "stops.bin")];
  writeFileSync(files[0], '{"/a/":{"lastmod":"2027-02-15"}}');
  writeFileSync(files[1], Buffer.from([0, 255, 10]));
  saveState(cached, files);
  for (const file of files) writeFileSync(file, "old");
  restoreState(cached, files);
  assert.equal(readFileSync(files[0], "utf8"), '{"/a/":{"lastmod":"2027-02-15"}}');
  assert.deepEqual([...readFileSync(files[1])], [0, 255, 10]);
});

test("a file that already holds the saved bytes keeps its time, so checks cached by file time still hit", () => {
  const d = dir();
  const state = join(d, "sitemap-lastmod.json");
  writeFileSync(state, "same");
  utimesSync(state, 1, 1);
  saveState(join(d, "abc"), [state]);
  restoreState(join(d, "abc"), [state]);
  assert.equal(statSync(state).mtimeMs, 1000);
});

test("a file the build did not have leaves the one on disk alone, and the sidecar sits beside the cache entry, not inside dist/", () => {
  const d = dir();
  const file = join(d, "late.json");
  saveState(join(d, "abc"), [file]);
  writeFileSync(file, "kept");
  restoreState(join(d, "abc"), [file]);
  assert.equal(readFileSync(file, "utf8"), "kept");
  assert.equal(stateSidecar("/c/abc"), "/c/abc.sitemap-state.json");
});
