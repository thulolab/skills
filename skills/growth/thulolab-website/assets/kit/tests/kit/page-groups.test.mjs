import test from "node:test";
import assert from "node:assert/strict";
import { candidates, decide } from "../../scripts/lib/seo/page-groups.ts";
import { pageKey } from "../../scripts/lib/seo/page-groups-record.ts";

const urls = (from, to, folder = "/guides/") => Array.from({ length: to - from }, (_, i) => folder + "p" + (from + i) + "/");
const scope = (path, key = path) => ({ path, key, deep: path !== "/" });
const start = { groups: [{ id: "guides", scopes: [scope("/guides/"), scope("/es/guias/", "/guias/")], frozen: 0, opener: "the owner", day: 19900 }], entries: [], articles: [], approvals: [] };
const ask = (list, more = {}) => ({ today: 20000, published: [], pages: list.map((url) => ({ url, sources: [] })), twins: [], recording: true, earlier: null, ...more });
const verdict = (state, request) => decide({ kind: "present", state }, request)?.rule ?? "ok";
const grant = { group: "guides", scopes: ["/guides/"], size: 25, previous: 10, day: 19990, named: true, version: 1, evidence: { indexed: 8, seen: 6, start: 19950, end: 19980, captured: true } };

test("fifty batches of ten stop after the first", () => {
  let state = start, released = 0;
  for (let batch = 0; batch < 50; batch++) {
    const request = ask(urls(batch * 10, batch * 10 + 10));
    if (verdict(state, request) !== "ok") continue;
    state = { ...state, entries: [...state.entries, ...candidates(state, { ...request, today: 19900 })] };
    released += 10;
  }
  assert.equal(released, 10);
});

test("an approval of 25 is not an approval of 5,000", () => {
  const state = { ...start, entries: candidates(start, ask(urls(0, 10), { today: 19900 })), approvals: [grant] };
  assert.equal(verdict(state, ask(urls(0, 25))), "ok");
  assert.equal(verdict(state, ask(urls(0, 26))), "WithinAuthorized");
  assert.equal(verdict(state, ask(urls(10, 5010))), "WithinAuthorized");
  assert.equal(verdict({ ...state, approvals: [{ ...grant, evidence: { ...grant.evidence, seen: 0 } }] }, ask([])), "ApprovalsSound");
});

test("translated pages count", () => {
  assert.equal(verdict(start, ask([...urls(0, 8), ...urls(0, 2, "/es/guias/")])), "ok");
  assert.equal(verdict(start, ask([...urls(0, 8), ...urls(0, 3, "/es/guias/")])), "WithinAuthorized");
});

test("one page has one key however its address is written", () => {
  for (const url of ["/guides/caf%C3%A9", "/guides/caf\u00e9/", "//guides//caf\u00e9/index.html", "/guides/cafe\u0301.html?a=1#b"]) assert.equal(pageKey(url), "/guides/caf\u00e9/");
  assert.equal(pageKey("/"), "/");
  assert.notEqual(pageKey("/guides/A/"), pageKey("/guides/a/"));
});
