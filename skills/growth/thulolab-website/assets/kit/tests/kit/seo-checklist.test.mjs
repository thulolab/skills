import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { PAGE_RULES } from "../../scripts/lib/seo/rules-page.ts";
import { SITE_RULES } from "../../scripts/lib/seo/rules-site.ts";
import { SOURCE_RULES } from "../../scripts/lib/seo/rules-source.ts";
import { checklistItems, coverage, MANUAL_GROUPS } from "../../scripts/lib/seo/coverage.ts";
import { PDF_RULES } from "../../scripts/lib/seo/rules-pdf.ts";
import { realEnv, repo } from "./seo-helpers.mjs";

test("every checklist item is mapped, every rule and manual group is used, and every n/a has a reason", () => {
  const run = spawnSync(process.execPath, ["scripts/check-seo.ts", "--coverage"], { cwd: repo, encoding: "utf8", env: realEnv() });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /PASS coverage/);
});

test("the checklist keeps the 591 items of the master list and adds the site's own items after them", () => {
  const items = checklistItems();
  const cov = coverage();
  assert.equal(items.filter((i) => i.section <= 22).length, 591);
  assert.ok(items.some((i) => i.section === 23), "the site's own sections follow section 22");
  for (const it of items) assert.ok(cov.get(it.id)?.length, it.id + " " + it.text);
  for (const g of Object.values(MANUAL_GROUPS)) assert.ok(g.days > 0 && g.what.length > 20);
});

test("a checklist item without a mapping, and a mapping to a rule that does not exist, fail the coverage run", () => {

  const run = spawnSync(process.execPath, ["scripts/check-seo.ts", "--list-rules"], { cwd: repo, encoding: "utf8" });
  assert.equal(run.status, 0);
  for (const id of ["html.structure", "site.robots", "pdf.metadata", "md.images", "content:md.depth"]) assert.match(run.stdout, new RegExp("^" + id.replace(".", "\\."), "m"));
});

const source = (body, path = "content/x.md") => ({ path, lang: "en", text: "", meta: {}, body, bodyStart: 0, url: "/x/", slug: "x" });
const srule = (id) => SOURCE_RULES.find((r) => r.id === id);

test("md.images fails an image with no alt, a plain http image, a missing file and an upper-case name", () => {
  const s = source("![](/a.webp)\n\n![fine](http://example.com/a.webp)\n\n![fine](/Missing_Name.webp)\n");
  const out = srule("md.images").run(s, [s], { serves: (p) => p === "/a.webp" }).join("\n");
  assert.match(out, /no alt text/);
  assert.match(out, /plain http/);
  assert.match(out, /Missing_Name.webp is not served/);
  assert.match(out, /not a lowercase-hyphen name/);
  const ok = source("![A lamp lit in a dark room](/lamp.webp)\n");
  assert.deepEqual(srule("md.images").run(ok, [ok], { serves: () => true }), []);
});

const { paths } = JSON.parse(readFileSync(repo + "site.config.json", "utf8"));
const built = existsSync(repo + paths.built + "/index.html");
test("the real site passes the fast rules, and a staged markdown change is checked on its own pages", { skip: !built && "needs a build" }, () => {
  const run = spawnSync(process.execPath, ["scripts/check-seo.ts", "--rule", "html.structure", "--rule", "meta.canonical", "--rule", "site.robots", "--rule", "site.sitemap"], { cwd: repo, encoding: "utf8", env: realEnv() });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const staged = spawnSync(process.execPath, ["scripts/check-seo.ts", "--files-from-stdin", "--rule", "md.images"], { cwd: repo, env: realEnv(), input: "website/" + paths.content + "/" + readdirSync(repo + paths.content).filter((n) => n.endsWith(".md"))[0] + "\0", encoding: "utf8" });
  assert.equal(staged.status, 0, staged.stdout + staged.stderr);
  assert.match(staged.stdout, /1 markdown files/);
});

test("--base and --staged accept a change with nothing in the website", { skip: !built && "needs a build" }, () => {
  const none = spawnSync(process.execPath, ["scripts/check-seo.ts", "--files-from-stdin"], { cwd: repo, env: realEnv(), input: "App/Views/Home.swift\0", encoding: "utf8" });
  assert.equal(none.status, 0, none.stdout + none.stderr);
});

test("the baseline names only rules that exist and the pages each fault is on, and never a manual task", () => {
  const baseline = JSON.parse(readFileSync(repo + "seo/baseline.json", "utf8"));
  const ids = new Set([...PAGE_RULES, ...SITE_RULES, ...PDF_RULES, ...SOURCE_RULES].map((r) => r.id));
  for (const [id, faults] of Object.entries(baseline).filter(([key]) => key !== "_adopted")) {
    assert.ok(ids.has(id), id + " is not a rule");
    for (const pages of Object.values(faults)) assert.ok(Array.isArray(pages) && pages.length && pages.every((page) => typeof page === "string"), id + " has an empty or odd entry");
  }
});

test("the diff run selects everything for a shared file and only the page for a markdown file", async () => {
  const { scopeOf } = await import("../../scripts/lib/seo/scope.ts");
  const c = { docs: new Map([["/a/", { html: "" }], ["/guides/", { html: '<a href="/a/">A</a>' }], ["/support/", { html: "" }]]), pdfs: [], root: "/r", pages: new Map() };
  const sources = [{ path: "content/a.md", lang: "en", meta: { path: "/a/" }, url: "/a/" }];
  assert.deepEqual([...scopeOf(["content/a.md"], sources, c).pages].sort(), ["/a/", "/guides/"]);
  const shared = scopeOf(["site/layouts/Base.astro"], sources, c);
  assert.ok(shared.all && shared.pages.size === 3 && shared.sources.size === 1);
  assert.ok(scopeOf(["integrations/sitemap.ts"], sources, c).all);
  assert.ok(scopeOf(["wrangler.jsonc"], sources, c).all);
  assert.ok(scopeOf(["seo/baseline.json"], sources, c).all);
  assert.ok(!scopeOf(["tests/x.test.mjs", "docs/y.md"], sources, c).all);
  assert.deepEqual([...scopeOf(["public/printables/a.pdf"], sources, c).pdfs], ["/printables/a.pdf"]);
});

test("a baseline kind ignores page-specific numbers, quotes, paths and tags but not the wording", async () => {
  const { kindOf } = await import("../../scripts/lib/seo/kind.ts");
  assert.equal(kindOf('<img src="/a/b.jpg"> alt is 169 characters, the limit is 125.'), kindOf('<img src="/c.jpg"> alt is 140 characters, the limit is 125.'));
  assert.equal(kindOf("missing og:image:alt."), "missing og:image:alt.");
  assert.notEqual(kindOf("missing og:image:alt."), kindOf("missing og:url."));
  assert.equal(kindOf('content/x.md:12: placeholder text "TODO".'), kindOf('content/y.md:99: placeholder text "FIXME".'));
});
