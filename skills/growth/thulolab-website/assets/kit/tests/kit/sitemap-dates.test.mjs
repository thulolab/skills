import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { articleDates, readableDigest } from "../../integrations/sitemap.ts";
import { itemsIn, modifiedOn } from "../../scripts/indexnow.ts";
import { folder, withConfig } from "./with-config.mjs";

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

test("the typed date of an article is its front matter updated date, or published when it has none", () => {
  const root = mkdtempSync(join(tmpdir(), "kit-dates-"));
  const dir = join(root, "content");
  mkdirSync(dir);
  writeFileSync(join(dir, "a.md"), "---\ntitle: A\npath: /a/\npublished: 2026-12-01\nupdated: 2026-12-11\n---\nBody\n");
  writeFileSync(join(dir, "b.md"), "---\ntitle: B\npath: /b/\npublished: 2026-12-05\n---\nBody\n");
  const dates = articleDates(root);
  assert.equal(dates.get("/a/").updated, "2026-12-11");
  assert.equal(dates.get("/b/").updated, "2026-12-05");
});

const built = (words, updated, state, day, { ci = false, shown = updated } = {}) => {
  const site = folder({ "content/a.md": "---\ntitle: A\npath: /a/\npublished: 2026-11-01\nupdated: " + updated + "\n---\n" + words + "\n", ...(state ? { "state.json": JSON.stringify(state) } : {}) });
  const root = folder({ "a/index.html": page("prose", 'Updated <time datetime="' + updated + '">' + shown + "</time> " + words) });
  const { warnings } = withConfig({}, 'import { writeSitemap } from "./integrations/sitemap.ts"; process.stdout.write(JSON.stringify(writeSitemap(' + JSON.stringify(root) + ", { ci: " + ci + ", site: " + JSON.stringify(site) + " })));", { SITE_TODAY: day, SITE_STATE_FILE: join(site, "state.json") });
  return { state: JSON.parse(readFileSync(join(site, "state.json"), "utf8")), items: itemsIn([readFileSync(join(root, "sitemap.xml"), "utf8")]), warnings };
};

test("a later typed date with the same words moves no lastmod, and nothing is sent to IndexNow for it", () => {
  const first = built("Same words.", "2026-11-01", null, "2026-11-01"), typed = built("Same words.", "2026-12-30", first.state, "2026-12-30");
  assert.equal(first.state["/a/"].lastmod, "2026-11-01");
  assert.equal(typed.state["/a/"].lastmod, "2026-11-01");
  assert.deepEqual(modifiedOn(typed.items, "2026-12-30"), []);
});

test("changed words move the lastmod, with the typed date when it is new and with today when nobody typed one", () => {
  const { state } = built("Old words.", "2026-11-01", null, "2026-11-01");
  const typed = built("New words.", "2026-12-20", state, "2026-12-22"), forgotten = built("New words.", "2026-11-01", state, "2026-12-22"), ahead = built("New words.", "2027-03-01", state, "2026-12-22");
  assert.deepEqual([typed, forgotten, ahead].map((one) => one.state["/a/"].lastmod), ["2026-12-20", "2026-12-22", "2026-12-22"]);
  assert.equal(modifiedOn(forgotten.items, "2026-12-22").length, 1);
  assert.equal(built("New words.", "2026-12-22", forgotten.state, "2026-12-25").state["/a/"].lastmod, "2026-12-22");
  assert.deepEqual(built("New words.", "2026-11-01", state, "2026-12-22", { ci: true }).warnings, ["/a/"]);
  assert.deepEqual(built("New words.", "2026-12-20", state, "2026-12-22", { ci: true }).warnings, []);
});

test("a state file of an older kit, which counted the printed date as words, keeps its dates", () => {
  const html = page("prose", 'Updated <time datetime="2026-11-01">1 November</time> Same words.');
  const older = { "/a/": { hash: readableDigest(html), lastmod: "2026-11-01" } };
  const next = built("Same words.", "2026-11-01", older, "2026-12-30", { shown: "1 November" });
  assert.equal(next.state["/a/"].lastmod, "2026-11-01");
  assert.notEqual(next.state["/a/"].hash, older["/a/"].hash);
  assert.notEqual(readableDigest(html, ["2026-12-01"]), readableDigest(html, ["2026-11-01"]), "another day on the page still counts as its words");
});
