import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeSite, page, put, urlFile } from "../../skills/growth/thulolab-website/tests/gate-fixture.mjs";

const BY = ["--by", "the owner"];
const run = (site, ...args) => {
  const env = { ...process.env, SITE_CACHE: join(site, "..", "cache"), THULOLAB_SEO_DIR: join(import.meta.dirname, "../../skills/growth/thulolab-seo") };
  delete env.SITE_CONFIG_FILE;
  const out = spawnSync(process.execPath, args, { cwd: site, encoding: "utf8", env });
  return { status: out.status, text: out.stdout + out.stderr };
};
const seo = (site, ...args) => run(site, "scripts/check-seo.ts", ...args);
const content = (site, ...args) => run(site, "scripts/check-content.ts", ...args);
const adopt = (site) => ok(seo(site, "--write-baseline", ...BY));
const read = (site, file = "seo/baseline.json") => readFileSync(join(site, file), "utf8");
const record = (site, file) => JSON.parse(read(site, file));
const save = (site, value, file = "seo/baseline.json") => put(site, file, JSON.stringify(value));
const ok = (out, pattern = /./) => { assert.equal(out.status, 0, out.text); assert.match(out.text, pattern); };
const refused = (out, pattern) => { assert.equal(out.status, 1, out.text); assert.match(out.text, pattern); };
const git = (site, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "core.hooksPath=/dev/null", ...args], { cwd: join(site, "..") });
const commit = (site) => { git(site, "add", "-A"); git(site, "commit", "-qm", "x"); };
const body = "<p>" + "plain words here ".repeat(60) + "</p>";
const short = (n, more = {}) => ({ url: "/p" + n + "/", title: "Page number " + n, description: "short", body, ...more });
const picture = (name) => '<img src="/' + name + '.png" width="9" height="9">';
const change = (site, p) => put(site, urlFile(p.url), page(p));
const plant = (site, rule, code) => put(site, "scripts/lib/seo/rules-page.ts", read(site, "scripts/lib/seo/rules-page.ts") + "\nPAGE_RULES.find((r) => r.id === " + JSON.stringify(rule) + ")!.run = () => { " + code + " };\n");

function adopted(...pages) {
  const { site } = makeSite(pages);
  adopt(site);
  commit(site);
  return site;
}

test("F09: a new page does not inherit the known gaps of every other page", () => {
  const site = adopted(short(1), short(2), short(3));
  ok(seo(site, "--rule", "meta.description"), /DEBT {2}meta\.description.*3 known/);
  assert.doesNotMatch(read(site), /"\*"/);
  change(site, short(4));
  refused(seo(site, "--rule", "meta.description"), /error: \/p4\/: meta description is 5 characters/);
});

test("one fixed fault and one new fault on the same page do not cancel out", () => {
  const site = adopted(short(1, { body: picture("one") + picture("two") + body }));
  const rule = ["--rule", "a11y.images"];
  ok(seo(site, ...rule), /2 known/);
  change(site, short(1, { body: picture("two") + picture("three") + body }));
  refused(seo(site, ...rule), /three\.png[\s\S]*1 errors, 1 known/);
  const now = record(site), faults = now["a11y.images"];
  const [old] = Object.keys(faults).filter((fault) => fault.includes("one.png"));
  faults[old.replace("one.png", "three.png")] = faults[old];
  delete faults[old];
  save(site, now);
  refused(seo(site, "--baseline-vs", "HEAD"), /gained a11y\.images \/p1\/: .*three\.png/);
});

test("more of the same fault on a known page fails, and a changed number does not", () => {
  const site = adopted(short(1, { body: picture("one") + body }));
  change(site, short(1, { description: "shorter", body: picture("one") + picture("one") + body }));
  refused(seo(site, "--rule", "a11y.images"), /1 errors, 1 known/);
  ok(seo(site, "--rule", "meta.description"), /1 known/);
});

test("N3: a reference git does not have is refused, and so is an empty one", () => {
  const site = adopted(short(1));
  for (const check of [seo, content]) {
    refused(check(site, "--baseline-vs", "no-such-ref"), /FAIL: git has no commit "no-such-ref", so nothing was compared/);
    refused(check(site, "--baseline-vs", ""), /FAIL: git has no commit "", so nothing was compared/);
    ok(check(site, "--baseline-vs", "HEAD"), /gained nothing against HEAD/);
  }
});

test("N3: a site in a folder of another name is compared and its staged files are checked", () => {
  const { site, repo } = makeSite([short(1)]);
  const moved = join(repo, "web");
  renameSync(site, moved);
  commit(moved);
  save(moved, { "md.pace": { "content/a.md": 9 } }, "seo/content-baseline.json");
  refused(content(moved, "--baseline-vs", "HEAD"), /gained md\.pace content\/a\.md/);
  refused(seo(moved, "--baseline-vs", "HEAD"), /gained md\.pace content\/a\.md/);
  put(moved, "content/a.md", "---\ntitle: T\npath: /a/\n---\n\n![](/x.png)\n");
  git(moved, "add", "web/content/a.md");
  refused(content(moved, "--staged"), /content\/a\.md/);
  refused(seo(moved, "--staged", "--rule", "md.images"), /content\/a\.md/);
  git(moved, "commit", "-qm", "x");
  put(moved, "package.json", "{}");
  git(moved, "add", "web/package.json");
  refused(seo(moved, "--staged", "--rule", "md.images"), /content\/a\.md/);
});

test("a repository with no commit yet has nothing to compare with", () => {
  const { site, repo } = makeSite([short(1)]);
  rmSync(join(repo, ".git"), { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: repo });
  ok(seo(site, "--baseline-vs", "HEAD"), /gained nothing/);
  save(site, { "meta.title": { "gap": ["/p1/"] } });
  refused(seo(site, "--baseline-vs", "HEAD"), /gained meta\.title/);
});

test("N4: a site's own check that starts failing is not hidden by a saved pass", () => {
  const { site } = makeSite([short(1)], { external: [["outside", "console.log('ok');"]] });
  assert.match(seo(site, "--with-ext", "--skip-manual").text, /PASS {2}ext:outside/);
  put(site, "scripts/outside.mjs", "console.log('now failing'); process.exit(1);");
  assert.match(seo(site, "--with-ext", "--skip-manual").text, /FAIL {2}ext:outside/);
});

test("N4: a saved result is not used after the baseline changed", () => {
  const site = adopted(short(1, { canonical: "https://example.test/p1/?utm_source=a" }));
  ok(seo(site, "--rule", "meta.canonical"), /DEBT {2}meta\.canonical/);
  const now = record(site);
  delete now["meta.canonical"];
  save(site, now);
  refused(seo(site, "--rule", "meta.canonical"), /FAIL {2}meta\.canonical/);
});

test("N5: a rule that crashes never enters the baseline and is never excused by it", () => {
  const { site } = makeSite([short(1), short(2)]);
  plant(site, "meta.title", 'throw new Error("planted");');
  const before = read(site);
  refused(seo(site, "--write-baseline", ...BY), /a rule crashed/);
  assert.equal(read(site), before);
  save(site, { _adopted: [{ by: "the owner", on: "2026-12-01", rules: { "meta.title": 1 } }], "meta.title": { "rule crashed: planted": ["/p1/", "/p2/"] } });
  refused(seo(site, "--rule", "meta.title"), /rule crashed: planted[\s\S]*2 errors/);
  refused(seo(site, "--prune-baseline"), /a rule crashed/);
});

test("P01: a rule nobody has is refused, and a partial pass says it was partial", () => {
  const { site } = makeSite([short(1)]);
  refused(seo(site, "--rule", "nosuch.rule"), /FAIL: no rule is called nosuch\.rule/);
  refused(seo(site, "--rule", "md.pace"), /check-content\.ts --rule md\.pace/);
  refused(content(site, "--source-only", "--rule", "nosuch.rule"), /FAIL: no rule is called nosuch\.rule/);
  refused(content(site, "--source-onyl"), /FAIL: .*--source-onyl/);
  ok(seo(site, "--rule", "html.lang"), /PASS \(partial: 1 of \d+ rules, no manual tasks\)/);
  ok(seo(site, "--rule", "pdf.files"), /PASS \(partial: .*nothing to check for pdf\.files\)/);
});

test("a baseline takes new faults once, by name, and never again", () => {
  const { site } = makeSite([short(1)]);
  refused(seo(site, "--write-baseline"), /name who accepts/);
  adopt(site);
  commit(site);
  change(site, short(2));
  const before = read(site);
  refused(seo(site, "--write-baseline", ...BY), /already adopted/);
  assert.equal(read(site), before);
  for (const gone of [{}, { ...record(site), _adopted: undefined }]) {
    save(site, gone);
    refused(seo(site, "--baseline-vs", "HEAD"), /was adopted at version 1 and now says nothing|nobody adopted|gained/);
  }
  rmSync(join(site, "seo/baseline.json"));
  refused(seo(site, "--baseline-vs", "HEAD"), /was adopted at version 1 and now says nothing/);
});

test("a rule the kit changed has to be adopted again, and only that rule opens", () => {
  const site = adopted(short(1), short(2));
  const units = read(site, "scripts/lib/seo/units.ts");
  put(site, "scripts/lib/seo/units.ts", units.replace('"meta.description": content(A.canonical)', '"meta.description": content(A.canonical, { version: 2 })'));
  refused(seo(site, "--rule", "meta.description"), /recorded for version 1 of meta\.description and the kit has version 2/);
  change(site, short(1, { title: "x" }));
  const committed = read(site);
  put(site, "seo/baseline.json", committed + "\n");
  refused(seo(site, "--write-baseline", ...BY), /Commit it first/);
  put(site, "seo/baseline.json", committed);
  ok(seo(site, "--write-baseline", ...BY), /1 rules adopted/);
  ok(seo(site, "--rule", "meta.description"), /2 known/);
  refused(seo(site, "--rule", "meta.title"), /\/p1\//);
  ok(seo(site, "--baseline-vs", "HEAD"), /the owner adopted 1 rules/);
  const now = record(site);
  now._adopted.at(-1).rules["meta.title"] = 7;
  save(site, now);
  refused(seo(site, "--baseline-vs", "HEAD"), /meta\.title was adopted at version 1 and now says 7/);
});

test("the name and the day of an adoption stay as they were recorded", () => {
  const site = adopted(short(1));
  for (const change of [{ on: "2026-01-02" }, { by: "Somebody else" }]) {
    const now = record(site);
    Object.assign(now._adopted[0], change);
    save(site, now);
    refused(seo(site, "--baseline-vs", "HEAD"), /adoption 1, by the owner on \d{4}-\d{2}-\d{2}, is not as it was recorded/);
    git(site, "checkout", "--", "website/seo/baseline.json");
  }
});

test("the commit hook judges the staged baselines and not the ones on disk", () => {
  const hook = (site) => {
    const last = readFileSync(join(site, "../.githooks/pre-commit.d/website-content"), "utf8").trim().split("\n").at(-1);
    return { last, line: '#!/bin/sh\ncd "$(git rev-parse --show-toplevel)" || exit 2\n' + last + "\n" };
  };
  for (const [file, grown] of [["seo/baseline.json", { "meta.title": { planted: ["/p1/"] } }], ["seo/content-baseline.json", { "md.pace": { "content/a.md": ["planted"] } }]]) {
    const site = adopted({ url: "/", body }, short(1, { body: picture("one") + body }));
    put(site, "content/a.md", "---\ntitle: T\npath: /a/\npublished: 2026-01-01\n---\n\nText.\n");
    ok(content(site, "--write-baseline", ...BY));
    commit(site);
    const clean = read(site, file), record = JSON.parse(clean), { last, line } = hook(site);
    put(site, "../.githooks/last/pre-commit", line);
    chmodSync(join(site, "../.githooks/last/pre-commit"), 0o755);
    const through = (...args) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "core.hooksPath=" + join(site, "../.githooks/last"), "commit", "-m", "x", ...args], { cwd: join(site, ".."), encoding: "utf8", env: { ...process.env, SITE_CACHE: join(site, "../cache") } });
    for (const [rule, entries] of Object.entries(grown)) record[rule] = { ...record[rule], ...entries };
    save(site, record, file);
    git(site, "add", "website/" + file);
    put(site, file, clean);
    const sneaked = through();
    assert.equal(sneaked.status, 1, last + sneaked.stdout + sneaked.stderr);
    assert.match(sneaked.stdout + sneaked.stderr, /gained .*planted/);
    git(site, "add", "website/" + file);
    save(site, record, file);
    put(site, "content/note.txt", file);
    git(site, "add", "website/content/note.txt");
    assert.equal(through().status, 0);
    for (const more of [["-a"], ["--", "website/" + file]]) assert.equal(through(...more).status, 1, more.join(" "));
    git(site, "rm", "-q", "--cached", "website/" + file);
    assert.match(through().stderr, /now says nothing/);
  }
});

test("the older baseline allows nothing until it is rewritten, and then only what it named", () => {
  const { site } = makeSite([short(1), short(2), short(3, { title: "x" })]);
  const kind = "meta description is N characters; write N to N so Google shows it whole and it says what the page offers.";
  save(site, { "meta.description": { [kind]: "*" }, "meta.title": { 'title "" is N characters, the floor is N. Write a descriptive title.': ["/p1/"] } });
  refused(seo(site, "--rule", "meta.description"), /holds the older form/);
  refused(seo(site, "--write-baseline", ...BY), /Commit it first/);
  commit(site);
  ok(seo(site, "--write-baseline", ...BY), /only those the older file allowed/);
  ok(seo(site, "--baseline-vs", "HEAD"), /gained nothing/);
  ok(seo(site, "--rule", "meta.description"), /3 known/);
  refused(seo(site, "--rule", "meta.title"), /\/p3\//);
  change(site, short(4));
  refused(seo(site, "--rule", "meta.description"), /\/p4\//);
  refused(seo(site, "--write-baseline", ...BY), /already adopted/);
});

test("pruning takes out what was fixed and keeps a page that waits for its date", () => {
  const later = { url: "/later/", title: "A page that waits", description: "short", body };
  const site = adopted(short(1), short(2), later);
  put(site, "content/later.md", "---\npath: /later/\npublished: 2099-01-05\n---\n\nText.\n");
  rmSync(join(site, "dist/later"), { recursive: true });
  change(site, short(1, { description: "d".repeat(130) }));
  refused(seo(site, "--skip-manual"), /\/p1\/ no longer fails/);
  assert.doesNotMatch(seo(site, "--skip-manual").text, /\/later\/ no longer fails/);
  refused(seo(site, "--prune-baseline", "--rule", "meta.description"), /need a full run/);
  ok(seo(site, "--prune-baseline"), /pruned seo\/baseline\.json/);
  assert.deepEqual(Object.values(record(site)["meta.description"]).flat().sort(), ["/later/", "/p2/"]);
  ok(seo(site, "--baseline-vs", "HEAD"));
  change(site, short(1));
  refused(seo(site, "--rule", "meta.description"), /\/p1\//);
});

const article = (site, ...names) => put(site, "content/a.md", "---\ntitle: T\npath: /a/\npublished: 2026-01-01\n---\n\n" + names.map((n) => "[" + n + "](/" + n + "/)").join(" ") + "\n");

test("the editorial baseline names its faults too, and a count cannot take their place", () => {
  const { site } = makeSite([{ url: "/", body }, short(1)]);
  article(site, "one", "two");
  commit(site);
  ok(content(site, "--write-baseline", ...BY));
  commit(site);
  ok(content(site));
  const file = "seo/content-baseline.json", kept = read(site, file);
  const [rule] = Object.entries(record(site, file)).find(([, pages]) => pages["content/a.md"]?.some?.((fault) => fault.includes("/one/")));
  article(site, "two", "three");
  refused(content(site, "--rule", rule), /\/three\//);
  article(site, "one", "two");
  const now = JSON.parse(kept);
  now[rule]["content/a.md"] = now[rule]["content/a.md"].length;
  save(site, now, file);
  refused(content(site, "--baseline-vs", "HEAD"), /a count of \d+ without the faults/);
  refused(content(site, "--write-baseline", ...BY), /is a count of \d+ in a file that was adopted with its faults named\. Restore it from git/);
});

test("an older editorial file with counts excuses nothing until the write command names its faults", () => {
  const file = "seo/content-baseline.json", dash = "/p1/: \u201c\u2014\u201d: no em or en dashes";
  const { site } = makeSite([{ url: "/", body }, short(1, { body: body + "<p>One thing \u2014 another.</p>" })]);
  article(site, "one", "two");
  ok(content(site, "--write-baseline", ...BY));
  const { _adopted, ...named } = record(site, file), rule = Object.keys(named).find((id) => named[id]["content/a.md"]?.some((fault) => fault.includes("/one/")));
  const older = Object.fromEntries(Object.entries(named).map(([id, pages]) => [id, Object.fromEntries(Object.entries(pages).map(([page, faults]) => [page, faults.length]))]));
  assert.equal(older["copy.dashes"]["/p1/"], 1);
  save(site, older, file);
  commit(site);
  article(site, "two", "three");
  refused(content(site), /cannot be compared: it holds a count[\s\S]*0 in the baseline/);
  refused(content(site, "--baseline-vs", "HEAD"), new RegExp("gained " + rule.replaceAll(".", "\\.") + " content/a\\.md: a count of \\d+ without the faults"));
  assert.ok(run(site, "scripts/check-site.ts").text.includes(dash));
  refused(content(site, "--prune-baseline"), /holds counts, which name no faults/);
  article(site, "one", "two", "three");
  refused(content(site, "--write-baseline", ...BY), /content\/a\.md fails \d+ times and the older file allows \d+, so nobody can tell/);
  assert.deepEqual(record(site, file), older);
  article(site, "one", "two");
  save(site, { ...older, "copy.dashes": { ...older["copy.dashes"], "/later/": 1 } }, file);
  put(site, "content/later.md", "---\npath: /later/\npublished: 2099-01-05\n---\n\nText.\n");
  commit(site);
  refused(content(site, "--write-baseline", ...BY), /\/later\/ waits for its date, so its faults cannot be read today.*_TODAY set to the day/);
  save(site, older, file);
  rmSync(join(site, "content/later.md"));
  commit(site);
  ok(content(site, "--write-baseline", ...BY), /only those the older file allowed/);
  assert.deepEqual({ ...record(site, file), _adopted: undefined }, { ...named, _adopted: undefined });
  ok(content(site, "--baseline-vs", "HEAD"), /gained nothing/);
  ok(content(site));
  assert.ok(!run(site, "scripts/check-site.ts").text.includes(dash));
  article(site, "two", "three");
  refused(content(site), /\/three\//);
});

test("check-site lowers its own entries with --prune-baseline and leaves the other rules and the held pages", () => {
  const { site } = makeSite([short(1)]), file = "seo/content-baseline.json", list = (n) => Array(n).fill("m");
  const adoption = [{ by: "Ana", on: "2026-12-01", rules: { "copy.dashes": 1, "md.depth": 1 } }];
  save(site, { _adopted: adoption, "copy.dashes": { "/fixed/": list(2), "/held/": list(1), "/left/": list(3) }, "md.depth": { "a.md": list(1) } }, file);
  const code = `import { pruneSiteBaseline } from "./scripts/check-site.ts"; console.log(JSON.stringify(pruneSiteBaseline("${file}", [["copy.dashes", "/left/", "m"]], new Set(["/held/"]))));`;
  ok(run(site, "--input-type=module", "-e", code), /{"code":0,"removed":4}/);
  assert.deepEqual(record(site, file), { _adopted: adoption, "copy.dashes": { "/held/": list(1), "/left/": list(1) }, "md.depth": { "a.md": list(1) } });
});
