import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { plan, queueGroups, schedule } from "../../scripts/schedule.ts";
import { MAX_PER_DAY } from "../../scripts/lib/content-editorial.ts";

const art = (slug, published, extra = {}) => ({ lang: extra.lang ?? "en", slug, path: extra.path ?? "/" + slug + "/", published, updated: published, file: "", meta: { alternates: extra.alternates ?? "" } });

test("the daily limit is the one the content check enforces", () => assert.equal(MAX_PER_DAY, 8));

test("10,000 queued articles go out at most N a day, oldest day first, with no gaps", () => {
  const queued = Array.from({ length: 10000 }, (_, i) => art("a" + String(i).padStart(5, "0"), "queue"));
  const out = plan(queued, "2027-01-01", 8, Infinity);
  const perDay = new Map();
  for (const [, day] of out) perDay.set(day, (perDay.get(day) ?? 0) + 1);
  assert.equal(out.length, 10000);
  assert.ok([...perDay.values()].every((n) => n === 8));
  assert.equal(perDay.size, 1250);
  assert.equal(out[0][1], "2027-01-01");
  assert.equal(out.at(-1)[1], "2030-06-03");
});

test("days already holding dated pages only take what is left", () => {
  const dated = Array.from({ length: 6 }, (_, i) => art("d" + i, "2027-01-01"));
  const out = plan([...dated, ...["q1", "q2", "q3", "q4"].map((s) => art(s, "queue"))], "2027-01-01", 8, Infinity);
  assert.deepEqual(out.map(([a, d]) => a.slug + "@" + d), ["q1@2027-01-01", "q2@2027-01-01", "q3@2027-01-02", "q4@2027-01-02"]);
});

test("a page and its queued alternate share a day, even when that means moving on", () => {
  const items = [
    ...Array.from({ length: 7 }, (_, i) => art("a" + i, "queue")),
    art("b-en", "queue", { path: "/b/", alternates: "en=/b/ es=/es/b/" }),
    art("es-b", "queue", { lang: "es", path: "/es/b/", alternates: "en=/b/ es=/es/b/" }),
  ];
  assert.deepEqual(queueGroups(items).map((g) => g.length), [1, 1, 1, 1, 1, 1, 1, 2]);
  const out = Object.fromEntries(plan(items, "2027-01-01", 8, Infinity).map(([a, d]) => [a.path, d]));
  assert.equal(out["/b/"], "2027-01-02");
  assert.equal(out["/es/b/"], "2027-01-02");
});

test("no more than the weekly limit of articles goes out from Monday to Sunday, a translation riding along free", () => {
  const items = [
    art("a", "2027-01-05"),
    art("b", "queue", { path: "/b/", alternates: "en=/b/ es=/es/b/" }),
    art("c", "queue"), art("d", "queue"), art("e", "queue"),
    art("es-b", "queue", { lang: "es", path: "/es/b/", alternates: "en=/b/ es=/es/b/" }),
  ];
  assert.deepEqual(plan(items, "2027-01-05", 8, 2).map(([a, d]) => a.slug + "@" + d), ["b@2027-01-05", "es-b@2027-01-05", "c@2027-01-11", "d@2027-01-11", "e@2027-01-18"]);
});

test("schedule writes published, updated and updated_text into the queued files only", () => {
  const root = mkdtempSync(join(tmpdir(), "kit-schedule-"));
  mkdirSync(join(root, "content"));
  writeFileSync(join(root, "content/old.md"), "---\ntitle: Old\npath: /old/\npublished: 2026-12-11\nupdated: 2026-12-11\nupdated_text: 11 December 2026\n---\nBody\n");
  writeFileSync(join(root, "content/new.md"), "---\ntitle: New\npath: /new/\npublished: queue\n---\nBody\n");
  writeFileSync(join(root, "content/es-nuevo.md"), "---\ntitle: Nuevo\nlang: es\npath: /es/nuevo/\npublished: queue\nupdated: queue\nupdated_text: queue\n---\nCuerpo\n");
  assert.deepEqual(schedule(root, "2027-03-01", true), [["/es/nuevo/", "2027-03-01"], ["/new/", "2027-03-01"]]);
  assert.match(readFileSync(join(root, "content/new.md"), "utf8"), /published: queue/);
  schedule(root, "2027-03-01");
  assert.match(readFileSync(join(root, "content/new.md"), "utf8"), /published: 2027-03-01\nupdated: 2027-03-01\nupdated_text: 1 March 2027\n/);
  assert.match(readFileSync(join(root, "content/es-nuevo.md"), "utf8"), /published: 2027-03-01\nupdated: 2027-03-01\nupdated_text: 1 de marzo de 2027\n/);
  assert.match(readFileSync(join(root, "content/old.md"), "utf8"), /published: 2026-12-11/);
});
