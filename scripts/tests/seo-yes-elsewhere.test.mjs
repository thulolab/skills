import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { certifier, certifierOn, change, inFolder } from "./seo-bundles.mjs";
import { SITE, checker, evidence, issuer, quote, save, writeKeywords } from "./seo-keyword-bundles.mjs";

const passed = (answer) => assert.equal(answer.status, 0, answer.stdout + answer.stderr);
const refused = (answer, code, pattern) => {
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  assert.match(answer.stderr, pattern);
};
const site = (work) => inFolder((root) => {
  const at = (name) => join(root, "site/seo", name);
  const record = (name, charged, edit = () => {}) => {
    const sources = evidence();
    Object.assign(sources.sources[1], { charged, ref: name + ".csv" });
    edit(sources);
    writeKeywords(at(name), { sources });
    return at(name);
  };
  const quoted = (name, edit) => { save(join(at(name), "quote.json"), quote(edit)); return at(name); };
  return work({ root, at, record, quoted });
});
const issueOn = (day, dir, ...more) => certifierOn(day)("issue", "--kind", "quote", "--bundle", dir, "--site", SITE, "--run", "r", ...more);
const half = (q) => { q.rows = 450; q.total = 66000; };

test("one yes that pays in the records of two months is refused in the second, and the first is named", () => site(({ record }) => {
  const may = record("keywords/may", 100000), june = record("keywords/june", 32001);
  refused(issuer("keywords", june)(), 1, /FAIL SEO-KEY-009\nQuote q1 was used for more[^]*The same yes paid in seo\/keywords\/may\/sources\.json/);
  refused(issuer("keywords", may)(), 1, /FAIL SEO-KEY-009/);
  change(join(june, "sources.json"), (e) => { e.sources[1].charged = 32000; });
  passed(issuer("keywords", june)());
  passed(issuer("keywords", may)());
}));

test("an unknown bill in another record counts in full, and a yes of another day does not count", () => site(({ record }) => {
  const may = record("keywords/may", null), june = record("keywords/june", 1);
  refused(issuer("keywords", june)(), 1, /FAIL SEO-KEY-009/);
  change(join(may, "sources.json"), (e) => { e.quotes[0].approval.on = "2026-06-03"; });
  passed(issuer("keywords", june)());
}));

test("the copy of a record in the folder of a brief is the same lookup and counts once", () => site(({ at, record }) => {
  const june = record("keywords/june", 132000);
  cpSync(june, at("briefs/app/keywords"), { recursive: true });
  passed(issuer("keywords", june)());
  passed(issuer("keywords", at("briefs/app/keywords"))());
}));

test("a quote is refused once its yes was used, and the certificate from before the lookup still holds", () => site(({ record, quoted }) => {
  const first = quoted("quotes/rival"), again = quoted("quotes/rival-again");
  passed(issueOn("2026-06-02", first));
  record("keywords/june", 12360);
  for (const dir of [first, again]) refused(issuer("quote", dir)(), 1, /FAIL SEO-QTE-007\nThis yes was used before: 0\.012360 dollars in seo\/keywords\/june\/sources\.json/);
  passed(checker("quote", first)());
}));

test("a certified quote whose lookup is not recorded yet holds its yes", () => site(({ quoted }) => {
  const first = quoted("quotes/one"), copy = quoted("quotes/two");
  passed(issueOn("2026-06-10", first));
  refused(issuer("quote", copy)(), 1, /FAIL SEO-QTE-007[^]*0\.132000 dollars in seo\/quotes\/one\/quote\.json/);
  passed(checker("quote", first)());
}));

test("two halves of one yes are quoted, used and recorded", () => site(({ record, quoted }) => {
  const one = quoted("quotes/one", half), two = quoted("quotes/two", half), three = quoted("quotes/three", half);
  passed(issueOn("2026-06-02", one));
  record("keywords/may", 60000, (e) => { half(e.quotes[0]); });
  passed(issueOn("2026-06-05", two));
  refused(issuer("quote", three)(), 1, /FAIL SEO-QTE-007/);
  passed(issuer("keywords", record("keywords/june", 66000, (e) => { half(e.quotes[0]); }))());
}));

test("a yes that was used today does not pay a second time today", () => site(({ at, quoted }) => {
  const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
  const fresh = (q) => { q.price.readOn = q.approval.on = today; }, dir = quoted("quotes/now", fresh), issue = () => certifier()("issue", "--kind", "quote", "--bundle", dir, "--site", SITE, "--run", "r");
  passed(issue());
  const sources = evidence();
  fresh(sources.quotes[0]);
  sources.sources[1].on = today;
  save(join(at("keywords/now"), "sources.json"), sources);
  refused(issue(), 1, /FAIL SEO-QTE-007/);
  passed(checker("quote", dir)());
}));

test("an older --as-of does not buy a second lookup with one yes", () => site(({ record, quoted }) => {
  const first = quoted("quotes/one"), copy = quoted("quotes/two");
  passed(issueOn("2026-06-10", first));
  for (const day of ["2026-06-09", "2026-06-02"]) refused(issueOn("2026-06-10", copy, "--as-of", day), 1, /FAIL SEO-QTE-007[^]*0\.132000 dollars in seo\/quotes\/one\/quote\.json/);
  passed(checker("quote", first)());
  rmSync(first, { recursive: true });
  record("keywords/june", 12360, (e) => { e.sources[1].on = "2026-06-12"; });
  refused(issueOn("2026-06-10", copy, "--as-of", "2026-06-02"), 1, /FAIL SEO-QTE-007[^]*0\.012360 dollars in seo\/keywords\/june\/sources\.json/);
}));

test("a yes that ran out is refused at the issue whatever --as-of says, and its older certificate still holds", () => site(({ quoted }) => {
  const dir = quoted("quotes/one"), late = quoted("quotes/two", (q) => { q.approval.on = "2026-06-03"; });
  passed(issueOn("2026-07-02", dir));
  for (const day of ["2026-06-20", "2026-07-02"]) refused(issueOn("2026-07-03", dir, "--as-of", day), 1, /FAIL SEO-QTE-004\n[^]*may not come after 2026-07-03/);
  refused(issueOn("2026-06-10", late, "--as-of", "2026-06-02"), 1, /FAIL SEO-QTE-004\n[^]*may not come after 2026-06-02/);
  passed(checker("quote", dir)());
}));

test("a yes behind a linked folder or file stops the quote and the record, and the link is named", () => site(({ root, at, record, quoted }) => {
  const held = quoted("quotes/one"), dir = quoted("quotes/two");
  passed(issuer("quote", held)());
  const june = record("keywords/june", 1);
  renameSync(held, join(root, "away"));
  for (const [from, to] of [["away", "quotes/one"], ["away/quote.json", "quotes/quote.json"]]) {
    symlinkSync(join(root, from), at(to));
    for (const [kind, folder] of [["quote", dir], ["keywords", june]]) refused(issuer(kind, folder)(), 2, new RegExp(`FAIL record\nseo/${to.replace(".", "\\.")} is a link, so nobody can see`));
    rmSync(at(to));
  }
  symlinkSync(join(root, "away"), at("quotes/one"));
  refused(issuer("quote", at("quotes/one"))(), 2, /seo\/quotes\/one is a link/);
}));

test("a seo folder that is a link itself is searched like any other", () => inFolder((root) => {
  const at = (name) => join(root, "site/seo", name);
  mkdirSync(join(root, "data"));
  mkdirSync(join(root, "site"));
  symlinkSync(join(root, "data"), join(root, "site/seo"));
  for (const name of ["one", "two"]) save(join(at(name), "quote.json"), quote());
  passed(issuer("quote", at("one"))());
  refused(issuer("quote", at("two"))(), 1, /FAIL SEO-QTE-007/);
}));

test("a record that cannot be read stops the quote and is named", () => site(({ at, record, quoted }) => {
  const dir = quoted("quotes/rival");
  mkdirSync(at("keywords/broken"), { recursive: true });
  for (const text of ["{", JSON.stringify({ ...evidence(), quotes: [{ id: "q1" }] })]) {
    writeFileSync(join(at("keywords/broken"), "sources.json"), text);
    refused(issuer("quote", dir)(), 2, /seo\/keywords\/broken\/sources\.json cannot be read, so nobody can see whether it spent this yes/);
    refused(issuer("keywords", record("keywords/june", 1))(), 2, /broken/);
  }
  rmSync(at("keywords/broken"), { recursive: true });
  passed(issuer("keywords", record("keywords/june", 1))());
}));
