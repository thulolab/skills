import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { textDigest } from "../../skills/growth/thulolab-website/assets/kit/site/lib/text-digest.ts";
import { ok, put, read, refused, run, site } from "./page-groups-site.mjs";

const SKILL = join(import.meta.dirname, "../../skills/growth/thulolab-seo"), BUNDLE = "seo/release";
process.env.THULOLAB_SEO_DIR = SKILL;
const today = [new Date().toISOString().slice(0, 10), new Date().toLocaleDateString("sv-SE")].sort()[0];
const ahead = (days) => new Date(Date.parse(today) + days * 86_400_000).toISOString().slice(0, 10);
const article = (made, slug, published, more = "") => put(made, "content/" + slug + ".md", "---\ntitle: " + slug + "\npath: /" + slug + "/\npublished: " + published + "\n" + more + "---\nText about " + slug + ".\n");
const certify = (made) => run(made, "scripts/last-release.ts", "--certify");
const ask = (made, verb, ...more) => run(made, join(SKILL, "scripts/certify.mjs"), verb, "--bundle", join(made, BUNDLE), ...more);
const again = (made) => ask(made, "issue", "--kind", "release", "--site", "site.example", "--run", "x", "--as-of", today);
const change = (made, name, edit) => { const path = join(made, BUNDLE, name), file = JSON.parse(readFileSync(path, "utf8")); edit(file); writeFileSync(path, JSON.stringify(file)); };
const told = (made) => JSON.parse(read(made, BUNDLE + "/release-days.json"));

function world() {
  const made = site();
  put(made, "site.config.json", JSON.stringify({ ...JSON.parse(read(made, "site.config.json")), release: { reviews: "reviews.json", reviewedFrom: "2026-01-01" } }));
  for (const [slug, day, more] of [["old", "2025-05-05"], ["out", "2026-05-05"], ["unread", "2026-06-06"], ["ahead", ahead(3)], ["queued", "queue"], ["draft", "2026-07-07", "draft: yes\n"]]) article(made, slug, day, more);
  put(made, "reviews.json", JSON.stringify(Object.fromEntries(["out", "ahead"].map((slug) => ["content/" + slug + ".md", { by: "Ana", text: textDigest(read(made, "content/" + slug + ".md")) }]))));
  ok(certify(made));
  return made;
}

test("the list of a site is certified, and it names what is out, what waits, the last day and the review", () => {
  const made = world();
  assert.deepEqual(told(made), { day: today, reviewed_from: "2026-01-01", out: ["/old/", "/out/"], held: ["/ahead/", "/queued/", "/unread/"], last: ahead(3), over: { days: [], weeks: [] } });
  ok(ask(made, "check", "--kind", "release"));
  ok(ask(made, "explain"), /5 articles on .*: 2 out, 3 held back, the last one dated .* An article dated from 2026-01-01 on needs a review/);
});

for (const [name, edit, id] of [
  ["an article without its review is listed as out", (one) => { one.out.push("/unread/"); one.held.pop(); }, "SEO-REL-001"],
  ["an article that waits is forgotten", (one) => { one.held.pop(); }, "SEO-REL-002"],
  ["nothing is said to wait", (one) => { one.last = null; }, "SEO-REL-005"],
  ["a full day is made up", (one) => { one.over.days = ["2026-05-05"]; }, "SEO-REL-009"],
  ["the list keeps quiet about the review", (one) => { one.reviewed_from = null; }, "SEO-REL-001"],
  ["the list is for another day", (one) => { one.day = ahead(1); }, "SEO-REL-001"],
]) test("no certificate when " + name, () => {
  const made = world();
  change(made, "release-days.json", edit);
  refused(ask(made, "check"), new RegExp("FAIL " + id));
  refused(again(made), new RegExp("FAIL " + id));
});

test("no certificate for a changed text, an impossible date or a record of another shape", () => {
  const made = world();
  change(made, "articles.json", ({ articles }) => { articles.find(({ path }) => path === "/out/").text = "0123456789abcdef"; });
  refused(again(made), /FAIL SEO-REL-001/);
  ok(certify(made));
  change(made, "articles.json", ({ articles }) => { articles[0].published = "2026-02-30"; });
  refused(again(made), /FAIL SEO-REL-007\n.*content\//);
  ok(certify(made));
  change(made, "articles.json", ({ articles }) => { delete articles[0].recorded; });
  assert.equal(again(made).status, 2);
});

test("a site that asks for no review and holds too many pages on one day says both", () => {
  const made = site();
  for (let i = 0; i < 9; i++) article(made, "a" + i, "2026-05-05");
  ok(certify(made), /asks for no review/);
  assert.deepEqual(told(made).over, { days: ["2026-05-05"], weeks: ["2026-05-04"] });
  ok(ask(made, "explain"), /The site asks for no review, so the date alone decides\. Over the limit: the day 2026-05-05, the week of 2026-05-04\./);
});

test("the day on stdout stays alone, and a mistyped flag is refused", () => {
  const made = world();
  const env = { ...process.env };
  delete env.SITE_CONFIG_FILE;
  assert.equal(spawnSync(process.execPath, ["scripts/last-release.ts", "--certify"], { cwd: made, encoding: "utf8", env }).stdout, ahead(3) + "\n");
  assert.equal(run(made, "scripts/last-release.ts", "--certfy").status, 2);
});
