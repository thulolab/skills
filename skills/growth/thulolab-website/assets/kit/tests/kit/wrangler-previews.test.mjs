import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const text = readFileSync(new URL("../../wrangler.jsonc", import.meta.url), "utf8");
const config = JSON.parse(text.replace(/(^|\s)\/\/.*$/gm, "$1"));

test("every KV binding has its own namespace in previews, so branch builds can run wrangler preview", () => {
  const preview = new Map((config.previews?.kv_namespaces ?? []).map((kv) => [kv.binding, kv.id]));
  for (const { binding, id } of config.kv_namespaces ?? []) {
    assert.ok(preview.has(binding), "wrangler.jsonc: KV binding " + binding + " has no entry in previews.kv_namespaces, so wrangler preview fails on every branch build. Add one with its own namespace id.");
    assert.notEqual(preview.get(binding), id, "wrangler.jsonc: previews uses the production namespace " + id + " for " + binding + ", so a preview would write to production. Give it a separate namespace.");
  }
});
