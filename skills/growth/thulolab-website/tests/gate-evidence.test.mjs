import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gate, inside, makeSite, page, put, routesOf, unit, urlFile } from "./gate-fixture.mjs";

const HOME = { url: "/", body: '<a href="/a/">First example</a> <a href="/b/">Second example</a>' };
const A = { url: "/a/", title: "First example page to read" };
const B = { url: "/b/", title: "Second example page to read" };
const contained = (json) => {
  for (const u of json.evidence.units) {
    const eligible = new Set(u.eligible);
    for (const i of u.evaluated) assert.ok(eligible.has(i), u.id + " evaluated a page that is not eligible");
    for (const list of Object.values(u.skipped)) for (const i of list) assert.ok(!eligible.has(i), u.id + " skipped an eligible page");
    if (u.category && !u.crashes.length) assert.equal(u.eligible.length + Object.values(u.skipped).flat().length, json.evidence.routes.length, u.id);
  }
  const ids = json.evidence.findings.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
};

test("pages are counted with the predicate the rule runs on, and split rules count apart", () => {
  const { site } = makeSite([HOME, { ...A, description: "short", body: '<img src="/x.png" width="9" height="9"><img src="/y.png" alt="Y">' }, B]);
  const { json, status } = gate(site);
  assert.equal(status, 1);
  contained(json);
  assert.deepEqual(json.evidence.registry.problems, []);
  assert.equal(json.evidence.schema, 1);
  assert.equal(json.evidence.run, "r1");
  assert.deepEqual(routesOf(json, unit(json, "a11y.images.alt").eligible), ["/a/"]);
  assert.deepEqual(routesOf(json, unit(json, "a11y.images.size").eligible), ["/a/"]);
  assert.deepEqual(unit(json, "media.video").eligible, []);
  assert.deepEqual(unit(json, "jsonld.article").eligible, []);
  const kinds = json.evidence.findings.filter((f) => f.rule === "a11y.images").map((f) => f.unit).sort();
  assert.deepEqual(kinds, ["a11y.images.alt", "a11y.images.size"]);
  const short = json.evidence.findings.find((f) => f.unit === "meta.description");
  assert.equal(short.route, "/a/");
  assert.equal(short.tolerated, false);
});

test("two identical faults on one page keep two ids and one failed page", () => {
  const { site } = makeSite([{ ...HOME, body: HOME.body + '<a href="/gone/">Old guide</a><a href="/gone/">Old guide</a><a rel="nofollow" href="/b/">Next guide</a><a rel="nofollow" href="/b/">Next guide</a>' }, A, B]);
  const { json } = gate(site);
  contained(json);
  const hits = json.evidence.findings.filter((f) => f.unit === "links.internal");
  assert.equal(hits.length, 2);
  assert.equal(new Set(hits.map((f) => f.route)).size, 1);
  assert.equal(json.evidence.graph.broken.filter((e) => e.target === "/gone/").length, 2);
});

test("baseline debt is still a failure in the evidence, marked tolerated", () => {
  const pages = [HOME, { ...A, description: "short" }, B];
  const { site } = makeSite(pages), rule = "meta.description";
  assert.equal(gate(site, "--write-baseline", "--by", "the owner").status, 0);
  const before = readFileSync(join(site, "seo/baseline.json"), "utf8");
  const { json } = gate(site);
  assert.ok(!json.failing.some((f) => f.rule === rule));
  assert.ok(json.debt.some((f) => f.rule === rule));
  assert.equal(json.evidence.findings.find((f) => f.unit === "meta.description").tolerated, true);
  assert.equal(readFileSync(join(site, "seo/baseline.json"), "utf8"), before);
});

test("an unexpected noindex keeps its page, blocks, and is named in the skipped reason", () => {
  const { site } = makeSite([HOME, { ...A, robots: "noindex, follow" }, B]);
  const { json } = gate(site);
  contained(json);
  assert.ok(json.evidence.routes.some((r) => r.route === "/a/" && r.noindex));
  assert.ok(json.evidence.findings.some((f) => f.unit === "site.noindex" && f.blocker));
  const reasons = Object.keys(unit(json, "meta.robots-limits").skipped).join("\n");
  assert.match(reasons, /noindex and not on the allow-list/);
});

test("a broken canonical does not merge two pages", () => {
  const { site } = makeSite([HOME, { ...A, canonical: "https://example.test/b/" }, B]);
  const { json } = gate(site);
  assert.deepEqual(json.evidence.routes.map((r) => r.route), ["/", "/a/", "/b/"]);
  assert.equal(json.evidence.routes[1].canonical, "https://example.test/b/");
  assert.ok(json.evidence.findings.some((f) => f.unit === "meta.canonical" && f.route === "/a/"));
});

test("a page rule that crashes marks its units incomplete and still fails the release", () => {
  const { site } = makeSite([HOME, A, B]);
  const path = join(site, "scripts/lib/seo/rules-page-head.ts");
  const source = readFileSync(path, "utf8");
  const planted = source.replace(/(id: "meta\.description"[\s\S]*?run[^{]*\{)/, '$1 if (d.url === "/a/") throw new Error("planted"); ');
  assert.notEqual(planted, source);
  put(site, "scripts/lib/seo/rules-page-head.ts", planted);
  const { json, status } = gate(site);
  assert.equal(status, 1);
  const u = unit(json, "meta.description");
  assert.equal(u.crashes.length, 1);
  assert.match(u.crashes[0].error, /planted/);
  assert.equal(u.eligible.length - u.evaluated.length, 1);
  assert.ok(json.failing.some((f) => /rule crashed: planted/.test(f.message)));
});

test("the run says when it was filtered, unbaselined or skipped the manual groups", () => {
  const { site, repo } = makeSite([HOME, A, B]);
  const full = gate(site).json.evidence.mode;
  assert.deepEqual(full, { scoped: false, rules: [], skipManual: false, noBaseline: false, withExt: false });
  assert.deepEqual(gate(site, "--rule", "meta.title").json.evidence.mode.rules, ["meta.title"]);
  assert.equal(gate(site, "--skip-manual").json.evidence.mode.skipManual, true);
  assert.equal(gate(site, "--no-baseline").json.evidence.mode.noBaseline, true);
  put(site, "site.config.json", readFileSync(join(site, "site.config.json"), "utf8") + "\n");
  assert.equal(gate(site, "--base", "HEAD").json, null);
  execFileSync("git", ["add", "website/site.config.json"], { cwd: repo });
  const staged = gate(site, "--staged").json;
  assert.equal(staged.evidence.mode.scoped, true);
});

test("the graph separates self links, cycles, redirects and fragments", () => {
  const { site } = makeSite([
    { ...HOME, body: '<a href="/">Start here</a><a href="/a/#none">Missing part</a><a href="/old/">Old address</a><a href="/loop/">Looping address</a><a href="/a">No slash</a>' }, A,
    { ...B, body: '<a href="/c/">Third example</a>' }, { url: "/c/", title: "Third example page to read", body: '<a href="/b/">Second example</a>' },
  ]);
  put(site, "seo/retired-urls.json", JSON.stringify({ "/old/": "/older/", "/older/": "/a/", "/loop/": "/loop2/", "/loop2/": "/loop/" }));
  const { graph } = gate(site).json.evidence;
  assert.ok(graph.selfLinks >= 1);
  assert.deepEqual(graph.fragments.map((f) => [f.source, f.target, f.fragment]), [["/", "/a/", "none"]]);
  const by = Object.fromEntries(graph.redirects.map((r) => [r.target, r]));
  assert.deepEqual([by["/old/"].to, by["/old/"].hops, by["/old/"].loop], ["/a/", 2, false]);
  assert.equal(by["/loop/"].loop, true);
  assert.equal(by["/a"].countedBy, "links.internal");
  assert.ok(graph.edges.some(([s, t]) => s === "/b/" && t === "/c/"));
  assert.ok(!graph.edges.some(([s, t]) => s === "/" && t === "/b/"));
});

test("the registry refuses an unmapped rule, a double unit and two units without message rules", () => {
  const { site } = makeSite([HOME]);
  const out = inside(site, `const { registry, registryProblems, pageUnits, registryDigest } = await import("./scripts/lib/seo/units.ts");
    const { PAGE_RULES } = await import("./scripts/lib/seo/rules-page.ts");
    const units = registry();
    const extra = [...PAGE_RULES, { id: "meta.new", severity: "error", summary: "x" }];
    const unclaimed = units.map((u) => u.rule === "a11y.images" ? { ...u, claims: null } : u);
    const both = units.map((u) => u.id === "meta.title" ? { ...u, exclusion: "site" } : u);
    console.log(JSON.stringify({ clean: registryProblems(units), unmapped: registryProblems(units, extra), twice: registryProblems([...units, units[0]]), unclaimed: registryProblems(unclaimed), both: registryProblems(both), silent: registryProblems(pageUnits([...PAGE_RULES], {})), moved: registryDigest(units) !== registryDigest(both) }));`);
  assert.deepEqual(out.clean, []);
  assert.match(out.unmapped.join(), /meta\.new has no unit/);
  assert.match(out.twice.join(), /registered twice/);
  assert.match(out.unclaimed.join(), /shares its rule and claims no messages/);
  assert.match(out.both.join(), /needs a category or an exclusion, and only one/);
  assert.ok(out.silent.length > 10);
  assert.equal(out.moved, true);
});

const rows = (stdout) => Object.fromEntries([...stdout.matchAll(/^ {2}([A-Z]{4}) {2}(\S+)(.*)$/gm)].map(([, word, id, rest]) => [id, { word, rest: rest.trim() }]));

test("a rule that looked at nothing is idle with its reason, in the run and in its evidence", () => {
  const { site } = makeSite([HOME, A, B]);
  const { json, stdout } = gate(site), row = rows(stdout);
  assert.deepEqual(row["pdf.files"], { word: "IDLE", rest: "0 checked  the build has no PDF" });
  assert.match(row["media.video"].rest, /^0 checked {2}no page is one of: /);
  const rules = new Map();
  for (const u of json.evidence.units) rules.set(u.rule, [...(rules.get(u.rule) ?? []), u]);
  for (const [id, { word, rest }] of Object.entries(row)) {
    if (word === "PASS") assert.ok(!rest.startsWith("0 checked"), id + " passed without a check");
    assert.equal(word === "IDLE", rules.get(id).every((u) => u.idle), id);
    for (const u of rules.get(id)) {
      assert.equal(!!u.idle, !u.checked && !u.crashes.length, u.id);
      if (word === "IDLE") assert.ok(rest.includes(u.idle), u.id);
    }
  }
  const idle = Object.values(row).filter((r) => r.word === "IDLE").length;
  assert.match(stdout, new RegExp(", " + idle + " rules idle\\."));
});

test("a manual task that was read counts as checked, and one that was skipped does not", () => {
  const { site } = makeSite([HOME, A, B]);
  assert.equal(unit(gate(site).json, "manual.backlinks").checked, 1);
  assert.deepEqual([unit(gate(site, "--skip-manual").json, "manual.backlinks")].map((u) => [u.checked, u.idle]), [[0, null]]);
});

test("the plain gate result keeps its shape and its exit code", () => {
  const { site } = makeSite([HOME, A, B]);
  const { json } = gate(site);
  assert.deepEqual(Object.keys(json).slice(0, 3), ["failing", "debt", "warns"]);
  for (const f of [...json.failing, ...json.debt, ...json.warns]) assert.deepEqual(Object.keys(f).sort(), ["message", "rule", "severity", "where"]);
  assert.ok(page({ url: "/" }).includes("<main"));
  assert.equal(urlFile("/a/"), "dist/a/index.html");
});

test("a rule that crashes on a page its predicate leaves out is still a crash", () => {
  const { site } = makeSite([HOME, A, B]);
  const file = join(site, "scripts/lib/seo/rules-page-accessibility.ts"), source = readFileSync(file, "utf8");
  const planted = source.replace(/(id: "a11y\.images"[\s\S]*?run[^{]*\{)/, '$1 throw new Error("planted"); ');
  assert.notEqual(planted, source);
  put(site, "scripts/lib/seo/rules-page-accessibility.ts", planted);
  const { json } = gate(site);
  assert.ok(unit(json, "a11y.images.alt").crashes.length > 0);
});

test("an encoded link to a page the site has is not broken", () => {
  const { site } = makeSite([{ ...HOME, body: HOME.body + '<a href="/caf%C3%A9/">Coffee guide</a>' }, A, B, { url: "/caf\u00e9/", title: "Coffee example page to read" }]);
  const { graph } = gate(site).json.evidence;
  assert.deepEqual(graph.broken, []);
  assert.ok(graph.edges.some(([from, to]) => from === "/" && to === "/caf\u00e9/"));
});

test("a sign inside an attribute does not end the element", () => {
  const { site } = makeSite([HOME]);
  const out = inside(site, 'const { LEADING_TAG } = await import("./scripts/lib/seo/units.ts"); console.log(JSON.stringify(LEADING_TAG.exec(\'<img alt="a > b" src="/x.png"> has no size\')[0].trim()));');
  assert.equal(out, '<img alt="a > b" src="/x.png">');
});
