import test from "node:test";
import assert from "node:assert/strict";
import { largeNewGroups } from "../../scripts/lib/seo/page-groups.ts";

const pages = (folder, n) => Array.from({ length: n }, (_, i) => folder + "p" + i + "/");

test("a folder that gains more new pages than the limit needs a recorded reason", () => {
  const known = ["/", "/verses/"];
  assert.deepEqual(largeNewGroups([...known, ...pages("/verses/", 10)], known, [], {}, 10), []);
  assert.deepEqual(largeNewGroups([...known, ...pages("/verses/", 11), ...pages("/es/versos/", 3)], known, [], {}, 10), [["/verses/", 11]]);
  assert.deepEqual(largeNewGroups([...known, ...pages("/verses/", 11)], known, [], { "/verses/": "the owner said yes after 10 pages earned clicks" }, 10), []);
});

test("an empty reason is no reason", () => {
  assert.deepEqual(largeNewGroups(pages("/verses/", 11), ["/"], [], { "/verses/": " " }, 10), [["/verses/", 11]]);
});

test("articles have their own weekly limit, and a first record has nothing to compare with", () => {
  const posts = pages("/blog/", 30);
  assert.deepEqual(largeNewGroups(posts, ["/"], posts, {}, 10), []);
  assert.deepEqual(largeNewGroups(posts, [], [], {}, 10), []);
});
