import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { add, approval, backdate, change, commit, full, groups, ok, open, put, read, refused, rule, urls, write } from "./page-groups-site.mjs";

const SKILL = join(import.meta.dirname, "../../skills/growth/thulolab-seo");
process.env.THULOLAB_SEO_DIR = SKILL;
const LEDGER = "seo/released-pages.txt", BUILD = "seo/page-groups/group-pages.json";
const today = new Date().toISOString().slice(0, 10);

const certify = (made, command, ...more) => {
  const out = spawnSync(process.execPath, [join(SKILL, "scripts/certify.mjs"), command, "--kind", "page-groups", "--bundle", join(made, "seo/page-groups"), ...more], { encoding: "utf8" });
  return { status: out.status, text: out.stdout + out.stderr };
};
const issue = (made) => certify(made, "issue", "--site", "example.test", "--run", "typed", "--as-of", today);
const edit = (made, work) => { const found = JSON.parse(read(made, BUILD)); work(found); put(made, BUILD, JSON.stringify(found)); };
const line = (made, text) => put(made, LEDGER, read(made, LEDGER) + text);
const live = (found, url) => found.pages.push({ url, sources: [] });

const certified = () => {
  const made = full();
  put(made, "seo/evidence/guides.csv", "Top pages,Impressions\n/guides/p1/,9\n");
  ok(groups(made, ...approval(12)));
  commit(made);
  ok(groups(made, "check", "--certify"), /page groups ok[\s\S]*CERTIFIED seo\.page-groups/);
  return made;
};

test("the files of a site are accepted by the proved checker, and any change to them is not", () => {
  const made = certified();
  ok(certify(made, "check"), /CERTIFIED seo\.page-groups/);
  ok(certify(made, "explain"), /Covers 11 pages[\s\S]*GRP-03[\s\S]*Not claimed/);
  for (const file of ["seo/page-groups.json", LEDGER, "seo/evidence/guides.csv", BUILD]) {
    const clean = read(made, file);
    put(made, file, file.endsWith("json") ? clean.replace("{", "{ ") : clean + (file === LEDGER ? "articles\t/blog/new/\t" + today + "\n" : "x\n"));
    const answer = certify(made, "check");
    assert.ok([1, 3].includes(answer.status), file + answer.text);
    put(made, file, clean);
    ok(certify(made, "check"));
  }
  ok(groups(made, "check"));
});

test("each planted fault in the files is refused by the checker alone, without the kit", () => {
  const made = certified(), files = ["seo/page-groups.json", LEDGER, BUILD].map((file) => [file, read(made, file)]);
  const grown = (folder, from, to) => { for (const url of urls(folder, from, to)) { line(made, "guides\t" + url + "\t" + today + "\n"); edit(made, (found) => live(found, url)); } };
  const faults = {
    "a page above the approved size": [() => grown("/guides/", 10, 13), /GRP-03[\s\S]*guides/],
    "a live page nobody recorded": [() => edit(made, (found) => live(found, "/guides/p50/")), /GRP-11[\s\S]*\/guides\/p50\//],
    "a page in a folder added after the approval": [() => { change(made, (file) => { file.groups.guides.scope.push("/casino/"); }); grown("/casino/", 0, 1); }, /GRP-07[\s\S]*\/casino\/p0\//],
    "a page in no group": [() => edit(made, (found) => live(found, "/casino/p0/")), /GRP-04[\s\S]*\/casino\/p0\//],
    "a group nobody opened": [() => change(made, (file) => { file.groups.cities = { scope: ["/cities/"], frozen: 0 }; }), /GRP-13[\s\S]*cities/],
    "a group that claims to come from the migration": [() => change(made, (file) => { file.groups.cities = { scope: ["/cities/"], frozen: 0, openedBy: "migrate", openedAt: today }; }), /GRP-13[\s\S]*cities/],
    "a frozen size above the recorded pages": [() => { edit(made, (found) => { found.earlier = null; }); change(made, (file) => { file.groups.guides.frozen = 500; }); }, /GRP-12[\s\S]*guides/],
    "evidence from before the pages": [() => change(made, (file) => { file.approvals[0].evidence.from = "2001-01-01"; }), /GRP-06[\s\S]*approval 1/],
    "a published page that lost its line": [() => put(made, LEDGER, read(made, LEDGER).replace(/^guides\t\/guides\/p3\/.*\n/m, "")), /GRP-09[\s\S]*\/guides\/p3\//],
    "a line that is no line": [() => line(made, "guides /guides/p99/\n"), /FAIL record[\s\S]*line/],
    "another day": [() => edit(made, (found) => { found.day = "2026-12-01"; }), /FAIL record[\s\S]*2026-12-01/],
  };
  for (const [name, [plant, pattern]] of Object.entries(faults)) {
    plant();
    const answer = issue(made);
    assert.ok([1, 2].includes(answer.status), name + answer.text);
    assert.match(answer.text, pattern, name);
    for (const [file, clean] of files) put(made, file, clean);
  }
  ok(issue(made));
  put(made, "seo/evidence/guides.csv", "Top pages,Impressions\n/guides/p1/,90\n");
  refused(issue(made), /GRP-06[\s\S]*approval 1/);
  renameSync(join(made, "seo/evidence/guides.csv"), join(made, "seo/evidence/gone.csv"));
  refused(issue(made), /GRP-06[\s\S]*approval 1/);
});

test("the kit and the checker read the same files alike", () => {
  const made = full(), agree = (status) => {
    assert.equal(groups(made, "check").status, status);
    assert.equal(rule(made).status, status);
    assert.equal(issue(made).status === 0, status === 0);
  };
  commit(made);
  ok(open(made, "cities", "/es/ciudades/", "--folder", "/cafés/"));
  add(made, ["/es/ciudades/p0/", "/cafés/uno/"]);
  ok(write(made));
  ok(groups(made, "check", "--certify"), /CERTIFIED/);
  agree(0);
  for (const broken of [(text) => text.replace('"openedBy": "the owner"', '"openedBy": " "'), (text) => text.replace('"/cafés/"', '"/guides/"')]) {
    const clean = read(made, "seo/page-groups.json");
    writeFileSync(join(made, "seo/page-groups.json"), broken(clean));
    assert.notEqual(read(made, "seo/page-groups.json"), clean);
    agree(1);
    put(made, "seo/page-groups.json", clean);
  }
  backdate(made, "2999-01-01");
  agree(1);
});
