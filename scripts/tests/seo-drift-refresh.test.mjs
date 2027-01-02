import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { openRepo, record, SEO } from "./seo-drift-fixture.mjs";

const POLICY = "verification/seo/specifications/quotes/Policy.dfy", COVERED = `${SEO}/next-month.py`, ENTRY = record("quotes");
let repo, first;
before(() => {
  repo = openRepo();
  assert.equal(repo.refresh("quotes").status, 0);
  assert.equal(repo.refresh("forecast").status, 0);
  assert.equal(repo.refresh("lock").status, 0);
  repo.git("commit", "-q", "-a", "-m", "sync records");
  first = repo.git("rev-parse", "HEAD");
});
afterEach(() => { repo.git("reset", "-q", "--hard", first); repo.restore(); });
after(() => repo.drop());

const kept = (area, answer, pattern) => {
  assert.equal(answer.status, 1, answer.stdout);
  assert.match(answer.stderr, pattern);
  assert.equal(repo.read(record(area)), repo.git("show", `HEAD:${record(area)}`) + "\n");
};
const commit = (path, text) => { repo.put(path, text); repo.git("commit", "-q", "-a", "-m", "change"); };

test("a refresh records the commit, the digests, who read it and why, after the proof and the broken variants ran", () => {
  commit(COVERED, repo.read(COVERED) + "\n");
  const answer = repo.refresh("forecast", { outcome: "in sync", reason: "only an empty line at the end", by: "Ada Example" });
  assert.equal(answer.status, 0, answer.stderr);
  assert.match(answer.stdout, /next-month\.py changed \(covered code\)[\s\S]*proved forecast\nproved mutate forecast/);
  const entry = JSON.parse(repo.read(record("forecast")));
  assert.equal(entry.syncCommit, repo.git("rev-parse", "HEAD"));
  assert.match(entry.sourceDigest, /^[0-9a-f]{64}$/);
  assert.equal(entry.review.by, "Ada Example");
  assert.equal(entry.review.reason, "only an empty line at the end");
});

test("nothing is written without a name, a reason and an outcome", () => {
  commit(COVERED, repo.read(COVERED) + "\n");
  kept("forecast", repo.refresh("forecast", { by: " " }), /say who read the changes with --by/);
  kept("forecast", repo.refresh("forecast", { reason: "ok" }), /say with --reason what you read/);
  kept("forecast", repo.refresh("forecast", { outcome: "blocked" }), /--outcome must be "in sync" or "updated"/);
});

test("nothing is written when the proof fails or does not finish", () => {
  commit(COVERED, repo.read(COVERED) + "\n");
  kept("forecast", repo.refresh("forecast", { ends: "1" }), /prove-seo\.mjs forecast exited 1, so the record stays as it was/);
  kept("forecast", repo.refresh("forecast", { ends: "killed" }), /prove-seo\.mjs forecast did not finish/);
});

test("a change that is not committed cannot be confirmed", () => {
  repo.put(COVERED, repo.read(COVERED) + "\n");
  kept("forecast", repo.refresh("forecast"), /commit these first[\s\S]*next-month\.py changed/);
});

test("a changed broken variant is never called a change without effect", () => {
  const path = "verification/seo/mutations/forecast.json";
  commit(path, JSON.stringify(JSON.parse(repo.read(path)).reverse(), null, 2) + "\n");
  kept("forecast", repo.refresh("forecast", { outcome: "in sync" }), /the verification itself changed, so the outcome is "updated"/);
  assert.equal(repo.refresh("forecast").status, 0);
});

test("a smaller model needs its own reason", () => {
  const entry = JSON.parse(repo.read(record("lock")));
  entry.models[0].states = 40;
  commit(record("lock"), JSON.stringify(entry, null, 2) + "\n");
  kept("lock", repo.refresh("lock"), /explored 832 states when it was reviewed and now 40\. Give the reason with --smaller-model/);
  assert.equal(repo.refresh("lock", { more: ["--smaller-model", "three processes reach every step already"] }).status, 0);
  assert.equal(JSON.parse(repo.read(record("lock"))).review.smallerModel, "three processes reach every step already");
});

test("a record that is in sync is left alone, and a broken area is not refreshed", () => {
  const before = repo.read(ENTRY);
  assert.match(repo.refresh("quotes", { reason: "another look at the same files" }).stdout, /already in sync/);
  assert.equal(repo.read(ENTRY), before);
  commit(POLICY, repo.read(POLICY) + "\n");
  kept("quotes", repo.refresh("quotes"), /the specification is not the one the shipped checker was made from/);
});

test("an unknown area or a missing one prints how to use it", () => {
  for (const args of [["refresh"], ["refresh", "nothing"], ["renew", "quotes"]]) assert.equal(repo.run(args).status, 2);
});
