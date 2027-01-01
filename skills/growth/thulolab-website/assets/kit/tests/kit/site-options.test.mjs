import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { folder, WEB, withConfig } from "./with-config.mjs";

const print = (expression) => "process.stdout.write(JSON.stringify(" + expression + "));";
const BASE = readFileSync(join(import.meta.dirname, "site.config.json"), "utf8");
const page = (body, head = "") => '<!doctype html><html lang="en"><head><title>T</title>' + head + "</head><body>" + body + "</body></html>";

function postbuild(files, plugin) {
  const config = { ...JSON.parse(BASE), postbuild: plugin ? ["tools/plugin.mjs"] : [] };
  config.paths = { ...config.paths, built: "dist/app" };
  const root = folder({ "site.config.json": JSON.stringify(config), "public/_headers": "/*\n", ...(plugin ? { "tools/plugin.mjs": plugin } : {}), ...files });
  for (const path of ["tools/postbuild.mjs", "scripts/lib/node-version.mjs", "site/lib/site-config.ts"]) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    cpSync(join(WEB, path), join(root, path));
  }
  symlinkSync(join(WEB, "node_modules"), join(root, "node_modules"), "dir");
  const env = { ...process.env };
  delete env.SITE_CONFIG_FILE;
  return { root, run: spawnSync(process.execPath, [join(root, "tools/postbuild.mjs")], { cwd: root, encoding: "utf8", env }) };
}

test("postbuild runs each plug-in once, then passes every page through it, and checks the result", () => {
  const files = { "dist/app/index.html": page("<p>one</p>"), "dist/app/a/index.html": page("<p>one</p>") };
  const good = postbuild(files, 'import { writeFileSync } from "node:fs"; export default ({ root }) => writeFileSync(root + "/made.txt", "x"); export const page = (html) => html.replace("one", "two");');
  assert.equal(good.run.status, 0, good.run.stderr);
  assert.ok(existsSync(join(good.root, "dist/app/made.txt")) && existsSync(join(good.root, "dist/_headers")));
  assert.match(readFileSync(join(good.root, "dist/app/a/index.html"), "utf8"), /two/);
  const bad = postbuild(files, 'export const page = (html) => html.replace("<p>", "<p style=\\"color:red\\">");');
  assert.equal(bad.run.status, 1);
  assert.match(bad.run.stderr, /style attribute/);
});

test("postbuild refuses a paths.built the build did not write", () => {
  const { run } = postbuild({ "dist/other/index.html": page("") });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /dist\/app\/index\.html is not in the build/);
});

const SCHEMA = 'import { checkPage } from "./scripts/lib/schema-checks.ts"; import { Doc } from "./scripts/lib/content-doc.ts"; const run = (url, body) => { const raw = "<html lang=en><head><link rel=canonical href=https://example.test" + url + ">" + body + "</head><body></body></html>"; const doc = new Doc(url, raw); return checkPage(doc, raw, "/nowhere", { [url]: doc }, "2026-12-22", new Set(["/a/"])); }; const ld = (node) => \'<script type="application/ld+json">\' + JSON.stringify({ "@context": "https://schema.org", ...node }) + "</script>";';

test("schema.article names the type an article page needs, and its own node carries dates, publisher and page", () => {
  const code = SCHEMA + print('[run("/a/", ld({ "@type": "BlogPosting", headline: "H" })).filter((m) => /article page has no Article|own JSON-LD lacks/.test(m)).length, run("/a/", ld({ "@type": "BlogPosting", dateModified: "2026-12-01", publisher: "P", description: "D", mainEntityOfPage: { "@id": "https://example.test/a/" } })).filter((m) => /article page has no Article|own JSON-LD lacks|mainEntityOfPage/.test(m)).length]');
  assert.deepEqual(withConfig({}, code), [1, 1]);
  assert.deepEqual(withConfig({ schema: { article: ["BlogPosting"] } }, code), [4, 0]);
});

test("schema.required adds properties to a type; a list may name pages on another host but not a missing page here", () => {
  const code = SCHEMA + print('[run("/b/", ld({ "@type": "HowTo", name: "N" })).filter((m) => m.includes("HowTo JSON-LD lacks step")).length, ...["https://example.test/gone/", "https://elsewhere.example/x"].map((url) => run("/b/", ld({ "@type": "ItemList", itemListElement: [{ "@type": "ListItem", position: 1, name: "n", url }] })).filter((m) => m.includes("is not a built page")).length)]');
  assert.deepEqual(withConfig({}, code), [0, 1, 0]);
  assert.deepEqual(withConfig({ schema: { required: { HowTo: ["name", "step"] } } }, code), [1, 1, 0]);
});

test("a FAQ entry that is not a Question with an Answer fails", () => {
  const code = SCHEMA + print('["Answer", "Thing"].map((type) => run("/b/", ld({ "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: "Q?", acceptedAnswer: { "@type": type, text: "A" } }] })).filter((m) => m.includes("not a Question with an Answer")).length)');
  assert.deepEqual(withConfig({}, code), [0, 1]);
});

test("a tag in schema.repeatedMeta may appear twice, any other may not", () => {
  const code = 'import { duplicateMetaErrors } from "./scripts/lib/schema-helpers.ts";' + print('duplicateMetaErrors("/", \'<meta name="theme-color" content="#fff"><meta name="theme-color" content="#000"><meta name="referrer" content="a"><meta name="referrer" content="b">\').length');
  assert.equal(withConfig({ schema: { repeatedMeta: [] } }, code), 2);
  assert.equal(withConfig({ schema: { repeatedMeta: ["theme-color"] } }, code), 1);
});

test("icons and the manifest are asked of indexable pages, and the home page names the touch icon", () => {
  const icon = '<link rel="apple-touch-icon" href="/assets/touch.png?v=2">';
  const root = folder({ "index.html": page("", icon), "favicon.ico": "", "assets/touch.png": "", "site.webmanifest": '{"icons":[]}' });
  const empty = folder({ "index.html": page("", icon), "favicon.ico": "", "site.webmanifest": '{"icons":[]}' });
  const code = 'import { headErrors, manifestErrors } from "./scripts/lib/site-rules.ts";' + print('[...["index", "noindex"].map((robots) => headErrors("/x", \'<meta name="robots" content="\' + robots + \'">\').filter((m) => m.includes("web app manifest")).length), ...[' + JSON.stringify(root) + "," + JSON.stringify(empty) + '].map((root) => manifestErrors(root).filter((m) => m.includes("touch.png is missing")).length)]');
  assert.deepEqual(withConfig({}, code), [1, 0, 0, 1]);
});

test("only a badge listed in hiddenLinks may carry its own tracking parameter", () => {
  const badge = "https://badges.example/x?utm_source=badge";
  const code = 'import { externalLinks } from "./scripts/lib/content-pages.ts"; import { Doc } from "./scripts/lib/content-doc.ts";' + print('externalLinks(new Doc("/", \'<main><a href="' + badge + '">b</a></main>\'), {}).length');
  assert.equal(withConfig({ hiddenLinks: [] }, code), 1);
  assert.equal(withConfig({ hiddenLinks: [badge] }, code), 0);
});

test("a feed is asked only of pages in a language that has one, and a mail template may style inline", () => {
  const root = folder({ "index.html": page(""), "de/index.html": page("") });
  const config = { ...JSON.parse(BASE), languages: { en: "en", de: "de" }, feeds: ["en"] };
  const file = join(folder({ "site.config.json": JSON.stringify(config) }), "site.config.json");
  const run = spawnSync(process.execPath, ["scripts/check-site.ts", "--root", root], { cwd: WEB, encoding: "utf8", env: { ...process.env, SITE_CONFIG_FILE: file } });
  assert.match(run.stdout, /^\/: does not advertise \/rss\.xml/m);
  assert.doesNotMatch(run.stdout, /^\/de\/: does not advertise/m);
});

test("a feed holds every released article except the hidden ones", async () => {
  const { feedMembers } = await import("../../scripts/check-site.ts");
  const check = (...listed) => feedMembers("/rss.xml", new Set(listed), ["/a/", "/b/", "/shut/"], "en", { "/shut/": "weak" });
  assert.deepEqual(check("/a/", "/b/"), []);
  assert.deepEqual(check("/a/"), ["/rss.xml: misses released page /b/"]);
  assert.match(check("/a/", "/b/", "/shut/").join(), /lists \/shut\/, which is hidden from search/);
  assert.match(check("/a/", "/b/", "/other/").join(), /\/other\/, which is not a released en article/);
});

test("a heading written as HTML counts for heading levels", async () => {
  const { headings } = await import("../../scripts/lib/content-text.ts");
  const { make } = await import("./content-helpers.mjs");
  assert.deepEqual(headings(make("x", "<h2>A <em>b</em></h2>\n\n#### C\n")).map(([, level, text]) => [level, text]), [[2, "A b"], [4, "C"]]);
});

test("writing a baseline keeps the named faults another checker owns, and drops a count that no rule can name", async () => {
  const { adopt } = await import("../../scripts/lib/baseline.ts");
  const before = { adopted: { "md.old": 1 }, open: [], places: { "copy.dashes": { "/x/": ["m", "m"], "/y/": 2 } } };
  const run = { complete: true, crashed: false, held: [], found: { "md.depth": { "a.md": ["m"] } } };
  assert.deepEqual(JSON.parse(JSON.stringify(adopt(before, { "md.depth": 1 }, run).places)), { "copy.dashes": { "/x/": ["m", "m"] }, "md.depth": { "a.md": ["m"] } });
});

test("the dash rule skips a quoted verse and still reads its citation and the page around it", async () => {
  const { dashErrors } = await import("../../scripts/lib/site-copy.ts");
  const verse = (cite) => '<p>Ours.</p><blockquote data-scripture data-ref="EPH 2:8-9"><p>genom tro \u2014 och det</p><cite>' + cite + "</cite></blockquote>";
  assert.deepEqual(dashErrors({ url: "/a/" }, verse("Ef 2:8-9")), []);
  assert.equal(dashErrors({ url: "/a/" }, verse("Ef 2:8\u20139")).length, 1);
  assert.equal(dashErrors({ url: "/a/" }, verse("Ef 2:8-9") + "<p>Ours \u2014 again.</p>").length, 1);
  assert.equal(dashErrors({ url: "/a/" }, "<blockquote><p>Someone \u2014 else</p></blockquote>").length, 1);
});

test("check-site lowers its own baseline entries with --prune-baseline and leaves the other rules and held pages", async () => {
  const { pruneSiteBaseline } = await import("../../scripts/check-site.ts");
  const { readJson } = await import("../../scripts/lib/content-state.ts");
  const adoption = [{ by: "Ana", on: "2026-12-01", rules: { "copy.dashes": 1, "md.depth": 1 } }], list = (n) => Array(n).fill("m");
  const before = { _adopted: adoption, "copy.dashes": { "/fixed/": list(2), "/held/": list(1), "/left/": list(3) }, "md.depth": { "a.md": list(1) } };
  const path = join(folder({ "b.json": JSON.stringify(before) }), "b.json");
  assert.deepEqual(pruneSiteBaseline(path, [["copy.dashes", "/left/", "m"]], new Set(["/held/"])), { code: 0, removed: 4 });
  assert.deepEqual(readJson(path, {}), { _adopted: adoption, "copy.dashes": { "/held/": list(1), "/left/": list(1) }, "md.depth": { "a.md": list(1) } });
});
