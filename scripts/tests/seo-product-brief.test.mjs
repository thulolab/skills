import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { change, inFolder } from "./seo-bundles.mjs";
import { SITE, checker, issuer, save, writeKeywords } from "./seo-keyword-bundles.mjs";

const brief = (edit = () => {}) => {
  const found = { page: "existing", url: `https://${SITE}/pricing/`, reader: "a parent who plans on Sunday and has ten minutes", takeaway: "what the free plan leaves out", search: { query: "Meal planner price", country: "us", language: "en" }, capabilities: [{ claim: "plans seven days from one list", evidence: "version 2.1 on the store, screenshot plan.png", seen: "2026-06-12", released: "2026-05-02" }], next: "open the store page", measure: "store visits from this page", live: "2026-06-20", review: "2026-07-18", writer: "Writer", judge: { by: "Reviewer", on: "2026-06-14", useful: true } };
  edit(found);
  return found;
};
const fresh = (edit = () => {}) => brief((b) => { Object.assign(b, { page: "new", url: `https://${SITE}/app/` }); b.search.query = "Free meal planner app"; edit(b); });

const decide = (found, code, pattern, prepare = () => {}) => inFolder((dir) => {
  save(join(dir, "brief.json"), found);
  prepare(dir);
  const answer = issuer("brief", dir)();
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  if (pattern) assert.match(answer.stderr, pattern);
  if (code === 0) assert.equal(checker("brief", dir)().status, 0);
});
const decided = (options) => (dir) => {
  writeKeywords(join(dir, "keywords"), options);
  const answer = issuer("keywords", join(dir, "keywords"))();
  assert.equal(answer.status, 0, answer.stderr);
};

test("a brief for an existing page needs no keyword record", () => decide(brief(), 0));
test("a new page rests on its certified decision", () => decide(fresh(), 0, undefined, decided()));
test("a new page without a certified decision is refused", () => {
  decide(fresh(), 3, /FAIL SEO-BRF-003[\s\S]*certificate\.json is missing/);
  decide(fresh(), 3, /FAIL SEO-BRF-003/, (dir) => writeKeywords(join(dir, "keywords")));
});
test("a decision changed after its certificate carries no page", () => decide(fresh(), 3, /FAIL SEO-BRF-003/, (dir) => {
  decided()(dir);
  change(join(dir, "keywords/decisions.json"), (r) => { r.groups[1].reason = "another reason"; });
}));

const unsupported = {
  "another address": (b) => { b.url = `https://${SITE}/best-app/`; },
  "a search from another group": (b) => { b.search.query = "recipe cost calculator"; },
  "another country": (b) => { b.search.country = "gb"; },
};
for (const [name, edit] of Object.entries(unsupported)) test(`a new page for ${name} is refused`, () => decide(fresh(edit), 1, /FAIL SEO-BRF-003/, decided()));
test("a page whose group was told to improve an old one is refused", () => decide(fresh((b) => { b.url = ""; b.search.query = "meal planner"; }), 1, /FAIL SEO-BRF-001/, decided()));

const faults = {
  "no next step": ["001", (b) => { b.next = ""; }],
  "no takeaway": ["001", (b) => { b.takeaway = ""; }],
  "no capability": ["002", (b) => { b.capabilities = []; }],
  "a capability without evidence": ["002", (b) => { b.capabilities[0].evidence = ""; }],
  "a capability not out yet": ["002", (b) => { b.capabilities[0].released = "2026-06-21"; }],
  "evidence read after the judgement": ["002", (b) => { b.capabilities[0].seen = "2026-06-15"; }],
  "a writer who judges alone": ["004", (b) => { b.judge.by = b.writer; }],
  "a promise nobody found useful": ["004", (b) => { b.judge.useful = false; }],
  "a page live before the judgement": ["005", (b) => { b.live = "2026-06-13"; }],
  "a review a day early": ["005", (b) => { b.review = "2026-07-17"; }],
};
for (const [name, [property, edit]] of Object.entries(faults)) test(`a brief with ${name} is refused`, () => decide(brief(edit), 1, new RegExp(`FAIL SEO-BRF-${property}\n`)));
test("an unreadable brief is refused", () => {
  decide(brief((b) => { b.page = "landing"; }), 2, /new or existing/);
  decide(brief((b) => { delete b.measure; }), 2, /needs exactly/);
});
