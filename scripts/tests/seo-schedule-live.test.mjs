import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { add, groups, ok, put, read, refused, run, site, write } from "./page-groups-site.mjs";

const LEDGER = "seo/released-pages.txt", ahead = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10), today = ahead(0);
const article = (made, slug, published) => put(made, "content/" + slug + ".md", "---\ntitle: " + slug + "\npath: /" + slug + "/\npublished: " + published + "\n---\nText about " + slug + ".\n");
const withLive = (...slugs) => {
  const made = site({ published: "/\n" });
  put(made, "site.config.json", JSON.stringify({ ...JSON.parse(read(made, "site.config.json")), knownRoutes: ["/"] }));
  ok(groups(made, "migrate"));
  for (const slug of slugs) { article(made, slug, "2026-02-02"); add(made, ["/" + slug + "/"]); }
  ok(write(made));
  for (const slug of slugs) article(made, slug, "queue");
  return made;
};

test("a live article in the queue is refused by name before anything is planned, and the rest is dated once it is out of the queue", () => {
  const made = withLive("a", "c"), steps = [["scripts/schedule.ts"], ["scripts/schedule.ts", "--dry-run"], ["scripts/shift-release.ts", "--from", ahead(5), "--days", "7"], ["scripts/shift-release.ts", "--from", ahead(5), "--days", "7", "--dry-run"]];
  article(made, "b", "queue");
  article(made, "d", ahead(10));
  const before = ["a", "b", "c", "d"].map((slug) => read(made, "content/" + slug + ".md"));
  for (const step of steps) {
    const out = run(made, ...step);
    refused(out, new RegExp("/a/ is live since " + today + " in seo/released-pages\\.txt, and its article says queue[^]*/c/ is live since " + today + "[^]*Nothing was planned[^]*Give it its date back or review its text again[^]*seo/retired-urls\\.json"));
    assert.doesNotMatch(out.text, /\/b\/|\/d\/|certified/);
  }
  assert.deepEqual(["a", "b", "c", "d"].map((slug) => read(made, "content/" + slug + ".md")), before);
  assert.ok(!existsSync(join(made, "seo/schedules")));
  article(made, "a", "2026-02-02");
  article(made, "c", "2026-02-02");
  ok(run(made, "scripts/schedule.ts"), /The plan is certified[^]*Dated 1 queued articles/);
  assert.match(read(made, "content/b.md"), /published: \d{4}-/);
});

test("a queued article whose recorded day has not come is only planned, so it gets a date", () => {
  const made = withLive();
  article(made, "b", "queue");
  put(made, LEDGER, read(made, LEDGER) + "articles\t/b/\t" + ahead(9) + "\n");
  ok(run(made, "scripts/schedule.ts"), /Dated 1 queued articles/);
});
