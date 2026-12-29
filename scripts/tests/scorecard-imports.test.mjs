import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { configProblems } from "../../skills/growth/thulolab-seo/scripts/scorecard/config.mjs";
import { collectLinks } from "../../skills/growth/thulolab-seo/scripts/scorecard/links-import.mjs";
import { analyzeLinks } from "../../skills/growth/thulolab-seo/scripts/scorecard/links.mjs";
import { collectSearch } from "../../skills/growth/thulolab-seo/scripts/scorecard/search-collect.mjs";

const ASSETS = join(import.meta.dirname, "../../skills/growth/thulolab-seo/assets"), NOW = "2026-12-29T12:00:00Z";
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const config = read(join(ASSETS, "scorecard.config.example.json")), rejected = read(join(ASSETS, "scorecard-imports/rejected.json"));
function copy(file, change) {
  const base = mkdtempSync(join(tmpdir(), "scorecard-templates-")), at = join(base, "seo/scorecard");
  cpSync(join(ASSETS, "scorecard-imports"), at, { recursive: true });
  if (file) { const path = join(at, file), value = read(path); change(value); writeFileSync(path, JSON.stringify(value)); }
  return base;
}
const search = async (base) => (await collectSearch({ config, base, now: NOW, offline: true })).find((e) => e.source === "search");
const links = (base) => collectLinks({ config, base, now: NOW });

test("the shipped config and import examples work as they are", async () => {
  assert.deepEqual(configProblems(config), []);
  const base = copy(), got = await search(base);
  assert.equal(got.rows.totals.current.clicks, 126);
  assert.equal(got.status, "partial");
  const rows = links(base);
  assert.equal(rows.status, "complete");
  const [p] = analyzeLinks(rows.rows, { config, now: NOW, prior: null }).providers;
  assert.deepEqual([p.good, p.reviewed, p.sampled], [1, 2, 2]);
});

test("each listed fault is refused with the message beside it", async () => {
  for (const { change, because } of rejected.search) {
    const got = await search(copy("search/overall-2026-12-25.import.json", (m) => Object.assign(m, change)));
    assert.equal(got.status, "invalid", because);
    assert.ok(got.reasons[0].text.includes(because), `${got.reasons[0].text} / ${because}`);
  }
  for (const [list, file, pick] of [[rejected.links, "links/2026-12-20.import.json", (m) => m], [rejected.ratings, "link-ratings.json", (m) => m.ratings[0]]]) for (const { change, because } of list) {
    const got = links(copy(file, (m) => Object.assign(pick(m), change)));
    assert.equal(got.status, "invalid", because);
    assert.ok(got.reasons[0].text.includes(because), `${got.reasons[0].text} / ${because}`);
  }
});
