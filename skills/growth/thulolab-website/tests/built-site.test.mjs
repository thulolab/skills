import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { inside, makeSite, page, put, urlFile } from "./gate-fixture.mjs";

const HIDDEN = { "/single/": "<meta name='robots' content='noindex'>", "/bare/": "<meta name=robots content=noindex>", "/capital/": '<meta name="ROBOTS" content="NOINDEX, follow">', "/follow/": '<meta name="robots" content="noindex, follow">', "/none/": '<meta name="robots" content="none">', "/google/": '<meta name="googlebot" content="noindex">' };

test("a page hidden in any spelling is hidden for every checker and stays out of the sitemap", () => {
  const { site } = makeSite([{ url: "/" }, { url: "/shown/" }]);
  for (const [url, meta] of Object.entries(HIDDEN)) put(site, urlFile(url), page({ url }).replace("</head>", meta + "</head>"));
  const seen = inside(site, `
    import { readFileSync } from "node:fs";
    import { resolve } from "node:path";
    import { loadContext } from "./scripts/lib/seo/context.ts";
    import { pages } from "./scripts/lib/html-reader.ts";
    import { indexable, loadDocs } from "./scripts/lib/content-doc.ts";
    import { saysNoindex } from "./scripts/lib/seo/applies.ts";
    import { writeSitemap } from "./integrations/sitemap.ts";
    const c = loadContext();
    writeSitemap(resolve("dist"));
    console.log(JSON.stringify({ gate: [...c.indexable], rules: [...c.docs.values()].filter((d) => !saysNoindex(d)).map((d) => d.url), pages: pages("dist").filter((p) => p.indexable).map((p) => p.url), content: Object.values(loadDocs("dist")).filter(indexable).map((d) => d.url), sitemap: [...readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname) }));`);
  for (const [reader, urls] of Object.entries(seen)) assert.deepEqual(urls.sort(), ["/", "/shown/"], reader);
});

test("the sitemap names a page built as about.html by the address it is served at", () => {
  const { site } = makeSite([{ url: "/" }, { url: "/about" }]);
  const listed = inside(site, 'import { readFileSync } from "node:fs"; import { resolve } from "node:path"; import { readableDigest, writeSitemap } from "./integrations/sitemap.ts"; import { mkdirSync, writeFileSync } from "node:fs"; mkdirSync("tools/data", { recursive: true }); writeFileSync("tools/data/sitemap-lastmod.json", JSON.stringify({ "/about.html": { hash: readableDigest(readFileSync("dist/about.html", "utf8")), lastmod: "2026-02-03" } })); writeSitemap(resolve("dist")); if (!readFileSync("dist/sitemap.xml", "utf8").includes("2026-02-03")) throw new Error("the recorded date is lost"); console.log(JSON.stringify([...readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname)));');
  assert.deepEqual(listed, ["/", "/about"]);
});

test("a feed entry on another host, a second entry for one page and an entry with no address are faults", () => {
  const { site } = makeSite([{ url: "/" }]);
  const faults = inside(site, `
    import { feedEntries } from "./scripts/lib/published-lists.ts";
    import { ORIGIN } from "./site/lib/site-config.ts";
    const item = (link) => "<item><title>t</title>" + link + "</item>", entry = (link) => "<entry><title>t</title>" + link + "</entry>";
    const rss = (...links) => feedEntries("/rss.xml", "<rss>" + links.map(item).join("") + "</rss>").faults;
    const own = (path) => "<link>" + ORIGIN + path + "</link>";
    console.log(JSON.stringify([rss(own("/a/"), own("/b/")), rss("<link>https://staging.test/a/</link>"), rss(own("/a/"), own("/a/")), rss(""), feedEntries("/atom.xml", "<feed>" + entry("<link rel='alternate' href='" + ORIGIN + "/a/'/>") + "</feed>"), feedEntries("/rss.xml", "<rss><item><link><![CDATA[" + ORIGIN + "/a/]]></link></item></rss>").paths]));`);
  assert.deepEqual(faults[0], []);
  assert.match(faults[1][0], /staging\.test.*another host/);
  assert.match(faults[2][0], /\/a\/ more than once/);
  assert.match(faults[3][0], /entry 1 has no address/);
  assert.deepEqual(faults[4], { paths: ["/a/"], faults: [] });
  assert.deepEqual(faults[5], ["/a/"]);
});

test("the gate's saved result is not reused after any input changed", () => {
  const { site } = makeSite([{ url: "/" }]);
  const other = join(mkdtempSync(join(tmpdir(), "kit-key-")), "site.config.json");
  const keys = inside(site, `
    import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
    import { resultKey } from "./scripts/lib/seo/result-key.ts";
    const key = () => resultKey({ rule: ["meta.canonical"] }, null);
    const out = { start: key(), again: key() };
    const put = (name, path, text) => { mkdirSync(path.split("/").slice(0, -1).join("/") || ".", { recursive: true }); writeFileSync(path, text); out[name] = key(); };
    put("headers", "public/_headers", "/*\\n  X-Robots-Tag: noindex\\n");
    put("reviews", "editorial/reviews.json", "{}");
    put("evidence", "evidence/console.csv", "1");
    put("page", "dist/index.html", "<title>x</title>");
    put("script", "scripts/own-check.mjs", "1");
    process.env.SITE_TODAY = "2026-12-01"; out.day = key();
    process.env.SITE_CONFIG_FILE = ${JSON.stringify(other)};
    put("config", process.env.SITE_CONFIG_FILE, readFileSync("site.config.json", "utf8"));
    console.log(JSON.stringify(out));`);
  assert.equal(keys.start, keys.again);
  const rest = Object.fromEntries(Object.entries(keys).filter(([name]) => name !== "again"));
  assert.equal(new Set(Object.values(rest)).size, Object.keys(rest).length, JSON.stringify(rest, null, 1));
});

test("a saved pass of the site's tests is used again only while nothing it reads changed", () => {
  const { site } = makeSite([{ url: "/" }]);
  rmSync(join(site, "tests/kit"), { recursive: true });
  put(site, "tests/kit/one.test.mjs", 'import { readFileSync } from "node:fs";\nimport { test } from "node:test";\ntest("one", () => { if (readFileSync("content/answer.txt", "utf8") !== "yes") throw new Error("no"); });\n');
  put(site, "content/answer.txt", "yes");
  const env = { ...process.env, SITE_CACHE: join(site, "..", "cache") };
  for (const name of ["SITE_CONFIG_FILE", "NODE_TEST_CONTEXT"]) delete env[name];
  const run = () => spawnSync(process.execPath, ["scripts/run-tests.mjs"], { cwd: site, encoding: "utf8", env });
  const first = run();
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.match(first.stdout, /pass 1/);
  assert.equal(run().stdout, first.stdout);
  put(site, "content/answer.txt", "no");
  assert.equal(run().status, 1);
  assert.equal(run().status, 1);
});

test("the build identity changes with any deployed file, beside the pages folder and behind a linked folder too", () => {
  const { site } = makeSite([{ url: "/" }]);
  const made = mkdtempSync(join(tmpdir(), "kit-linked-"));
  writeFileSync(join(made, "one.txt"), "1");
  mkdirSync(join(site, "dist/app"), { recursive: true });
  const config = JSON.parse(readFileSync(join(site, "site.config.json"), "utf8"));
  put(site, "site.config.json", JSON.stringify({ ...config, paths: { ...config.paths, built: "dist/app" } }));
  put(site, "dist/app/index.html", "<title>x</title>");
  put(site, "dist/_headers", "/*\n  A: 1\n");
  symlinkSync(made, join(site, "dist/app/linked"), "dir");
  const seen = inside(site, `
    import { writeFileSync } from "node:fs";
    import { outputDigest } from "./scripts/lib/seo/build-identity.ts";
    const out = [outputDigest()];
    for (const [path, text] of [["dist/_headers", "/*\\n  A: 2\\n"], ["dist/app/index.html", "<title>y</title>"], [${JSON.stringify(join(made, "one.txt"))}, "2"], ["dist/app/new.txt", ""]]) { writeFileSync(path, text); out.push(outputDigest()); }
    console.log(JSON.stringify(out));`);
  assert.equal(new Set(seen.map((s) => s.digest)).size, 5, JSON.stringify(seen));
  assert.deepEqual(seen.map((s) => s.files), [4, 4, 4, 4, 5]);
});

test("a build that reads an environment variable the cache key leaves out fails and names it", () => {
  const { repo, site } = makeSite([{ url: "/" }]);
  put(site, "site/pages/index.astro", "---\nconst a = process.env.MAP_TOKEN, b = import.meta.env.PRICE, c = import.meta.env.PROD, d = process.env.PUBLIC_A, e = process.env[\"OTHER_KEY\"];\n---\n<p>{a}</p>\n");
  put(site, "reads.jsonl", ['"bundle"', JSON.stringify(join(site, "site/pages/index.astro"))].join("\n"));
  const said = inside(site, `import { undeclaredInputs } from "./scripts/lib/build-undeclared.mjs"; console.log(JSON.stringify(undeclaredInputs(${JSON.stringify(site)}, ${JSON.stringify(repo)}, "reads.jsonl")));`);
  assert.deepEqual(said.map((line) => /variable (\w+)/.exec(line)?.[1]), ["MAP_TOKEN", "OTHER_KEY", "PRICE"]);
  assert.match(said[0], /build\.envInputs/);
});
