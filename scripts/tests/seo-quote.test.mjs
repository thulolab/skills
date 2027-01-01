import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { certifier, change, inFolder } from "./seo-bundles.mjs";
import { checker, issuer, quote, save } from "./seo-keyword-bundles.mjs";

const decide = (found, code, pattern) => inFolder((dir) => {
  save(join(dir, "quote.json"), found);
  const answer = issuer("quote", dir)();
  assert.equal(answer.status, code, answer.stdout + answer.stderr);
  if (pattern) assert.match(answer.stderr, pattern);
});

test("an approved quote is certified, explained in dollars and stale once its price changes", () => inFolder((dir) => {
  save(join(dir, "quote.json"), quote());
  assert.equal(issuer("quote", dir)().status, 0);
  assert.match(certifier()("explain", "--bundle", dir).stdout, /1 calls of up to 1000 rows, at most 0\.132000 dollars, approved by Owner on 2026-06-02/);
  change(join(dir, "quote.json"), (q) => { q.price.readOn = "2026-05-31"; });
  const answer = checker("quote", dir)();
  assert.equal(answer.status, 3);
  assert.match(answer.stderr, /output/);
}));

const faults = {
  "nobody approved it": ["002", (q) => { q.approval = null; }],
  "the approval has no name": ["002", (q) => { q.approval.by = ""; }],
  "the total is too low for its limits": ["001", (q) => { q.total = 12000; }],
  "the owner approved a millionth less": ["001", (q) => { q.approval.total = 131999; }],
  "the owner approved another currency": ["001", (q) => { q.approval.currency = "EUR"; }],
  "a rival was added after the yes": ["003", (q) => { q.targets.push("second.example"); }],
  "the country changed after the yes": ["003", (q) => { q.country = "de"; }],
  "the lookup changed after the yes": ["003", (q) => { q.lookup = "backlinks"; }],
  "the row limit grew after the yes": ["003", (q) => { q.rows = 2000; q.total = q.approval.total = 252000; }],
  "a second request was added after the yes": ["003", (q) => { q.calls = 2; q.total = q.approval.total = 264000; }],
  "the price was 31 days old at the yes": ["004", (q) => { q.price.readOn = "2026-05-02"; }],
  "the yes came before the price": ["004", (q) => { q.approval.on = "2026-05-31"; }],
  "the yes is 31 days old": ["004", (q) => { q.price.readOn = "2026-05-14"; q.approval.on = "2026-05-15"; }],
  "the yes is dated after today": ["004", (q) => { q.approval.on = "2026-06-16"; }],
  "no limit on rows": ["005", (q) => { q.rows = 0; q.total = 12000; }],
  "no target": ["005", (q) => { q.targets = []; }],
  "a price of nothing": ["005", (q) => { Object.assign(q.price, { perCall: 0, perRow: 0 }); q.total = 0; }],
};

for (const [name, [property, edit]] of Object.entries(faults)) test(`a quote is refused when ${name}`, () => decide(quote(edit), 1, new RegExp(`FAIL SEO-QTE-${property}\n`)));

test("a yes is good for 30 days", () => decide(quote((q) => { q.price.readOn = "2026-05-14"; q.approval.on = "2026-05-16"; }), 0));

test("a smaller lookup than the owner approved is accepted", () => decide(quote((q) => { q.rows = 100; q.total = 24000; }), 0));

test("money in dollars, a missing limit and a note are refused as unreadable", () => {
  decide(quote((q) => { q.price.perCall = 0.012; }), 2, /millionths of a dollar/);
  decide(quote((q) => { q.total = "132000"; }), 2, /millionths of a dollar/);
  decide(quote((q) => { delete q.rows; }), 2, /needs exactly/);
  decide(quote((q) => { q.note = "the owner said fine"; }), 2, /needs exactly/);
});
