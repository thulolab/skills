import test from "node:test";
import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { folder, withConfig } from "./with-config.mjs";

const NESTED = {
  paths: { built: "dist/site", public: "public/site", content: "content/blog", article: "/blog/{slug}/" },
  frontMatter: { fields: { h1: "title", title: "seo_title" } },
  workerPaths: ["/api/x", "/stop/*"],
};
const post = (extra = "") => "---\ntitle: Seen on the page\nseo_title: Seen in search\npublished: 2026-12-01\nupdated: 2026-12-02\n" + extra + "---\nBody\n";
const print = (expression) => "process.stdout.write(JSON.stringify(" + expression + "));";

test("articles are read from one folder per language, with the address and field names the site uses", () => {
  const root = folder({ "content/blog/hope.md": post(), "content/blog/es/esperanza.md": post("slug: la-esperanza\n"), "content/blog/notes.txt": "x" });
  const listed = withConfig(NESTED, 'import { listArticles } from "./site/lib/release.ts";' + print("listArticles(" + JSON.stringify(root) + ").map((a) => [a.path, a.lang, a.meta.h1, a.meta.title])"));
  assert.deepEqual(listed, [["/blog/hope/", "en", "Seen on the page", "Seen in search"], ["/es/blog/la-esperanza/", "es", "Seen on the page", "Seen in search"]]);
  const sources = withConfig(NESTED, 'import { loadSources } from "./scripts/lib/content-text.ts";' + print("loadSources(" + JSON.stringify(root) + ").map((s) => [s.path, s.url, s.lang])"));
  assert.deepEqual(sources, [["content/blog/hope.md", "/blog/hope/", "en"], ["content/blog/es/esperanza.md", "/es/blog/la-esperanza/", "es"]]);
});

test("a content folder that is not there, or an article that is a link, stops the run instead of checking nothing", () => {
  const call = (root) => withConfig(NESTED, 'import { listArticles } from "./site/lib/release.ts";' + print("listArticles(" + JSON.stringify(root) + ").length"));
  assert.throws(() => call(folder({ "content/hope.md": post() })), /content\/blog does not exist/);
  const linked = folder({ "content/blog/hope.md": post(), "elsewhere.md": post() });
  symlinkSync(join(linked, "elsewhere.md"), join(linked, "content/blog/linked.md"));
  assert.throws(() => call(linked), /linked\.md is a symbolic link/);
});

test("the content check fails when it finds no article or no built page", () => {
  const check = (root, args) => withConfig(NESTED, 'import { checkContent } from "./scripts/check-content.ts"; const said = []; console.log = (line) => said.push(line); const code = checkContent(' + JSON.stringify(args) + ", { root: " + JSON.stringify(root) + " });" + print("[code, said.join(' ')]"));
  const empty = check(folder({ "content/blog/readme.txt": "x" }), ["--source-only"]);
  assert.equal(empty[0], 1);
  assert.match(empty[1], /no article in content\/blog/);
  const unbuilt = check(folder({ "content/blog/hope.md": post() }), []);
  assert.equal(unbuilt[0], 1);
  assert.match(unbuilt[1], /dist\/site is not built/);
});

test("a page built as about.html is served at /about, and links and worker paths resolve that way", () => {
  const root = folder({
    "_headers": "/*\n  X-Frame-Options: DENY\n/site/about\n  X-Robots-Tag: noindex\n",
    "site/index.html": '<a href="/about">a</a><a href="/stop/12">s</a><a href="/gone">g</a>',
    "site/about.html": "<title>About</title>",
    "site/404.html": "<title>Lost</title>",
  });
  const built = JSON.stringify(join(root, "site"));
  assert.deepEqual(withConfig(NESTED, 'import { loadDocs, htmlFile } from "./scripts/lib/content-doc.ts";' + print("Object.keys(loadDocs(" + built + ")).map((url) => [url, htmlFile('', url)])")).sort(), [["/", "index.html"], ["/404.html", "404.html"], ["/about", "about.html"]]);
  const links = withConfig(NESTED, 'import { linkErrors } from "./scripts/lib/site-rules.ts"; import { readFileSync } from "node:fs";' + print('linkErrors("/", readFileSync(' + built + ' + "/index.html", "utf8"), ' + built + ")"));
  assert.equal(links.length, 1);
  assert.match(links[0], /\/gone/);
});
