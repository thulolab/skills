import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { folder, withConfig } from "./with-config.mjs";
import { withDate } from "../../scripts/lib/release-dates.ts";

const post = (path, published) => "---\ntitle: T\npath: " + path + "\npublished: " + published + "\n---\nBody\n";
const files = {
  "content/old.md": post("/old/", "2026-12-20"),
  "content/passed.md": post("/passed/", "2027-01-17"),
  "content/waiting.md": post("/waiting/", "2027-01-17"),
  "content/undated.md": post("/undated/", "queue"),
};
const GATE = { release: { reviews: "seo/reviews.json", reviewedFrom: "2026-12-27" } };
const LEDGER = { "seo/reviews.json": JSON.stringify({ "content/passed.md": {} }) };
const held = (config, root, day) => withConfig(config, 'import { heldUrls } from "./site/lib/release.ts"; process.stdout.write(JSON.stringify([...heldUrls(' + JSON.stringify(root) + ', "' + day + '")].sort()));');

test("an article goes live when its day has come and its review is recorded, not before either", () => {
  const root = folder({ ...files, ...LEDGER });
  assert.deepEqual(held(GATE, root, "2027-01-16"), ["/passed/", "/undated/", "/waiting/"]);
  assert.deepEqual(held(GATE, root, "2027-01-17"), ["/undated/", "/waiting/"]);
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

test("a page built without a review is named", () => {
  const root = folder({ ...files, ...LEDGER, "dist/index.html": "<title>H</title>", "dist/waiting/index.html": "<title>W</title>" });
  const run = withConfig(GATE, 'import { spawnSync } from "node:child_process"; const r = spawnSync(process.execPath, [' + JSON.stringify(join(import.meta.dirname, "../../scripts/check-site.ts")) + ', "--root", ' + JSON.stringify(join(root, "dist")) + '], { cwd: ' + JSON.stringify(root) + ', encoding: "utf8", env: { ...process.env, SITE_TODAY: "2027-01-17" } }); process.stdout.write(JSON.stringify(r.stdout + r.stderr));');
  assert.match(run, /\/waiting\/: was built, and seo\/reviews\.json has no review of it/);
});

test("a new date sets the day, the update and its text", () => {
  const next = withDate(post("/x/", "2026-12-20"), "2027-01-05", "en");
  assert.match(next, /published: 2027-01-05\nupdated: 2027-01-05\nupdated_text: 5 January 2027\n/);
});
