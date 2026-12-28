import test from "node:test";
import assert from "node:assert/strict";
import { caught, run, swap } from "./article-fixture.mjs";

const diary = "https://diary.example/basil";
const trial = "https://trial.example/basil?year=2019&page=2";
const story = "Ruth Stout lost every pot she watered daily";
const figure = "A 2019 study found that basil on a bright sill grew twice as fast.";
const html = (one = "", two = one) => `<main><a class="x"${one} href="${diary}">her diary</a> <a href='${trial.replace("&", "&amp;")}'${two}>trial</a></main>`;
const backed = ({ page = html(), evidence = (all) => all, links, text = (one) => one } = {}) => ({
  article: (one) => text(swap("See [pots]", `${story}, and [her diary of that summer](${diary}) says so. The numbers are in [the bright sill trial](${trial}).\n\nSee [pots]`).article(one)),
  record: (record) => {
    record.evidence = evidence([
      { kind: "story", quote: story, link: diary, who: "Ruth Stout, a gardener", opened: "the diary, June pages", limits: "one gardener and one summer" },
      { kind: "study", quote: figure, link: trial, who: "the growers of the trial", opened: "the trial report, page 2", limits: "one kind of basil, indoors" },
    ]);
    if (links) record.outside = links;
  },
  args: (at) => ["--outside-links", ...(page === null ? [] : ["--page", at("page.html", page)])],
});
const without = (field) => (all) => (delete all[0][field], all);

test("a page with a true story, a study and plain links to both is verified", () => {
  for (const rel of ["", ' rel="noopener noreferrer"', ' rel=""']) {
    const { code, out } = run(backed({ page: html(rel) }));
    assert.equal(code, 0, out);
  }
});

test("a page without a story or a study has to say why", () => {
  caught({ record: (one) => { delete one.evidence; } }, /evidence: nothing recorded/);
  caught({ record: (one) => { one.evidence = { none: "no" }; } }, /evidence: nothing recorded/);
  caught(backed({ evidence: (all) => all.slice(1), links: [{ link: diary, relation: "cited" }] }), /evidence: no true story/);
  caught(backed({ evidence: (all) => all.slice(0, 1), links: [{ link: trial, relation: "cited" }] }), /evidence: no study and no figures/);
});

test("a story or a study nobody can look up is refused", () => {
  caught(backed({ evidence: without("who") }), /lacks who it happened to/);
  caught(backed({ evidence: without("opened") }), /lacks what was opened/);
  caught(backed({ evidence: without("limits") }), /lacks what it does not show/);
  caught(backed({ evidence: without("link") }), /do not stand in one part/);
  caught(backed({ evidence: (all) => (all[0].quote = "Ruth Stout never lost a pot", all) }), /do not stand in one part/);
  caught(backed({ evidence: (all) => (all[0].link = trial, all), links: [{ link: diary, relation: "cited" }] }), /one source stands in for two/);
});

test("a source far from the words it supports is refused", () => {
  caught(backed({ text: (one) => one.replace(" The numbers are in", "\n\n## Bright sills\n\nThe numbers are in") }), /do not stand in one part/);
});

test("a cited source keeps a plain link on the served page", () => {
  for (const rel of ["nofollow", "NoFollow noopener", "ugc", "sponsored,noopener"]) caught(backed({ page: html("", ` rel="${rel}"`) }), /links: https:\/\/trial\.example.* is wrong for cited/);
  caught(backed({ page: html(' rel="dofollow"') }), /rel="dofollow" does not exist/);
  caught(backed({ page: html() + html(' rel="nofollow"') }), /is wrong for cited/);
});

test("a paid link is marked and cannot be the evidence", () => {
  const paid = [{ link: "https://shop.example/", relation: "paid" }];
  const text = (one) => one.replace("See [pots]", "The seeds come from [a seed shop](https://shop.example/). See [pots]");
  const shop = (rel) => html() + `<a href="https://shop.example/"${rel}>a seed shop</a>`;
  assert.equal(run(backed({ text, links: paid, page: shop(' rel="sponsored"') })).code, 0);
  caught(backed({ text, links: paid, page: shop("") }), /wrong for paid/);
  caught(backed({ text, page: shop("") }), /evidence: nobody said what https:\/\/shop\.example/);
  caught(backed({ links: [{ link: diary, relation: "paid" }] }), /is evidence and paid/);
  caught(backed({ links: [{ link: diary, relation: "friend" }] }), /"friend" is not a relation/);
});

test("the served page is read, and the words of a link name its source", () => {
  caught(backed({ page: null }), /links: the page as it is served was not read/);
  caught(backed({ page: "<main></main>" }), /diary\.example\/basil is not in/);
  caught(backed({ page: `<!-- ${html()} -->` }), /diary\.example\/basil is not in/);
  caught(backed({ text: (one) => one.replace("[her diary of that summer]", "[here]") }), /links: "here" does not say what/);
});
