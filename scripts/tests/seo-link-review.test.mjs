import test from "node:test";
import assert from "node:assert/strict";
import { analyzeLinks } from "../../skills/growth/thulolab-seo/scripts/scorecard/links.mjs";
import { linkReview } from "../../skills/growth/thulolab-seo/scripts/scorecard/link-review.mjs";
import { linkRows, makeConfig, NOW, rating } from "./scorecard-fixture.mjs";

const report = (hosts, ratings = [], run = "r1") => ({ run, links: analyzeLinks(linkRows(hosts, ratings), { config: makeConfig(), now: NOW, prior: null }) });
const type = (review, domain, more) => { Object.assign(review.queue.find((q) => q.rating.scope.domain === domain).rating, more); return review; };
const of = (list, domain) => list.find((q) => q.rating.scope.domain === domain);
const done = { rating: "good", placement: "editorial", reason: "read the page", evidenceUrl: "https://a.org/x", reviewer: "ana", date: "2026-12-28" };

test("every domain due for review is listed once, in the order of the report", () => {
  const one = report([["a.org", 9], ["b.org", 5], ["c.org", 7]], [rating("b.org", "ok")]);
  assert.deepEqual(linkReview(one, null, []).queue.map((q) => q.rating.scope.domain), ["a.org", "c.org"]);
});

test("a typed rating, whole or half done, is there after the next refresh", () => {
  const hosts = [["a.org", 9], ["b.org", 5]], first = linkReview(report(hosts), null, []);
  type(first, "a.org", done);
  type(first, "b.org", { reason: "still reading" });
  const next = linkReview(report(hosts, [], "r2"), first, []);
  assert.deepEqual(of(next.queue, "a.org").rating, { ...of(first.queue, "a.org").rating });
  assert.equal(of(next.queue, "b.org").rating.reason, "still reading");
  assert.equal(next.run, "r2");
});

test("a typed rating keeps the evidence it was made on, and the file says when that changed", () => {
  const first = type(linkReview(report([["a.org", 9]]), null, []), "a.org", done);
  const next = linkReview(report([["a.org", 9, { source: "https://a.org/new" }]]), first, []);
  assert.equal(next.queue[0].rating.fingerprint, first.queue[0].rating.fingerprint);
  assert.match(next.queue[0].why, /evidence changed after this rating was typed/);
});

test("a typed rating whose domain left the queue is kept, and comes back with it", () => {
  const first = type(linkReview(report([["a.org", 9], ["b.org", 5]]), null, []), "a.org", done);
  const gone = linkReview(report([["b.org", 5]]), first, []);
  assert.equal(of(gone.kept, "a.org").rating.reviewer, "ana");
  const back = linkReview(report([["a.org", 9], ["b.org", 5]]), gone, []);
  assert.equal(of(back.queue, "a.org").rating.rating, "good");
  assert.equal(back.kept, undefined);
});

test("a rating copied to the ratings file is not kept a second time", () => {
  const first = type(linkReview(report([["a.org", 9]]), null, []), "a.org", done), copied = [rating("a.org", "good", "2026-12-28")];
  const next = linkReview(report([["a.org", 9]], copied), first, copied);
  assert.deepEqual([next.queue, next.kept], [[], undefined]);
});

test("a file somebody broke is refused, not replaced", () => {
  assert.throws(() => linkReview(report([["a.org", 9]]), { version: 1, queue: [{ provider: "x" }] }, []), /each have a rating/);
});
