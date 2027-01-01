import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { article, caught, run, script, swap } from "./article-fixture.mjs";
import { TITLE_MEASURE, certifier, change, writeOutlook, writeTitleTest } from "./seo-bundles.mjs";

test("a complete record says who judged it and what nobody checked", () => {
  const { code, out } = run();
  assert.equal(code, 0, out);
  assert.match(out, /^record complete: [0-9a-f]{16}, JUDGED by 7 readers\. No script can confirm who they are/m);
  assert.match(out, /^TESTED: .*1 quotations word for word, 4 internal links in .*pages\.tsv/m);
  assert.match(out, /^not checked: copies of our other articles, --archive is missing$/m);
  assert.match(out, /^not checked: a story and a study, the record says why there is none$/m);
  assert.doesNotMatch(out, /pages is missing|floor of 4/);
});

test("no run over readings calls the article verified", () => {
  const draft = join(mkdtempSync(join(tmpdir(), "draft-")), "draft.md");
  writeFileSync(draft, article);
  const bare = spawnSync("node", [script, draft, "--source", draft], { encoding: "utf8" });
  assert.equal(bare.status, 0, bare.stdout);
  assert.match(bare.stdout, /text rules pass\. No record was given, so no claim and no reader was checked/);
  const refused = run({ record: (one) => { one.claims.pop(); } });
  assert.equal(refused.code, 1);
  assert.match(refused.out, /to fix\. The record is not complete/);
  for (const out of [run().out, bare.stdout, refused.out]) assert.doesNotMatch(out, /verified/i);
});

test("an empty record file is a record that fails", () => {
  const folder = mkdtempSync(join(tmpdir(), "empty-"));
  const draft = join(folder, "draft.md"), record = join(folder, "record.json");
  writeFileSync(draft, article);
  writeFileSync(record, "null");
  const { status, stdout } = spawnSync("node", [script, draft, "--source", draft, "--record", record, "--readings", folder], { encoding: "utf8" });
  assert.equal(status, 1, stdout);
  assert.match(stdout, /The record is not complete/);
});

test("each check that a flag turns off is named", () => {
  const archive = mkdtempSync(join(tmpdir(), "archive-"));
  const off = run({ args: () => ["--links", "0", "--emergency", "--archive", archive] });
  assert.equal(off.code, 0, off.out);
  assert.match(off.out, /^not checked: the floor of 4 linked pages, --links is 0$/m);
  assert.match(off.out, /^not checked: an emergency in the opening, --emergency$/m);
  assert.match(off.out, /^not checked: copies of our other articles, .* holds none$/m);
  const draft = join(archive, "draft.md");
  writeFileSync(draft, article);
  assert.match(spawnSync("node", [script, draft, "--source", draft, "--links", "four"], { encoding: "utf8" }).stdout, /^not checked: the floor of 4 linked pages, --links is four$[\s\S]*^not checked: the list of the site's pages, --pages is missing$/m);
});

test("mistakes in the text are named", () => {
  caught(swap("a dry collar", "a wet collar"), /quote: not word for word/);
  caught(swap("[soil](/soil/)", "soil"), /links: 3 pages/);
  caught(swap("(/soil/)", "(/compost/)"), /\/compost\/ is not in/);
  caught(swap("(/soil/)", "(/pots/)"), /\/pots\/ is linked twice/);
  caught(swap("[soil](/soil/)", "[soil](https://example.org/)"), /links: leaves the site/);
  caught(swap("If yours keeps dying", "Call 911 for a stroke. If yours keeps dying"), /care: an emergency in the first 150 words/);
  caught(swap("If yours keeps dying", "Before you judge your skill, wait. If yours keeps dying"), /care: hands the reader a hurt/);
  caught(swap("See [pots]", "This is the useful word here. This is the useful word here. This is the useful word here. See [pots]"), /repeat: "this is the useful word"/);
});

test("writing that readers left at is named", () => {
  caught(swap("If yours keeps dying", "Imagine a woman named Aiko who loves basil. If yours keeps dying"), /invented: a person nobody knows/);
  caught(swap("Water basil when", "This guide covers basil. Water basil when"), /opening: talks about the page/);
  caught(swap("Water basil when", "Read 1:2, 3:4 and 5:6 first. Water basil when"), /opening: packs three or more references/);
  caught(swap("See [pots]", "In one study, basil liked music. See [pots]"), /evidence: an unnamed study/);
  caught(swap("How to Grow Basil on a Windowsill", "7 Quotes on Growing Basil"), /count: title promises 7 and the page shows 1/);
  assert.equal(run(swap("How to Grow Basil on a Windowsill", "1 Quotes on Growing Basil")).code, 0);
  caught(swap("[pots](/pots/)", "pots ([more on pots](/pots/))"), /links: dropped into brackets/);
  caught(swap("See [pots]", Array.from({ length: 6 }, (_, index) => `> Basil likes warm feet and a dry collar.\n>\n> Garden Book, page 12\n\nComment number ${index} here.`).join("\n\n") + "\n\nSee [pots]"), /rhythm: quotation, one comment/);
});

test("filler, unproven experience and a copied page are named", () => {
  assert.match(run(swap("If yours keeps dying", "It is important to note that light helps. If yours keeps dying")).out, /^look: "It is important to note"[\s\S]*^record complete/m);
  caught(swap("See [pots]", "We tested 14 windowsills for a year. See [pots]"), /nobody checked: "We tested 14 windowsills/);
  const folder = mkdtempSync(join(tmpdir(), "archive-"));
  writeFileSync(join(folder, "old.md"), article.replace("Windowsill", "Balcony"));
  const path = join(mkdtempSync(join(tmpdir(), "draft-")), "new.md");
  writeFileSync(path, article);
  const out = spawnSync("node", [script, path, "--archive", folder], { encoding: "utf8" }).stdout;
  assert.match(out, /archive: old\.md already says/);
});

test("a statement nobody checked is named", () => {
  caught(swap("See [pots]", "Most growers drown it, according to the trade. See [pots]"), /claims: nobody checked: "Most growers drown it/);
});

test("a record without real checking is refused", () => {
  caught({ record: (one) => { one.claims[0].against = ""; } }, /lacks what was looked for that would prove it wrong/);
  caught({ record: (one) => { one.claims[1].verdict = "unsure"; } }, /claims: unsure/);
  caught({ record: (one) => { one.claims[2].quote = "Words that are nowhere in it"; } }, /claims: not in the article/);
  caught({ record: (one) => { one.search.ranking.pop(); } }, /titles of 3 ranking pages/);
  caught({ record: (one) => { one.planted.pop(); } }, /1 mistakes planted/);
});

test("the archive skips the actual draft but checks another file with the same slug", () => {
  const dir = mkdtempSync(join(tmpdir(), "article-self-"));
  const file = join(dir, "draft.md");
  const check = () => spawnSync("node", [script, file, "--archive", dir, "--source", file], { encoding: "utf8" });
  writeFileSync(file, article);
  const self = check();
  assert.equal(self.status, 0, self.stdout);
  const text = article.replace("title:", "slug: basil\ntitle:");
  writeFileSync(file, text);
  writeFileSync(join(dir, "copy.md"), text);
  const copy = check();
  assert.equal(copy.status, 1, copy.stdout);
  assert.match(copy.stdout, /archive: copy.md already says/);
});

test("claims and planted findings need distinct, traceable support", () => {
  caught({ record: (one) => { one.claims[1] = one.claims[0]; } }, /duplicate claim/);
  caught({ record: (one) => { one.claims[3].quote = "A 2019 study found"; } }, /nobody checked: "A 2019 study/);
  caught({ readings: (all) => { delete all["facts-1.json"].wrong[0].opened; } }, /source and reason/);
  caught({ readings: (all) => { all["facts-1.json"].wrong[0].quote = "the top of the soil"; } }, /missed a planted mistake/);
  caught({ record: (one) => { one.planted[0].false = one.planted[0].real; } }, /distinct changes/);
  caught(swap("See [pots]", "## We tested ten varieties\n\nSee [pots]"), /nobody checked: "We tested/);
  caught(swap("See [pots]", "| We tested ten varieties | Result |\n\nSee [pots]"), /nobody checked: "We tested/);
});

test("an article needs an editing decision and a defensible keyword plan", () => {
  caught({ readings: (all) => { delete all["editor-1.json"].style; } }, /style: identify/);
  caught({ record: (r) => { r.search.ranking[1].site = "https://www.a.example/other"; } }, /titles of 3 ranking pages/);
  caught({ record: (r) => { delete r.search.trends; } }, /choose seasonal or evergreen/);
  caught({ record: (r) => { r.search.trends.target = "2027-01"; } }, /omit seasonal claims/);
  caught({ record: (r) => { r.search.trends.check = "No recurring lift"; } }, /date the check/);
  caught({ record: (r) => { r.search.trends.check = "2024-01-02: no recurring lift"; } }, /date the check/);
});

test("a seasonal claim needs a certified outlook for a month still ahead", () => {
  const today = new Date().toLocaleDateString("sv"), year = Number(today.slice(0, 4));
  const monthOf = (from, step) => new Date(Date.UTC(from, Number(today.slice(5, 7)) - 1 + step, 1)).toISOString().slice(0, 7);
  const target = monthOf(year, 1);
  const rows = (from) => [3, 2, 1].flatMap((ago) => [`${monthOf(from - ago, 0)},20,20`, `${monthOf(from - ago, 1)},${40 - ago},${ago === 1 ? 100 : 20}`]);
  const plan = (series, edit = () => {}, { from = year, asOf = today } = {}) => ({
    record: (r, at) => {
      const bundle = join(dirname(at("trends", "")), "season");
      writeOutlook(bundle, ["Month,Basil,Spike", ...rows(from)].join("\n") + "\n", asOf);
      const issued = certifier()("issue", "--kind", "outlook", "--bundle", bundle, "--site", "site.example", "--run", "r1", "--as-of", asOf);
      assert.equal(issued.status, 0, issued.stderr);
      r.search.trends = { mode: "seasonal", bundle, explore: "https://trends.google.com/trends/explore?geo=US", evidence: "Competing queries in one US chart", series, target };
      edit(r.search.trends, bundle);
    },
  });
  const ok = run(plan("Basil"));
  assert.equal(ok.code, 0, ok.out);
  assert.match(ok.out, /3\/3 historical rises/);
  caught(plan("Spike"), /found hold/);
  caught(plan("Basil", (trends) => { trends.target = monthOf(year, 2); }), new RegExp(`need a recurring candidate for ${target}`));
  caught(plan("Basil", (trends) => { trends.target = monthOf(year - 1, 1); }, { from: year - 1, asOf: `${monthOf(year - 1, 0)}-01` }), /has passed/);
  caught(plan("Basil", (trends) => { delete trends.bundle; trends.csv = "trends.csv"; }), /name the folder with the certified outlook/);
  caught(plan("Basil", (trends, bundle) => unlinkSync(join(bundle, "certificate.json"))), /certificate\.json is missing/);
  caught(plan("Spike", (trends, bundle) => change(join(bundle, "outlook.json"), (o) => { o.results.find((row) => row.series === "Spike").status = "candidate"; })), /SEO-FC-006/);
});

test("a title experiment requires a matching baseline before the change", () => {
  const url = "https://site.example/basil";
  const proposal = (edit = () => {}, options = {}) => ({ record: (r, at) => {
    const bundle = join(dirname(at("title", "")), "title-test");
    const plan = writeTitleTest(bundle, { url, ...options });
    assert.equal(plan.certifyList().status, 0);
    certifier()("issue", "--kind", "experiment", "--bundle", bundle, "--site", "site.example", "--run", "r1");
    Object.assign(r.search.experiment, { action: "title", url, metric: TITLE_MEASURE, bundle, start: plan.start, review: plan.review });
    edit(r.search.experiment, bundle);
  } });
  const result = run(proposal());
  assert.equal(result.code, 0, result.out);
  caught(proposal(() => {}, { clicks: 1 }), /certificate\.json is missing/);
  caught(proposal(() => {}, { gap: 400 }), /certificate\.json is missing/);
  caught(proposal((plan, bundle) => unlinkSync(join(bundle, "baseline/certificate.json"))), /SEO-EXP-002/);
  caught(proposal((plan, bundle) => change(join(bundle, "experiment.json"), (e) => { e.url = "https://site.example/other"; })), /SEO-EXP-001/);
  caught(proposal((plan) => { plan.url = "https://site.example/other"; }), /url is https:\/\/site\.example\/other here/);
  caught(proposal((plan) => { delete plan.bundle; Object.assign(plan, { pages: "Pages.csv", dates: "Dates.csv" }); }), /name the folder with the certified experiment/);
  caught({ record: r => { r.search.experiment.review = "2025-01-01"; } }, /2025-03-01 or later/);
  caught({ record: r => { r.search.experiment.action = "link-exchange"; } }, /organic tactic/);
});

test("each tactic is judged by its own measure, 28 whole days after the change", () => {
  caught({ record: (r) => { r.search.experiment.metric = "shares"; } }, /a refresh is measured by clicks on the same queries/);
  caught({ record: (r) => { r.search.experiment.review = "2025-02-28"; } }, /2025-03-01 or later/);
  const resource = run({ record: (r) => { Object.assign(r.search.experiment, { action: "resource", metric: "links" }); } });
  assert.equal(resource.code, 0, resource.out);
});

test("more than two sections shared with another article are refused", () => {
  const archive = mkdtempSync(join(tmpdir(), "heads-"));
  const draft = join(mkdtempSync(join(tmpdir(), "draft-")), "new.md");
  writeFileSync(join(archive, "old.md"), "## Light\n\n## Water\n\n## Pots\n\nNothing else alike.\n");
  const check = (heads) => {
    writeFileSync(draft, article + heads.map((head) => `\n## ${head}\n\nA line.\n`).join(""));
    return spawnSync("node", [script, draft, "--archive", archive, "--source", draft], { encoding: "utf8" }).stdout;
  };
  assert.match(check(["Light", "Water", "Pots"]), /archive: old\.md has the same sections: light, water, pots/);
  assert.doesNotMatch(check(["Light", "Water", "Seeds"]), /archive:/);
});

test("a new version may repeat the page it replaces and no other", () => {
  const archive = mkdtempSync(join(tmpdir(), "live-"));
  const live = join(archive, "basil.md");
  const draft = join(mkdtempSync(join(tmpdir(), "draft-")), "basil.md");
  writeFileSync(live, article);
  writeFileSync(draft, article);
  const check = () => spawnSync("node", [script, draft, "--archive", archive, "--replaces", live, "--source", draft], { encoding: "utf8" });
  assert.equal(check().status, 0, check().stdout);
  writeFileSync(join(archive, "other.md"), article);
  assert.match(check().stdout, /archive: other\.md already says/);
  assert.doesNotMatch(check().stdout, /archive: basil\.md/);
});
