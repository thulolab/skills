import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { article, caught, run, script, swap } from "./article-fixture.mjs";

test("a checked article is verified", () => {
  const { code, out } = run();
  assert.equal(code, 0, out);
  assert.match(out, /^verified: [0-9a-f]{16}/m);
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
  assert.match(run(swap("If yours keeps dying", "It is important to note that light helps. If yours keeps dying")).out, /^look: "It is important to note"[\s\S]*^verified/m);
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
  const plan = (series, target) => ({
    record: (r, at) => {
      const csv = at("trends.csv", "Month,Basil,Spike\n2023-12,20,20\n2024-01,30,20\n2024-12,20,20\n2025-01,40,100\n2025-12,20,20\n2026-01,35,20\n");
      r.search.trends = { mode: "seasonal", csv, asOf: "2026-12-26", explore: "https://trends.google.com/trends/explore?geo=US", evidence: "Competing queries in one US chart", series, target };
    },
  });
  caught(plan("Spike", "2027-01"), /found hold/);
  caught(plan("Basil", "2027-02"), /need a recurring candidate for 2027-01/);
  const late = plan("Basil", "2026-01");
  caught({ record: (r, at) => { late.record(r, at); r.search.trends.asOf = "2025-12-26"; r.search.trends.csv = at("old.csv", "Month,Basil\n2022-12,20\n2023-01,30\n2023-12,20\n2024-01,30\n2024-12,20\n2025-01,40\n"); } }, /2026-01 has passed/);
  const ok = run(plan("Basil", "2027-01"));
  assert.equal(ok.code, 0, ok.out);
  assert.match(ok.out, /3\/3 historical rises/);
});

test("a title experiment requires a matching baseline before the change", () => {
  const proposal = clicks => ({ record: (r, at) => {
    const plan = r.search.experiment;
    plan.action = "title";
    plan.metric = "clicks and CTR on the same queries";
    plan.pages = at("Pages.csv", "Top pages,Clicks,Impressions,Position\n" + plan.url + "," + clicks + ",77,12");
    plan.dates = at("Dates.csv", "Date\n" + Array.from({length: 28}, (_, i) => "2025-01-" + String(i + 1).padStart(2, "0")).join("\n"));
  } });
  const result = run(proposal(0));
  assert.equal(result.code, 0, result.out);
  caught(proposal(1), /Hold title experiment/);
  caught({ record: r => { r.search.experiment.review = "2025-01-01"; } }, /review date after/);
  caught({ record: r => { r.search.experiment.action = "link-exchange"; } }, /organic tactic/);
});

test("each tactic is judged by its own measure, 28 whole days after the change", () => {
  caught({ record: (r) => { r.search.experiment.metric = "shares"; } }, /a refresh is measured by clicks on the same queries/);
  caught({ record: (r) => { r.search.experiment.review = "2025-02-28"; } }, /2025-03-01 or later/);
  const resource = run({ record: (r) => { Object.assign(r.search.experiment, { action: "resource", metric: "links" }); } });
  assert.equal(resource.code, 0, resource.out);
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
