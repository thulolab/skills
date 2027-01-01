import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { certifier, change, inFolder, source } from "./seo-bundles.mjs";
import { PHRASES, SITE, checker, decisions, evidence, html, issuer, pages, quote, writeKeywords } from "./seo-keyword-bundles.mjs";

const withRecord = (work, options) => inFolder((dir) => {
  writeKeywords(dir, options);
  return work({ dir, issue: issuer("keywords", dir), check: checker("keywords", dir) });
});

const refused = (answer, code, pattern) => {
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  assert.match(answer.stderr, pattern);
};

test("a sound record is certified, checked again and explained", () => withRecord(({ dir, issue, check }) => {
  const issued = issue();
  assert.equal(issued.status, 0, issued.stderr);
  assert.equal(check().status, 0);
  assert.match(certifier()("explain", "--bundle", dir).stdout, /Covers 5 phrases in 5 groups, judged by Reviewer on 2026-06-14: 1 improve-existing, 1 create-product-page, 1 create-tool, 1 reject, 1 defer\./);
  writeFileSync(join(dir, "phrases.csv"), PHRASES + "\n");
  refused(check(), 2, /wrong number of cells/);
}));

const group = (record, id) => record.groups.find((one) => one.id === id);
const line = (record, phrase) => record.phrases.find((one) => one.phrase === phrase);
const sourceOf = (found, id) => found.sources.find((one) => one.id === id);
const faults = {
  "a phrase without a line": ["SEO-KEY-001", (r) => { r.phrases.pop(); }],
  "a phrase without a group": ["SEO-KEY-001", (r) => { line(r, "cheap catering").group = null; }],
  "a phrase in a group nobody wrote": ["SEO-KEY-001", (r) => { line(r, "cheap catering").group = "other"; }],
  "an estimate called observed": ["SEO-KEY-003", (r) => { line(r, "free meal planner app").demand = { observed: 500 }; }],
  "unknown demand called zero": ["SEO-KEY-003", (r) => { line(r, "cheap catering").demand = { estimate: 0 }; }],
  "a known demand called unknown": ["SEO-KEY-003", (r) => { line(r, "meal planner").demand = "unknown"; }],
  "a rejection of a phrase that fits": ["SEO-KEY-004", (r) => { group(r, "app").decision = "reject"; }],
  "an article where a tool wins": ["SEO-KEY-004", (r) => { group(r, "cost").decision = "create-article"; }],
  "a landing page for a need nobody measured": ["SEO-KEY-004", (r) => { Object.assign(group(r, "lost"), { needs: "product", decision: "create-product-page", results: "apps", page: "https://site.example/lost/", measure: "visits" }); }],
  "a landing page where no product ranks": ["SEO-KEY-005", (r) => { group(r, "app").results = "sums"; }],
  "a landing page without a results page": ["SEO-KEY-005", (r) => { group(r, "app").results = null; }],
  "a served page that is not on the site": ["SEO-KEY-006", (r) => { group(r, "plan").served.pages = ["https://site.example/gone/"]; }],
  "one page counted as two": ["SEO-KEY-006", (r) => { group(r, "plan").served.pages.push("https://site.example/plan/"); }],
  "two groups with one need": ["SEO-KEY-007", (r) => { group(r, "cost").need = "which app plans meals, for free"; }],
  "a new page at an old address": ["SEO-KEY-007", (r) => { group(r, "app").page = "https://site.example/about/"; }],
  "two new pages at one address": ["SEO-KEY-007", (r) => { group(r, "cost").page = group(r, "app").page; }],
  "a rejection without a reason": ["SEO-KEY-008", (r) => { group(r, "catering").reason = ""; }],
  "a record nobody judged": ["SEO-KEY-008", (r) => { r.judge.by = ""; }],
  "a judgement older than its evidence": ["SEO-KEY-008", (r) => { r.judge.on = "2026-06-10"; }],
  "a change without a measure": ["SEO-KEY-011", (r) => { group(r, "plan").measure = ""; }],
  "a review a day early": ["SEO-KEY-011", (r) => { group(r, "plan").review = "2026-07-12"; }],
  "a deferral without a date": ["SEO-KEY-011", (r) => { group(r, "lost").review = null; }],
};

for (const [name, [property, edit]] of Object.entries(faults)) test(`${name} is refused by ${property}`, () => {
  const record = decisions();
  edit(record);
  withRecord(({ issue }) => refused(issue(), 1, new RegExp(`FAIL ${property}\n`)), { record });
});

const agreed = (e, change) => { Object.assign(e.quotes[0], change); Object.assign(e.quotes[0].approval.scope, change); };
const boughtPage = (e, charged, target = e.results[0].query) => {
  const own = { provider: "DataForSEO", lookup: "ranked keywords" };
  agreed(e, { targets: ["rival.example", target] });
  Object.assign(e.results[0], { ...own, quote: "q1", charged });
};
const copied = (e, first, second) => {
  const lookup = sourceOf(e, "rival");
  lookup.charged = first;
  e.quotes.push({ ...structuredClone(e.quotes[0]), id: "copy" });
  e.sources.push({ ...lookup, id: "again", rows: 0, quote: "copy", charged: second });
};

const evidenceFaults = {
  "a lookup whose cost nobody quoted": ["SEO-KEY-009", (e) => { sourceOf(e, "rival").quote = null; }],
  "a rival lookup on a yes for another provider": ["SEO-KEY-009", (e) => { agreed(e, { provider: "Ahrefs" }); }, /Source rival has a cost nobody approved[^]*same provider, lookup/],
  "a rival lookup on a yes for another lookup": ["SEO-KEY-009", (e) => { agreed(e, { lookup: "backlinks" }); }],
  "a volume lookup on a yes for ranked keywords": ["SEO-KEY-009", (e) => { const one = sourceOf(e, "rival"); Object.assign(one, { kind: "volume", lookup: "search volume" }); delete one.site; }],
  "a bought suggestion list on no yes": ["SEO-KEY-009", (e) => { Object.assign(sourceOf(e, "suggest"), { provider: "DataForSEO", lookup: "suggestions", charged: 50000 }); }, /Source suggest/],
  "a bought results page on no yes": ["SEO-KEY-009", (e) => { Object.assign(e.results[0], { provider: "DataForSEO", lookup: "results page", charged: 50000 }); }, /Results page apps has a cost nobody approved/],
  "a bought results page on the yes of another search": ["SEO-KEY-009", (e) => { boughtPage(e, 0, "recipe cost calculator"); }, /Results page apps/],
  "a results page and a lookup that together pass one yes": ["SEO-KEY-009", (e) => { boughtPage(e, 119641); }, /Quote q1 was used for more/],
  "a lookup with an unknown cost and no quote": ["SEO-KEY-009", (e) => { Object.assign(sourceOf(e, "rival"), { quote: null, charged: null }); }],
  "a quote the owner never approved": ["SEO-KEY-009", (e) => { e.quotes[0].approval = null; }, /SEO-QTE-002/],
  "a lookup run before the yes": ["SEO-KEY-009", (e) => { sourceOf(e, "rival").on = "2026-06-01"; }],
  "a lookup of another rival": ["SEO-KEY-009", (e) => { sourceOf(e, "rival").site = "other.example"; }],
  "a bill above the yes": ["SEO-KEY-009", (e) => { sourceOf(e, "rival").charged = 132001; }],
  "two unknown bills on one yes": ["SEO-KEY-009", (e) => { sourceOf(e, "rival").charged = null; e.sources.push({ ...sourceOf(e, "rival"), id: "again", rows: 0 }); }],
  "one yes copied under a second id and billed twice": ["SEO-KEY-009", (e) => { copied(e, 132000, 132000); }, /same approval share one yes/],
  "one yes copied with its targets in another order": ["SEO-KEY-009", (e) => { for (const one of [e.quotes[0], e.quotes[0].approval.scope]) one.targets = ["rival.example", "second.example"]; copied(e, 132000, 1); e.quotes[1].approval.scope.targets.reverse(); }],
  "one yes copied with the name in other letters": ["SEO-KEY-009", (e) => { copied(e, 132000, 132000); e.quotes[1].approval.by = e.quotes[0].approval.by.toUpperCase(); }, /same approval share one yes/],
  "one yes copied beside an unknown bill": ["SEO-KEY-009", (e) => { copied(e, null, 1); }],
  "rows left out of the phrase list": ["SEO-KEY-002", (e) => { sourceOf(e, "rival").rows = 4; }],
  "a source from tomorrow": ["SEO-KEY-002", (e) => { sourceOf(e, "suggest").on = "2026-06-16"; }],
  "a thread read before it was posted": ["SEO-KEY-002", (e) => { sourceOf(e, "thread").posted = "2026-06-06"; }],
  "a source of another language": ["SEO-KEY-002", (e) => { sourceOf(e, "suggest").language = "es"; }],
  "a results page of another search": ["SEO-KEY-005", (e) => { for (const page of e.results) page.query = "used tractor parts"; }, /one of its own phrases/],
  "a results page of the phrase of another group": ["SEO-KEY-005", (e) => { e.results[0].query = "recipe cost calculator"; }],
  "a results page without its kind of result": ["SEO-KEY-005", (e) => { for (const one of e.results[0].top) one.format = "guide"; }],
  "a results page from two sites": ["SEO-KEY-005", (e) => { e.results[0].top[2].url = "https://www.result0.example/other"; }],
  "a results page read after the judgement": ["SEO-KEY-008", (e) => { e.results[1].on = "2026-06-15"; }, /Results page sums: name who judged/],
  "an old results page": ["SEO-KEY-005", (e) => { e.results[0].on = "2026-05-15"; }],
};

for (const [name, [property, edit, more = /./]] of Object.entries(evidenceFaults)) test(`${name} is refused by ${property}`, () => {
  const sources = evidence();
  edit(sources);
  withRecord(({ issue }) => {
    const answer = issue();
    refused(answer, 1, new RegExp(`FAIL ${property}\n`));
    assert.match(answer.stderr, more);
  }, { sources });
});

test("two lookups on one yes pass while both bills fit it, and a second yes of another day pays for its own", () => {
  const shared = evidence(), apart = evidence();
  copied(shared, 66000, 66000);
  copied(apart, 132000, 132000);
  apart.quotes[1].approval.on = "2026-06-03";
  for (const sources of [shared, apart]) withRecord(({ issue }) => assert.equal(issue().status, 0, issue().stderr), { sources });
});

test("a yes pays for a lookup of its 30 days, whenever the record is certified", () => {
  const agreed = (on, lookup) => { const e = evidence(); e.quotes[0].price.readOn = e.quotes[0].approval.on = on; sourceOf(e, "rival").on = lookup; return e; };
  withRecord(({ issue }) => assert.equal(issue().status, 0, issue().stderr), { sources: agreed("2026-05-04", "2026-06-03") });
  withRecord(({ issue }) => refused(issue(), 1, /FAIL SEO-KEY-009\nSource rival/), { sources: agreed("2026-05-03", "2026-06-03") });
  withRecord(({ issue }) => refused(issue(), 1, /FAIL SEO-KEY-009\nThe quote q1 breaks SEO-QTE-004/), { sources: agreed("2026-06-16", "2026-06-03") });
});

test("a bought list and a bought results page pass on a yes of their own, with their bills", () => {
  const sources = evidence(), suggested = quote((q) => { for (const one of [q, q.approval.scope]) Object.assign(one, { lookup: "suggestions", targets: ["catering"] }); });
  sources.quotes.push({ id: "q2", ...suggested });
  Object.assign(sourceOf(sources, "suggest"), { provider: "DataForSEO", lookup: "suggestions", quote: "q2", charged: 132000 });
  boughtPage(sources, 119640);
  withRecord(({ issue }) => assert.equal(issue().status, 0, issue().stderr), { sources });
});

test("a bought list or results page that leaves out its provider or bill is unreadable", () => {
  for (const [edit, missing] of [[(e) => { sourceOf(e, "suggest").charged = 50000; }, /source suggest needs exactly[^]*provider and lookup/], [(e) => { e.results[0].charged = null; }, /results page apps needs exactly/], [(e) => { delete e.results[0].charged; }, /results page apps needs exactly[^]*quote and charged/], [(e) => { delete sourceOf(e, "gsc").quote; }, /source gsc needs exactly/]]) {
    const sources = evidence();
    edit(sources);
    withRecord(({ issue }) => refused(issue(), 2, missing), { sources });
  }
});

test("a results page searched with the question or the phrase counts in any case, accent and punctuation, and an empty search is unreadable", () => {
  const sources = evidence();
  sources.results[0].query = "WHICH app plans meals, for free";
  sources.results[1].query = "Récipe cost: calculator!";
  withRecord(({ issue }) => assert.equal(issue().status, 0, issue().stderr), { sources });
  sources.results[0].query = "?!";
  withRecord(({ issue }) => refused(issue(), 2, /needs its query/), { sources });
});

test("an unknown bill inside one yes is accepted, and its source stays unknown", () => {
  const sources = evidence();
  sourceOf(sources, "rival").charged = null;
  withRecord(({ issue }) => assert.equal(issue().status, 0), { sources });
});

test("a zero in the phrase list is refused, never read as no demand", () => withRecord(({ issue }) => refused(issue(), 1, /FAIL SEO-KEY-003[\s\S]*unknown is not zero/), { phrases: PHRASES.replace("suggest,,,", "suggest,0,,") }));

test("a page that already says the phrase has to be considered", () => {
  const build = { ...pages, "apps/index.html": html({ title: "Our free meal planner app" }) };
  withRecord(({ issue }) => refused(issue(), 1, /FAIL SEO-KEY-007[\s\S]*'free meal planner app'/), { build });
  const record = decisions();
  group(record, "app").considered = [{ page: "https://site.example/apps/", why: "a list of old versions" }];
  withRecord(({ issue }) => assert.equal(issue().status, 0), { build, record });
});

test("a page nobody could read leaves absence unknown", () => {
  const build = { ...pages, "broken/index.html": "<html><body><h1>No language</h1></body></html>" };
  withRecord(({ issue }) => refused(issue(), 1, /FAIL SEO-KEY-006/), { build });
  withRecord(({ issue }) => refused(issue(), 1, /FAIL SEO-KEY-006/), { on: "2026-05-15" });
});

test("unknown fields, a borrowed site and an unmatched phrase are refused as unreadable", () => withRecord(({ dir, issue }) => {
  refused(certifier()("issue", "--kind", "keywords", "--bundle", dir, "--site", "other.example", "--run", "r"), 2, /made for site\.example/);
  change(join(dir, "sources.json"), (e) => { sourceOf(e, "thread").said = "their own words"; });
  refused(issue(), 2, /source thread needs exactly/);
  change(join(dir, "sources.json"), () => evidence());
  writeFileSync(join(dir, "phrases.csv"), PHRASES.replace("cheap", "cheapest"));
  refused(issue(), 2, /Run coverage\.py match again/);
}));

const market = { country: "us", language: "en" };
const KIND = { article: "create-article", product: "create-product-page", tool: "create-tool", unknown: "unknown" };
const SERVED = { one: 1, two: 2, none: 0, unknown: null };
const table = ({ fit, served, missing, needs, wanted }) => {
  if (fit === "no") return "reject";
  if (fit === "unknown" || served === "unknown") return "unknown";
  if (served === "two") return "merge-existing";
  if (served === "one") return missing ? "improve-existing" : "defer";
  return wanted ? KIND[needs] : "defer";
};
const facts = ["yes", "no", "unknown"].flatMap((fit) => Object.keys(SERVED).flatMap((served) => ["", "the price"].flatMap((missing) => Object.keys(KIND).flatMap((needs) => [true, false].map((wanted) => ({ fit, served, missing, needs, wanted }))))));
const own = [`https://${SITE}/plan/`, `https://${SITE}/about/`];

const everyCase = () => {
  const sources = { sources: [{ id: "list", kind: "volume", ref: "volume.csv", ...market, on: "2026-06-04", rows: facts.length, quote: null, charged: 0 }], quotes: [], results: facts.map((_, place) => ({ id: `r${place}`, query: `case ${place}`, ...market, on: "2026-06-10", quote: null, charged: 0, top: ["guide", "product", "tool"].map((format, index) => ({ url: `https://r${index}.example/`, format })) })) };
  const phrases = "phrase,country,language,source,value,position,page\n" + facts.map(({ wanted }, index) => `case ${index},us,en,list,${wanted ? 10 : ""},,\n`).join("");
  const record = { judge: { by: "Reviewer", on: "2026-06-14" }, groups: facts.map((fact, index) => ({ id: `g${index}`, ...market, need: `need ${index}`, fit: fact.fit, served: fact.served === "unknown" ? "unknown" : fact.served === "none" ? { none: "site" } : { pages: own.slice(0, SERVED[fact.served]) }, missing: fact.missing, needs: fact.needs, results: `r${index}`, considered: [], page: `https://${SITE}/new-${index}/`, decision: table(fact), reason: "because", action: "do it", measure: "clicks", review: "2026-07-13" })), phrases: facts.map(({ wanted }, index) => ({ phrase: `case ${index}`, ...market, group: `g${index}`, demand: wanted ? { estimate: 10 } : "unknown", recurring: false })) };
  return { sources, phrases, record };
};

test("all 192 sets of facts get the decision the page's table gives, and another one is refused", () => {
  const whole = everyCase();
  assert.equal(facts.length, 192);
  assert.equal(new Set(facts.map(table)).size, 8);
  withRecord(({ dir, issue }) => {
    assert.equal(issue().status, 0, issue().stderr);
    for (const [index, other] of [[0, "defer"], [40, "create-tool"], [70, "improve-existing"], [130, "defer"], [191, "reject"]]) {
      const record = structuredClone(whole.record);
      record.groups[index].decision = other === table(facts[index]) ? "merge-existing" : other;
      change(join(dir, "decisions.json"), () => record);
      refused(issue(), 1, new RegExp(`FAIL SEO-KEY-004\nGroup g${index} `));
    }
  }, whole);
});

test("a checker that was edited to skip a rule is not the released one", () => inFolder((home) => {
  const scripts = join(home, "scripts"), kernel = join(scripts, "assurance/kernel/keywords/KeywordChecker.py");
  cpSync(source, scripts, { recursive: true });
  writeFileSync(kernel, readFileSync(kernel, "utf8").replace("DecisionFollows", "ReasonGiven"));
  withRecord(({ dir }) => refused(issuer("keywords", dir, scripts)(), 4, /not the released checker file/));
}));

test("a list of our pages read after the judgement is refused until somebody looks again", () => withRecord(({ dir, issue }) => {
  change(join(dir, "coverage.json"), (found) => { found.on = "2026-06-15"; });
  refused(issue(), 1, /FAIL SEO-KEY-008\nThe record: name who judged the groups/);
  change(join(dir, "decisions.json"), (record) => { record.judge.on = "2026-06-15"; });
  assert.equal(issue().status, 0);
}));
