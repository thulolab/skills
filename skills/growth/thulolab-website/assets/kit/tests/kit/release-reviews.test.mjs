import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { folder, withConfig } from "./with-config.mjs";
import { withDate } from "../../scripts/lib/release-dates.ts";
import { textDigest } from "../../site/lib/text-digest.ts";

const post = (path, published) => "---\ntitle: T\npath: " + path + "\npublished: " + published + "\n---\nBody\n";
const files = {
  "content/old.md": post("/old/", "2026-12-20"),
  "content/passed.md": post("/passed/", "2027-01-17"),
  "content/waiting.md": post("/waiting/", "2027-01-17"),
  "content/undated.md": post("/undated/", "queue"),
};
const GATE = { release: { reviews: "seo/reviews.json", reviewedFrom: "2026-12-27" } };
const LEDGER = { "seo/reviews.json": JSON.stringify({ "content/passed.md": { by: "the owner", text: textDigest(files["content/passed.md"]) } }) };
const held = (config, root, day) => withConfig(config, 'import { heldUrls } from "./site/lib/release.ts"; process.stdout.write(JSON.stringify([...heldUrls(' + JSON.stringify(root) + ', "' + day + '")].sort()));');

test("an article goes live when its day has come and its review is recorded, not before either", () => {
  const root = folder({ ...files, ...LEDGER });
  assert.deepEqual(held(GATE, root, "2027-01-16"), ["/passed/", "/undated/", "/waiting/"]);
  assert.deepEqual(held(GATE, root, "2027-01-17"), ["/undated/", "/waiting/"]);
});

test("a review belongs to the text that was read: changed words wait for a new one, a new date does not", () => {
  const typo = files["content/passed.md"].replace("Body", "Bodi"), moved = withDate(files["content/passed.md"], "2027-01-16", "en");
  assert.deepEqual(held(GATE, folder({ ...files, ...LEDGER, "content/passed.md": typo }), "2027-01-17"), ["/passed/", "/undated/", "/waiting/"]);
  assert.deepEqual(held(GATE, folder({ ...files, ...LEDGER, "content/passed.md": moved }), "2027-01-17"), ["/undated/", "/waiting/"]);
  const again = JSON.stringify({ "content/passed.md": { text: textDigest(typo), read: "only the typo changed" } });
  assert.deepEqual(held(GATE, folder({ ...files, "content/passed.md": typo, "seo/reviews.json": again }), "2027-01-17"), ["/undated/", "/waiting/"]);
  for (const head of ["title: U", "description: new"]) assert.notEqual(textDigest(files["content/passed.md"].replace("title: T", head)), textDigest(files["content/passed.md"]));
});

test("a review that does not say which text was read stops the build and names the way over", () => {
  for (const entry of [{}, "read", { text: "" }, null]) assert.throws(() => held(GATE, folder({ ...files, "seo/reviews.json": JSON.stringify({ "content/passed.md": entry }) }), "2027-01-17"), /the review of content\/passed\.md does not say which text was read[^]*certify\.mjs migrate[^]*--by/);
});

test("without a review file the date alone decides", () => {
  assert.deepEqual(held({}, folder(files), "2027-01-17"), ["/undated/"]);
});

test("a review file that is missing, or a start that is not a day, stops the build", () => {
  assert.throws(() => held(GATE, folder(files), "2027-01-17"), /seo\/reviews\.json does not exist/);
  assert.throws(() => held({ release: { ...GATE.release, reviewedFrom: "" } }, folder({ ...files, ...LEDGER }), "2027-01-17"), /release\.reviewedFrom/);
});

test("an article waiting for its review does not count as released since the last record, and does not set the release day", () => {
  const root = folder({ ...files, ...LEDGER });
  const since = withConfig(GATE, 'import { releasedSince } from "./site/lib/release.ts"; process.stdout.write(JSON.stringify([...releasedSince({ "/": { lastmod: "2026-12-24" } }, ' + JSON.stringify(root) + ', "2027-01-20").keys()]));');
  assert.deepEqual(since, ["/passed/"]);
});

test("the review file is an input of the build, so a recorded review is never served from an older build", () => {
  assert.ok(withConfig(GATE, 'import { INPUT_FILES } from "./scripts/lib/build-cache-key.mjs"; process.stdout.write(JSON.stringify(INPUT_FILES));').includes("seo/reviews.json"));
});

const checked = (files) => {
  const root = folder(files);
  return withConfig(GATE, 'import { spawnSync } from "node:child_process"; const r = spawnSync(process.execPath, [' + JSON.stringify(join(import.meta.dirname, "../../scripts/check-site.ts")) + ', "--root", ' + JSON.stringify(join(root, "dist")) + '], { cwd: ' + JSON.stringify(root) + ', encoding: "utf8", env: { ...process.env, SITE_TODAY: "2027-01-17" } }); process.stdout.write(JSON.stringify(r.stdout + r.stderr));');
};

test("a page built without a review is named", () => {
  const run = checked({ ...files, ...LEDGER, "dist/index.html": "<title>H</title>", "dist/waiting/index.html": "<title>W</title>" });
  assert.match(run, /\/waiting\/: was built, and seo\/reviews\.json has no review of it/);
  const changed = checked({ ...files, ...LEDGER, "content/passed.md": files["content/passed.md"] + "More.\n", "dist/index.html": "<title>H</title>" });
  assert.match(changed, /note: \/passed\/ stays out of the build: seo\/reviews\.json has a review of an older text\. Read it again, then record \"text\": \"[0-9a-f]{16}\"/);
});

test("a new date sets the day, the update and its text", () => {
  const next = withDate(post("/x/", "2026-12-20"), "2027-01-05", "en");
  assert.match(next, /published: 2027-01-05\nupdated: 2027-01-05\nupdated_text: 5 January 2027\n/);
});
