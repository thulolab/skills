import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { makeSite, page, put, urlFile } from "../../skills/growth/thulolab-website/tests/gate-fixture.mjs";

const run = (site, ...args) => {
  const env = { ...process.env, SITE_CACHE: join(site, "..", "cache") };
  delete env.SITE_CONFIG_FILE;
  const out = spawnSync(process.execPath, args, { cwd: site, encoding: "utf8", env });
  return { status: out.status, text: out.stdout + out.stderr };
};
const groups = (site, ...args) => run(site, "scripts/page-groups.ts", ...args);
const write = (site) => run(site, "scripts/check-seo.ts", "--write-urls");
const rule = (site) => run(site, "scripts/check-seo.ts", "--rule", "site.page-groups", "--skip-manual");
const urls = (folder, from, to) => Array.from({ length: to - from }, (_, i) => folder + "p" + (from + i) + "/");
const add = (site, list, head = () => "") => { for (const url of list) put(site, urlFile(url), page({ url }).replace("</head>", head(url) + "</head>")); };
const drop = (site, folder) => rmSync(join(site, "dist" + folder), { recursive: true });
const read = (site, file) => readFileSync(join(site, file), "utf8");
const ok = (out, pattern = /./) => { assert.equal(out.status, 0, out.text); assert.match(out.text, pattern); };
const refused = (out, pattern) => { assert.equal(out.status, 1, out.text); assert.match(out.text, pattern); };
const commit = (site) => { execFileSync("git", ["add", "-A"], { cwd: join(site, "..") }); execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "core.hooksPath=/dev/null", "commit", "-qm", "x"], { cwd: join(site, "..") }); };

const LANGUAGES = { en: "en", es: "es" };
function site({ published = "", live = [] } = {}) {
  const made = makeSite([{ url: "/" }]).site;
  put(made, "site.config.json", JSON.stringify({ ...JSON.parse(read(made, "site.config.json")), languages: LANGUAGES }));
  if (published) put(made, "seo/published-urls.txt", published);
  add(made, live);
  return made;
}
function started(folder = "/guides/") {
  const made = site({ published: "/\n", live: urls(folder, 0, 1) });
  ok(groups(made, "migrate"), /wrote seo\/page-groups\.json/);
  return made;
}
function full(folder = "/guides/") {
  const made = started(folder);
  add(made, urls(folder, 0, 10));
  ok(write(made), /wrote seo\/published-urls\.txt/);
  return made;
}
const everywhere = (made, pattern) => {
  refused(groups(made, "check"), pattern);
  refused(rule(made), pattern);
  const before = [read(made, "seo/published-urls.txt"), read(made, "seo/released-pages.txt")];
  refused(write(made), pattern);
  assert.deepEqual([read(made, "seo/published-urls.txt"), read(made, "seo/released-pages.txt")], before);
};
const approval = (size, more = {}) => ["approve", ...Object.entries({ group: "guides", size, by: "the owner", indexed: 8, "with-impressions": 6, from: "2026-11-01", to: "2026-11-28", source: "seo/evidence/guides.csv", ...more }).flatMap(([name, value]) => ["--" + name, String(value)])];

test("ten pages and then ten more: the second batch is refused at every door", () => {
  const made = full();
  ok(groups(made, "check"), /page groups ok: 11 pages/);
  ok(rule(made), /PASS {2}site\.page-groups/);
  add(made, urls("/guides/", 10, 20));
  everywhere(made, /guides: would have 20 pages ever released, translations included, and may have 10 \(10 recorded\)/);
});

test("a write that stopped halfway is finished by running it again", () => {
  const made = full();
  const whole = read(made, "seo/published-urls.txt");
  put(made, "seo/published-urls.txt", "/\n");
  ok(write(made));
  assert.equal(read(made, "seo/published-urls.txt"), whole);
});

test("a new site with no list of addresses still stops at ten", () => {
  const made = site();
  add(made, urls("/guides/", 0, 11));
  refused(groups(made, "migrate"), /would have 11 pages[\s\S]*nothing was written/);
  assert.ok(!existsSync(join(made, "seo/released-pages.txt")));
  drop(made, "/guides/p10");
  ok(groups(made, "migrate"));
  ok(write(made));
  add(made, urls("/guides/", 10, 11));
  everywhere(made, /would have 11 pages/);
});

test("eight English and three translated pages are eleven", () => {
  const made = started();
  add(made, urls("/guides/", 0, 8));
  ok(write(made));
  add(made, urls("/es/guides/", 0, 3));
  everywhere(made, /\/es\/guides\/: 3 pages belong to no group\. Add this folder to the scope of guides/);
  const file = JSON.parse(read(made, "seo/page-groups.json"));
  put(made, "seo/page-groups.json", JSON.stringify({ ...file, groups: { ...file.groups, guias: { scope: ["/es/guides/"], frozen: 0 } } }));
  everywhere(made, /has a folder that another group already has, perhaps in another language/);
  file.groups.guides.scope.push("/es/guides/");
  put(made, "seo/page-groups.json", JSON.stringify(file));
  everywhere(made, /would have 11 pages/);
  drop(made, "/es/guides/p2");
  ok(write(made));
});

test("a translation under another folder name belongs to the group of the page it translates", () => {
  const made = started();
  const file = JSON.parse(read(made, "seo/page-groups.json"));
  file.groups.guias = { scope: ["/es/guias/"], frozen: 0 };
  put(made, "seo/page-groups.json", JSON.stringify(file));
  add(made, ["/es/guias/p0/"], () => '<link rel="alternate" hreflang="en" href="https://example.test/guides/p0/"><link rel="alternate" hreflang="x-default" href="https://example.test/">');
  everywhere(made, /\/guides\/p0\/: is a translation of \/es\/guias\/p0\/ and sits in another group/);
});

test("a folder rename carries the count with it", () => {
  const made = full();
  drop(made, "/guides");
  add(made, urls("/tips/", 0, 10));
  put(made, "seo/retired-urls.json", JSON.stringify(Object.fromEntries(urls("/guides/", 0, 10).map((u) => [u, u.replace("guides", "tips")]))));
  everywhere(made, /\/tips\/: 10 pages belong to no group/);
  const file = JSON.parse(read(made, "seo/page-groups.json"));
  file.groups.guides.scope.push("/tips/");
  put(made, "seo/page-groups.json", JSON.stringify(file));
  refused(groups(made, "check"), /does not have \/tips\/p0\/.*--write-urls/);
  ok(write(made));
  ok(groups(made, "check"));
  add(made, urls("/tips/", 10, 11));
  everywhere(made, /would have 11 pages/);
});

test("deleting pages and making others frees no room, and bringing one back costs none", () => {
  const made = full();
  drop(made, "/guides");
  add(made, urls("/guides/", 10, 11));
  everywhere(made, /would have 11 pages/);
  drop(made, "/guides");
  add(made, urls("/guides/", 3, 5));
  ok(groups(made, "check"));
});

test("an approval holds its size, its evidence and its group", () => {
  const made = full();
  refused(groups(made, ...approval(25)), /names no evidence file/);
  put(made, "seo/evidence/guides.csv", "Top pages,Impressions\n");
  refused(groups(made, ...approval(25, { "with-impressions": 0 })), /people have to see the earlier pages first/);
  refused(groups(made, ...approval(10)), /does not raise the size/);
  refused(groups(made, ...approval(25, { from: "2027-02-30" })), /names a day that does not exist/);
  ok(groups(made, ...approval(25), "--dry-run"), /nothing was written/);
  ok(groups(made, ...approval(25)), /guides: 10 pages released, allowed 10, now 25/);
  refused(groups(made, ...approval(50)), /repeats evidence from before the last approval/);
  add(made, urls("/guides/", 10, 25));
  ok(write(made));
  add(made, urls("/guides/", 25, 5010));
  refused(groups(made, "check"), /would have 5010 pages ever released, translations included, and may have 25/);
  refused(write(made), /may have 25/);
  rmSync(join(made, "seo/evidence/guides.csv"));
  refused(groups(made, "check"), /approval 1 for guides names no evidence file/);
});

test("the older list of reasons allows nothing and is kept by the migration", () => {
  const made = site({ published: "/\n" + urls("/verses/", 0, 622).join("\n") + "\n", live: urls("/verses/", 0, 3) });
  put(made, "seo/page-groups.json", JSON.stringify({ "/verses/": "the owner said yes" }));
  everywhereOld(made);
  ok(groups(made, "migrate", "--dry-run"), /verses: 622 pages released, may have 622[\s\S]*nothing was written/);
  assert.ok(!existsSync(join(made, "seo/released-pages.txt")));
  ok(groups(made, "migrate"));
  const file = JSON.parse(read(made, "seo/page-groups.json"));
  assert.deepEqual(file.started.earlier, { "/verses/": "the owner said yes" });
  assert.deepEqual(file.approvals, []);
  ok(write(made));
  ok(groups(made, "check"));
  const before = read(made, "seo/page-groups.json");
  ok(groups(made, "migrate"), /already in use/);
  assert.equal(read(made, "seo/page-groups.json"), before);
  add(made, ["/verses/new/"]);
  everywhere(made, /would have 623 pages ever released, translations included, and may have 622/);
});
const everywhereOld = (made) => { for (const out of [groups(made, "check"), rule(made), write(made)]) refused(out, /holds the older list of folders and reasons, which no longer allows anything/); };

test("an established site that never kept a list starts from its live sitemap", () => {
  const made = site({ live: urls("/guides/", 0, 30) });
  const sitemap = join(made, "live.xml");
  put(made, "live.xml", "<urlset>" + ["/", ...urls("/guides/", 0, 30)].map((u) => "<url><loc>https://example.test" + u + "</loc></url>").join("") + "</urlset>");
  refused(groups(made, "migrate"), /save the live sitemap and add --live/);
  ok(groups(made, "migrate", "--live", sitemap), /guides: 30 pages released, may have 30/);
  ok(write(made));
  add(made, urls("/guides/", 30, 31));
  everywhere(made, /would have 31 pages/);
  put(made, "other.txt", "https://elsewhere.test/a/\n");
  assert.equal(groups(site(), "migrate", "--live", join(made, "other.txt")).status, 1);
});

test("a lost, broken or shortened record refuses, and starting again is refused too", () => {
  const made = full();
  commit(made);
  ok(run(made, "scripts/check-seo.ts", "--baseline-vs", "HEAD"));
  const ledger = read(made, "seo/released-pages.txt"), file = read(made, "seo/page-groups.json");
  put(made, "seo/released-pages.txt", ledger.replace("guides\t/guides/p4/\n", ""));
  for (const out of [groups(made, "check"), rule(made), write(made)]) refused(out, /has no line for \/guides\/p4\//);
  put(made, "seo/published-urls.txt", read(made, "seo/published-urls.txt").replace("/guides/p4/\n", ""));
  refused(run(made, "scripts/check-seo.ts", "--baseline-vs", "HEAD"), /seo\/released-pages\.txt lost guides \/guides\/p4\//);
  put(made, "seo/released-pages.txt", "nonsense\n");
  for (const out of [groups(made, "check"), rule(made), write(made), groups(made, "migrate")]) refused(out, /is not a group and an address/);
  put(made, "seo/released-pages.txt", ledger);
  put(made, "seo/page-groups.json", "{");
  refused(groups(made, "check"), /Restore both .* from git/);
  put(made, "seo/page-groups.json", file.replace('"frozen": 0', '"frozen": 500'));
  refused(groups(made, "check"), /has a frozen size above the pages ever released/);
  rmSync(join(made, "seo/page-groups.json"));
  refused(groups(made, "check"), /page-groups\.json is missing/);
  rmSync(join(made, "seo/released-pages.txt"));
  refused(groups(made, "check"), /is missing, so nothing says how many pages/);
  refused(groups(made, "migrate"), /existed at commit/);
  refused(run(made, "scripts/check-seo.ts", "--baseline-vs", "HEAD"), /is gone/);
});

test("a recorded approval that was changed by hand is refused, and a new one is not", () => {
  const made = full();
  put(made, "seo/evidence/guides.csv", "Top pages,Impressions\n");
  ok(groups(made, ...approval(25)));
  ok(groups(made, "check"));
  commit(made);
  ok(groups(made, "check"), /page groups ok/);
  const file = JSON.parse(read(made, "seo/page-groups.json")), change = (edit) => { const next = structuredClone(file); edit(next); put(made, "seo/page-groups.json", JSON.stringify(next)); };
  change((next) => { next.approvals[0].approvedSize = 5000; });
  refused(groups(made, "check"), /changed or dropped approval 1[\s\S]*last commit/);
  change((next) => { next.approvals = []; });
  refused(groups(made, "check"), /changed or dropped approval 1/);
  change((next) => { next.groups.guides.frozen = 5; });
  refused(groups(made, "check"), /changed the frozen size of guides/);
  change((next) => { next.groups.guides.scope.push("/tips/"); });
  ok(groups(made, "check"));
  rmSync(join(made, "..", ".git"), { recursive: true });
  ok(groups(made, "check"), /NOT CHECKED: whether a recorded approval was changed/);
});

test("a baseline cannot excuse a group that is too large", () => {
  const made = full();
  add(made, urls("/guides/", 10, 20));
  ok(run(made, "scripts/check-seo.ts", "--write-baseline", "--by", "the owner"));
  assert.doesNotMatch(read(made, "seo/baseline.json"), /page-groups/);
  put(made, "seo/baseline.json", JSON.stringify({ "site.page-groups": { "": "*", "guides": "*" } }));
  refused(rule(made), /would have 20 pages/);
  refused(run(made, "scripts/check-seo.ts", "--skip-manual"), /FAIL {2}site\.page-groups/);
});

test("articles keep their own weekly limit and do not use up a group", () => {
  const made = started("/blog/");
  for (const url of urls("/blog/", 20, 50)) { const slug = url.split("/")[2]; put(made, "content/" + slug + ".md", "---\npath: " + url + "\npublished: 2026-01-01\n---\nText.\n"); }
  add(made, urls("/blog/", 20, 50));
  ok(write(made));
  ok(groups(made, "check"), /page groups ok: 2 pages/);
  assert.match(read(made, "seo/released-pages.txt"), /^articles\t\/blog\/p20\/$/m);
  rmSync(join(made, "content"), { recursive: true });
  put(made, "content/.keep", "");
  everywhere(made, /blog: would have 31 pages/);
});

test("the release-day check runs the same rule", () => {
  const made = full();
  add(made, urls("/guides/", 10, 20));
  put(made, "content/later.md", "---\npath: /later/\npublished: 2099-01-01\n---\nText.\n");
  put(made, "scripts/build.mjs", "");
  refused(run(made, "scripts/verify-release.mjs"), /2099-01-01, when every scheduled article is out[\s\S]*would have 20 pages ever released/);
});

test("the addresses of a scheduled article are recorded ahead with --record", () => {
  const made = full(), later = page({ url: "/later/" });
  put(made, "content/later.md", "---\npath: /later/\npublished: 2099-01-01\n---\nText.\n");
  put(made, "scripts/build.mjs", `import { mkdirSync, rmSync, writeFileSync } from "node:fs"; rmSync("dist/later", { recursive: true, force: true }); if (process.env.SITE_TODAY) { mkdirSync("dist/later"); writeFileSync("dist/later/index.html", ${JSON.stringify(later)}); }`);
  const unrecorded = /\/later\/: is a new URL not yet recorded/, before = run(made, "scripts/verify-release.mjs");
  refused(before, unrecorded);
  assert.match(before.text, /verify-release\.mjs --record/);
  assert.doesNotMatch(run(made, "scripts/verify-release.mjs", "--record").text, unrecorded);
  assert.match(read(made, "seo/published-urls.txt"), /^\/later\/$/m);
  assert.match(read(made, "seo/released-pages.txt"), /^articles\t\/later\/$/m);
  assert.doesNotMatch(run(made, "scripts/verify-release.mjs").text, unrecorded);
  ok(run(made, "scripts/check-seo.ts", "--rule", "site.urls-stable", "--skip-manual"));
});

test("the site build ends with the same check", async () => {
  const { SCRIPTS } = await import("../../skills/growth/thulolab-website/scripts/install.mjs");
  assert.match(SCRIPTS.build, / && node scripts\/page-groups\.ts check && node scripts\/public-pages\.ts$/);
  assert.match(SCRIPTS.verify, /bun run build && .*bun run check:seo .*bun run verify:release/);
});
