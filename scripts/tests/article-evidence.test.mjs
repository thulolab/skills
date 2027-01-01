import test from "node:test";
import assert from "node:assert/strict";
import { caught, run, swap } from "./article-fixture.mjs";
import { vagueLinks } from "../../skills/growth/thulolab-seo/scripts/article-evidence.mjs";

const diary = "https://diary.example/basil";
const trial = "https://trial.example/basil?year=2019&page=2";
const story = "Ruth Stout lost every pot she watered daily";
const figure = "A 2019 study found that basil on a bright sill grew twice as fast.";
const storyTold = { start: story, turn: "she poured every morning because the leaves hung", after: "In August she watered twice in the whole month and picked leaves until the frost." };
const studyTold = { did: "Wageningen growers set 40 pots of basil on bright and dark sills for six weeks", found: "the bright ones weighed twice as much", short: "It was one kind of basil, and it never went outdoors." };
const telling = `${story}, and [her diary of that summer](${diary}) says ${storyTold.turn}. The roots went brown and the smell told her why. So she made a rule to push a finger into the soil first, and to walk away if it came out dark. ${storyTold.after}\n\nThe [bright sill trial](${trial}) says why the place matters too. ${studyTold.did}, with the same soil, the same seed and the same cup of water whenever the top went dry, and ${studyTold.found}. ${studyTold.short} So yours may do better or worse on the ledge you have.`;
const html = (one = "", two = one) => `<main><a class="x"${one} href="${diary}">her diary</a> <a href='${trial.replace("&", "&amp;")}'${two}>trial</a></main>`;
const backed = ({ page = html(), evidence = (all) => all, links, text = (one) => one } = {}) => ({
  article: (one) => text(swap("See [pots]", `${telling}\n\nSee [pots]`).article(one)),
  record: (record) => {
    record.evidence = evidence([
      { kind: "story", quote: story, link: diary, who: "Ruth Stout, a gardener", opened: "the diary, June pages", limits: "one gardener and one summer", named: "Ruth Stout", standing: "her own signed diary, printed by a publisher", told: { ...storyTold } },
      { kind: "study", quote: studyTold.found, link: trial, who: "the growers of the trial", opened: "the trial report, page 2", limits: "one kind of basil, indoors", named: "Wageningen", standing: "the growers' own report from a university", told: { ...studyTold } },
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

test("a source may be one part of a page, and two parts of a page are one source", () => {
  const part = trial + "#results";
  const moved = (rest = {}) => backed({ text: (one) => one.replace(trial, part), page: html().replace("page=2", "page=2#results"), evidence: (all) => (all[1].link = part, all), ...rest });
  const { code, out } = run(moved());
  assert.equal(code, 0, out);
  caught(moved({ page: html() }), /#results is not in/);
  const both = (one) => one.replace(trial, part).replace(diary, trial + "#method");
  caught(moved({ text: both, evidence: (all) => (all[0].link = trial + "#method", all[1].link = part, all) }), /one source stands in for two/);
  caught(moved({ links: [{ link: trial, relation: "paid" }] }), /is evidence and paid/);
  assert.equal(run(swap("[soil](/soil/)", "[soil](/soil/#size)")).code, 0);
  caught(swap("[soil](/soil/)", "[soil](#size)"), /links: 3 pages of the site linked/);
});

test("link words that only say what kind of thing it is are refused", () => {
  caught(backed({ text: (one) => one.replace("[bright sill trial]", "[a study]") }), /links: "a study" does not say what/);
  for (const words of ["A study", "an article", "one report", "that page", "the survey"]) assert.equal(vagueLinks(`See [${words}](https://trial.example/).`).length, 1, words);
  for (const words of ["a study of 40 pots", "the Wageningen report", "one article by Ruth Stout"]) assert.equal(vagueLinks(`See [${words}](https://trial.example/).`).length, 0, words);
});

test("a source far from the words it supports is refused", () => {
  caught(backed({ text: (one) => one.replace(`${studyTold.did},`, `The rest is below.\n\n## Bright sills\n\n${studyTold.did},`) }), /do not stand in one part/);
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
