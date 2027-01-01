import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { folder, WEB } from "./with-config.mjs";
import { STREAM_SIZE, dueItems, itemsIn, modifiedOn, streamUrls, urlsIn } from "../../scripts/indexnow.ts";

const today = new Date().toISOString().slice(0, 10);
const entry = (path, day) => "<url><loc>https://example.test" + path + "</loc>" + (day ? "<lastmod>" + day + "</lastmod>" : "") + "</url>";
const sitemap = (...entries) => '<?xml version="1.0"?><urlset>' + entries.join("") + "</urlset>";
const NETWORK = `
import { appendFileSync } from "node:fs";
const { sitemap, codes, posts } = JSON.parse(process.env.NETWORK);
globalThis.setTimeout = (done) => { queueMicrotask(done); return 0; };
globalThis.fetch = async (url, options = {}) => {
  if (options.method !== "POST") return new Response(sitemap.text, { status: sitemap.status ?? 200 });
  appendFileSync(posts, JSON.stringify({ to: new URL(url).host, urls: JSON.parse(options.body).urlList }) + "\\n");
  const sent = (await import("node:fs")).readFileSync(posts, "utf8").trim().split("\\n").length;
  return new Response(null, { status: codes[Math.min(sent, codes.length) - 1] });
};
`;

function job(config = {}) {
  const base = JSON.parse(readFileSync(join(import.meta.dirname, "site.config.json"), "utf8"));
  const root = folder({ "network.mjs": NETWORK, "site.config.json": JSON.stringify({ ...base, indexNowKey: "abc123", ...config }) });
  const record = join(root, "indexnow.json"), posts = join(root, "posts");
  return {
    root, record,
    saved: () => JSON.parse(readFileSync(record, "utf8")),
    run(args, { text = sitemap(entry("/a/", today), entry("/b/", "2020-01-01")), status, codes = [200] } = {}) {
      writeFileSync(posts, "");
      const answer = spawnSync(process.execPath, ["--import", join(root, "network.mjs"), join(WEB, "scripts/indexnow.ts"), ...args, "--record", record], { cwd: WEB, encoding: "utf8", env: { ...process.env, SITE_CONFIG_FILE: join(root, "site.config.json"), NETWORK: JSON.stringify({ sitemap: { text, status }, codes, posts }) } });
      return { code: answer.status, out: answer.stdout + answer.stderr, posts: readFileSync(posts, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) };
    },
  };
}

test("indexnow: streamUrls sends unique URLs in batches with pauses, and stops at a refusal", async () => {
  const urls = Array.from({ length: 45 }, (_, i) => "https://example.test/p" + i + "/").concat(["https://example.test/p0/"]);
  const batches = [], sleeps = [];
  const sleep = async (ms) => { sleeps.push(ms); };
  assert.equal(await streamUrls(urls, async (list) => { batches.push(list); return true; }, sleep), true);
  assert.equal(batches.length, Math.ceil(45 / STREAM_SIZE));
  assert.deepEqual(batches.map((b) => b.length), [20, 20, 5]);
  assert.deepEqual(sleeps, [3000, 3000]);
  let asked = 0;
  assert.equal(await streamUrls(urls, async () => { asked += 1; return false; }, sleep), false);
  assert.equal(asked, 1);
});

test("indexnow: sitemap entries are read once each, with the day they changed", () => {
  const xml = sitemap(entry("/a/", "2026-12-21"), entry("/b/", "2026-12-20"), entry("/a/", "2026-12-21"));
  assert.deepEqual(urlsIn([xml]), ["https://example.test/a/", "https://example.test/b/", "https://example.test/a/"]);
  assert.deepEqual(modifiedOn(itemsIn([xml]), "2026-12-21"), [{ url: "https://example.test/a/", version: "2026-12-21" }]);
});

test("indexnow: an accepted change is not sent again, a later one is, and a refused one waits", () => {
  const record = { sent: { a: { version: "1" }, b: { version: "1" } }, waiting: { c: { version: "1" } } };
  assert.deepEqual(dueItems([{ url: "a", version: "1" }, { url: "b", version: "2" }], record), [{ url: "c", version: "1" }, { url: "b", version: "2" }]);
  assert.equal(dueItems([{ url: "a", version: "1" }], record, true).length, 2);
});

test("indexnow: two refusals fail the job, and the next run sends the same address once", () => {
  const it = job();
  const refused = it.run(["--released-today"], { codes: [429] });
  assert.equal(refused.code, 1, refused.out);
  assert.deepEqual(refused.posts.map(({ to }) => to), ["api.indexnow.org", "www.bing.com"]);
  assert.match(it.saved().waiting["https://example.test/a/"].reason, /api\.indexnow\.org\/indexnow answered HTTP 429.*bing/);
  const later = it.run(["--released-today", "--date", "2026-01-01"], { codes: [429, 202] });
  assert.equal(later.code, 0, later.out);
  assert.deepEqual(later.posts.at(-1), { to: "www.bing.com", urls: ["https://example.test/a/"] });
  assert.deepEqual(it.saved().waiting, {});
  assert.equal(it.saved().sent["https://example.test/a/"].status, 202);
  const quiet = it.run(["--released-today"]);
  assert.equal(quiet.code, 0);
  assert.equal(quiet.posts.length, 0);
  assert.match(quiet.out, /0 URLs to send, 0 of them refused before, 1 already accepted/);
});

test("indexnow: a refusal in the middle keeps what was accepted and holds the rest", () => {
  const it = job(), many = sitemap(...Array.from({ length: 45 }, (_, i) => entry("/p" + i + "/", today)));
  const answer = it.run(["--released-today"], { text: many, codes: [200, 500, 500] });
  assert.equal(answer.code, 1);
  assert.equal(answer.posts.length, 3);
  assert.deepEqual([Object.keys(it.saved().sent).length, Object.keys(it.saved().waiting).length], [20, 25]);
});

test("indexnow: a redirect is not an acceptance", () => assert.equal(job().run(["--released-today"], { codes: [304] }).code, 1));

test("indexnow: what could not be read fails and is not called unchanged", () => {
  for (const [args, options, message] of [
    [["--released-today"], { status: 503 }, /HTTP 503/],
    [["--released-today"], { text: "<html>down</html>" }, /is not a sitemap/],
    [["--sitemap"], {}, /sitemap\.xml/],
    [["nope", "nope2"], {}, /nope/],
    [["0000000000", "HEAD"], {}, /no earlier commit/],
    [["--released-today"], { text: sitemap("<url><loc>https://other.test/</loc><lastmod>" + today + "</lastmod></url>") }, /is not on example\.test/],
  ]) {
    const it = job({ paths: { built: "not-built", public: "public", content: "content", article: "" } }), answer = it.run(args, options);
    assert.equal(answer.code, 1, args + answer.out);
    assert.match(answer.out, message);
    assert.equal(answer.posts.length, 0);
    assert.ok(!existsSync(it.record));
  }
  assert.match(job({ indexNowKey: "" }).run(["--released-today"]).out, /indexNowKey is empty/);
});

test("indexnow: a mistyped command is refused, and a dry run records nothing", () => {
  for (const args of [[], ["--released-today", "--date", "2026-02-30"], ["--sitemap", "--released-today"], ["--live"], ["only-one"], ["--relased-today"]]) assert.equal(job().run(args).code, 2, args.join(" "));
  const it = job(), dry = it.run(["--released-today", "--dry-run"]);
  assert.equal(dry.code, 0);
  assert.equal(dry.posts.length, 0);
  assert.ok(!existsSync(it.record));
});

test("indexnow: a Git range sends the pages whose content changed", () => {
  const it = job(), site = folder({ "tools/data/sitemap-lastmod.json": JSON.stringify({ "/a/": { hash: "1" }, "/b/": { hash: "1" } }) });
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", ...args], { cwd: site, encoding: "utf8" }).trim();
  const commit = () => { git("add", "tools"); git("commit", "-qm", "x"); return git("rev-parse", "HEAD"); };
  git("init", "-q");
  const before = commit();
  writeFileSync(join(site, "tools/data/sitemap-lastmod.json"), JSON.stringify({ "/a/": { hash: "1" }, "/b/": { hash: "2" }, "/c/": { hash: "1" } }));
  const after = commit();
  const code = 'import { changedItems } from "./scripts/indexnow.ts"; process.stdout.write(JSON.stringify(changedItems("' + before + '", "' + after + '").map((item) => item.url)));';
  const answer = spawnSync(process.execPath, ["--input-type=module", "-e", code], { cwd: WEB, encoding: "utf8", env: { ...process.env, SITE_CONFIG_FILE: join(it.root, "site.config.json"), GIT_DIR: join(site, ".git") } });
  assert.match(answer.stdout + answer.stderr, /example\.test\/b\/","https:\/\/example\.test\/c\//);
});
