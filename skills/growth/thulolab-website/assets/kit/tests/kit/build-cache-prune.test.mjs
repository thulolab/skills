import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { KEEP_BUILDS, KEEP_HOURS, pruneBuilds, touchBuild } from "../../scripts/lib/build-cache-prune.mjs";
import { stateSidecar } from "../../scripts/lib/build-cache-state.mjs";

const hour = 3_600_000;
const now = Date.parse("2026-12-22T12:00:00Z");

const cacheOf = (t, ages) => {
  const base = mkdtempSync(join(tmpdir(), "cache-prune-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  return ages.map((age, index) => {
    const path = join(base, "build-" + index);
    mkdirSync(path);
    writeFileSync(join(path, "index.html"), "page");
    writeFileSync(stateSidecar(path), "{}");
    touchBuild(path, new Date(now - age * hour));
    return { base, path };
  });
};

test("old builds past the newest ten go, with their saved state", (t) => {
  const builds = cacheOf(t, Array.from({ length: KEEP_BUILDS + 2 }, (_, index) => KEEP_HOURS + 1 + index));
  const removed = pruneBuilds(builds[0].base, now);
  assert.deepEqual(removed.sort(), builds.slice(KEEP_BUILDS).map((build) => build.path).sort());
  for (const path of removed) assert.equal(existsSync(path) || existsSync(stateSidecar(path)), false);
  assert.ok(existsSync(join(builds[0].path, "index.html")));
});

test("a build used in the last hours stays, because another worktree's dist may point at it", (t) => {
  const builds = cacheOf(t, Array.from({ length: KEEP_BUILDS + 5 }, () => 1));
  assert.deepEqual(pruneBuilds(builds[0].base, now), []);
});

test("a cache hit makes an old build new again", (t) => {
  const builds = cacheOf(t, Array.from({ length: KEEP_BUILDS + 1 }, (_, index) => KEEP_HOURS + 1 + index));
  const oldest = builds.at(-1).path;
  touchBuild(oldest, new Date(now));
  assert.equal(pruneBuilds(builds[0].base, now).includes(oldest), false);
});
