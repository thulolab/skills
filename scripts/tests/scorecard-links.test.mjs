import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanHost, registrable } from "../../skills/growth/thulolab-seo/scripts/scorecard/domains.mjs";
import { analyzeLinks, nextLinkHistory } from "../../skills/growth/thulolab-seo/scripts/scorecard/links.mjs";
import { collectLinks, ratingProblems } from "../../skills/growth/thulolab-seo/scripts/scorecard/links-import.mjs";
import { goldenLinks, linkRows, makeConfig, NOW, rating } from "./scorecard-fixture.mjs";

const look = (rows, more = {}, prior = null) => analyzeLinks(rows, { config: makeConfig({ links: { ...makeConfig().links, ...more } }), now: NOW, prior }).providers[0];
function imported(csv, ratings, more = {}) {
  const base = mkdtempSync(join(tmpdir(), "scorecard-links-")), folder = join(base, "seo/scorecard/links");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "Top linking sites.csv"), csv);
  writeFileSync(join(folder, "a.import.json"), JSON.stringify({ version: 1, kind: "links", provider: "google-search-console", property: "sc-domain:example.com", observedAt: "2026-12-20", files: { sites: "Top linking sites.csv" }, ...more }));
  if (ratings) writeFileSync(join(base, "seo/scorecard/link-ratings.json"), JSON.stringify({ version: 1, ratings }));
  return collectLinks({ config: makeConfig(), base, now: NOW });
}

test("8 good, 1 ok, 1 bad, 2 expired and 34 never rated", () => {
  const p = look(goldenLinks());
  assert.deepEqual([p.good, p.ok, p.bad, p.reviewed, p.sampled, p.pending, p.expired], [8, 1, 1, 10, 46, 36, 2]);
  assert.equal(p.quality.value, 0.8);
  assert.equal(p.quality.coverage, 10 / 46);
  assert.deepEqual(p.queue.slice(0, 2).map((q) => q.targets), [36, 35]);
  assert.equal(look(linkRows([["a-one.org", 1]], [])).quality.value, null);
  assert.equal(look(linkRows([["b.org", 2], ["a.org", 2]], [])).queue[0].domain, "a.org");
});

test("hosts are normalized with the pinned suffix list and counted once", () => {
  assert.equal(cleanHost("https://WWW.Bücher.de./x"), "www.xn--bcher-kva.de");
  assert.equal(registrable("a.b.example.co.uk"), "example.co.uk");
  assert.equal(registrable("one.github.io"), "one.github.io");
  assert.equal(registrable("co.uk"), null);
  assert.equal(cleanHost("10.0.0.1"), null);
  const got = imported('Site,Linking pages,Target pages\nwww.news.org,"1,200",3\nNEWS.org.,4,5\none.github.io,1,1\ntwo.github.io,1,1\nblog.example.com,9,9\n10.0.0.1,1,1\n');
  const [p] = got.rows.providers;
  assert.deepEqual(p.domains.map((d) => d.domain), ["news.org", "one.github.io", "two.github.io"]);
  assert.deepEqual(p.domains[0].hosts, ["news.org", "www.news.org"]);
  assert.equal(p.domains[0].targetCount, 5);
  assert.deepEqual([p.owned, p.unresolved], [["blog.example.com"], ["10.0.0.1"]]);
  assert.equal(p.domains[0].placements.length, 0);
});

test("a tenant's rating stays with the tenant on a shared host", () => {
  const rows = linkRows([["big.org", 1, { source: "https://big.org/@ana/1", target: "https://example.com/" }], ["big.org", 1, { source: "https://big.org/@ben/1", target: "https://example.com/" }]], [rating("x", "good", "2026-12-01", { scope: { source: "https://big.org/@ana/" } })]);
  const one = look(rows, { sharedHosts: ["big.org"] });
  assert.deepEqual([one.sampled, one.reviewed, one.pending], [1, 0, 1]);
  rows.ratings.push(rating("x", "ok", "2026-12-01", { scope: { source: "https://big.org/@ben/" } }));
  const both = look(rows, { sharedHosts: ["big.org"] });
  assert.deepEqual([both.reviewed, both.pending, both.tenantRated], [0, 0, ["big.org"]]);
  rows.ratings.push(rating("big.org", "good"));
  assert.equal(look(rows, { sharedHosts: ["big.org"] }).reviewed, 0);
});

test("conflicts, changed evidence and unrated reviews wait in the queue", () => {
  const rows = linkRows([["a.org", 3], ["b.org", 2], ["c.org", 1]], [rating("a.org", "good"), rating("a.org", "bad"), rating("b.org", "ok", "2026-12-01", { fingerprint: "old" }), rating("c.org", "unrated")]);
  assert.deepEqual(look(rows).queue.map((q) => q.why.split(":")[0]), ["two ratings of the same day disagree", "the evidence changed since the rating", "reviewed and left unrated"]);
  const same = linkRows([["b.org", 2]], []), print = same.providers[0].domains[0].fingerprint;
  assert.equal(look({ ...same, ratings: [rating("b.org", "ok", "2026-12-01", { fingerprint: print })] }).ok, 1);
});

test("ratings need evidence, and good needs an editorial link", () => {
  assert.deepEqual(ratingProblems(rating("a.org", "good")), []);
  assert.match(ratingProblems(rating("a.org", "good", "2026-12-01", { placement: "boilerplate" })).join(), /editorial/);
  assert.match(ratingProblems(rating("a.org", "bad", "2026-12-01", { evidenceUrl: "" })).join(), /evidenceUrl/);
  assert.match(ratingProblems(rating("a.org", "ok", "2026-12-01", { owner: "Acme" })).join(), /ownerEvidence/);
  assert.equal(imported("Site\na.org\n", [rating("a.org", "good", "2026-12-01", { reviewer: "" })]).status, "invalid");
  assert.equal(imported("Website\na.org\n").status, "invalid");
  assert.equal(imported("Site\na.org\n", null, { property: "sc-domain:other.com" }).status, "invalid");
});

test("a footer-only site counts once, and two sites of one owner are two domains", () => {
  const mine = { owner: "Acme", ownerEvidence: "https://acme.org/about" };
  const got = imported("Source URL,Target URL,Placement\nhttps://a.org/1,https://example.com/,boilerplate\nhttps://a.org/2,https://example.com/,boilerplate\nhttps://b.org/1,https://example.com/x,editorial\n", [rating("a.org", "ok", "2026-12-01", { placement: "boilerplate", ...mine }), rating("b.org", "good", "2026-12-01", mine)], { files: { links: "Top linking sites.csv" } });
  const p = look(got.rows);
  assert.deepEqual([p.sampled, p.owners], [2, ["Acme"]]);
  assert.equal(p.domains[0].placement, "boilerplate");
  assert.equal(p.domains[0].targetCount, 1);
});

test("absent and returned domains are shown as sample changes, per provider", () => {
  const sample = (names, date, provider) => linkRows(names.map((n) => [n, 1]), [rating("a.org", "good")], date, provider);
  const run = (names, date, prior, provider) => { const rows = sample(names, date, provider), out = analyzeLinks(rows, { config: makeConfig(), now: NOW, prior }); return { out: out.providers[0], history: nextLinkHistory(out, prior) }; };
  const one = run(["a.org", "b.org"], "2026-10-01", null), two = run(["a.org"], "2026-11-01", one.history), three = run(["a.org", "b.org", "c.org"], "2026-12-01", two.history);
  assert.match(one.out.changes.reason, /first sample/);
  assert.deepEqual(two.out.changes.absent, ["b.org"]);
  assert.deepEqual([three.out.changes.returned, three.out.changes.firstSeen], [["b.org"], ["c.org"]]);
  assert.equal(three.history["google-search-console"].domains["b.org"].firstSeen, "2026-10-01");
  const again = run(["c.org"], "2026-12-01", three.history);
  assert.deepEqual(again.history, three.history);
  assert.deepEqual(Object.keys(run(["z.org"], "2026-12-02", three.history, "feed").history).sort(), ["feed", "google-search-console"]);
});
