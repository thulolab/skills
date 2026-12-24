import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const skill = (path) => join(dirname(fileURLToPath(import.meta.url)), "..", "..", "skills", path);

const run = (command, args, options = {}) =>
  new Promise((resolve) => {
    execFile(command, args, { encoding: "utf8", ...options }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, out: stdout + stderr }));
  });

const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "pinterest-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

const write = (path, content) => writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content));

test("pinterest_read", async (t) => {
  const script = skill("growth/thulolab-pinterest/scripts/pinterest_read.py");
  const read = (dir, ...args) => run("python3", ["-I", script, ...args], { cwd: dir });
  const topPins = (rows) => ({ data: { v3AnalyticsTopPinsGraphqlQuery: { data: { __typename: "x", outboundClick: rows } } } });
  const pin = (entityId, title, metrics, copies = false) => ({ pin: { entityId, title }, metrics, metadata: { canonicalized: copies } });

  await t.test("joins the metric lists of one pin", async (t) => {
    const dir = temp(t);
    write(join(dir, "a.network-response"), topPins([pin("1", "Quiz", { outboundClickFloat: 4, impressionFloat: null }, true)]));
    write(join(dir, "b.network-response"), topPins([pin("1", "Quiz", { impressionFloat: 200 }), pin("2", "Card", { impressionFloat: 900 })]));
    assert.equal((await read(dir, "extract", "a.network-response", "b.network-response", "-o", "pins.csv")).code, 0);
    const rows = readFileSync(join(dir, "pins.csv"), "utf8").trim().split(/\r?\n/);
    assert.deepEqual(rows.slice(1), ["1,Quiz,,200,0,0,4,yes", "2,Card,,900,0,0,0,no"]);
    assert.match((await read(dir, "layouts", "pins.csv")).out, /2 pins have no layout/);
  });
  await t.test("fails when no response holds pins", async (t) => {
    const dir = temp(t);
    write(join(dir, "a.network-response"), { data: { other: {} } });
    assert.equal((await read(dir, "extract", "a.network-response", "-o", "pins.csv")).code, 1);
  });
  await t.test("orders layouts by outbound clicks, not reach", async (t) => {
    const dir = temp(t);
    write(join(dir, "pins.csv"), "id,title,layout,impressions,pin_clicks,saves,outbound\n1,Card,verse,9k,10,50,2\n2,Quiz,game,\"1,000\",90,1,12\n");
    const { out } = await read(dir, "layouts", "pins.csv");
    assert.ok(out.indexOf("game | 1 | 1000") < out.indexOf("verse | 1 | 9000"), out);
    assert.match(out, /only 14 outbound clicks/);
  });
  await t.test("ranks rivals by saves a month and sets linkless pins apart", async (t) => {
    const dir = temp(t);
    const rival = (id, saves, created, link, domain) => ({ id, title: "pin " + id, saves, created, link, domain });
    write(join(dir, "s.json"), {
      psalm: { pins: [rival("old", 1200, "Thu, 01 Jan 2024 10:00:00 +0000", "https://a.test", "a.test"), rival("new", 600, "Sun, 01 Nov 2026 10:00:00 +0000", "https://b.test", "b.test"), rival("free", 50, "Sun, 01 Nov 2026 10:00:00 +0000", null, "Uploaded by user")] },
      empty: { pins: [] },
    });
    const { code, out } = await read(dir, "searches", "s.json", "--today", "2026-12-01");
    assert.equal(code, 0, out);
    assert.ok(out.indexOf("pin new") < out.indexOf("pin old"), out);
    assert.match(out, /Linkless demand: 1\n.*pin free/);
    assert.match(out, /empty \| 0 \| no results read/);
  });
  await t.test("reads growth as ratios and warns about failed calls", async (t) => {
    const dir = temp(t);
    write(join(dir, "t.json"), {
      "word|2026-03-29|3|US": { status: 200, values: [["easter word search", 4, 1, 10, 0.8, 0.6], ["nail ideas", 9, 1, 100.01, 1, 0.1], ["word game", 9, 1, 100.01, null, 0.1]] },
      "word|2026-04-19|3|US": { status: 429, values: [] },
    });
    const { out } = await read(dir, "rising", "t.json", "--skip", "nail");
    assert.match(out, /WARNING 1 calls failed/);
    assert.match(out, /word game 10000%\+, \+0%; easter word search \+1000%, \+80%/);
    assert.doesNotMatch(out, /nail/);
  });
  await t.test("lines up weeks that the two sites label differently", async (t) => {
    const dir = temp(t);
    const day = (week, shift) => new Date(Date.UTC(2026, 0, 4 + 7 * week + shift)).toISOString().slice(0, 10);
    const curve = (shift) => Array.from({ length: 40 }, (_, week) => [day(week, shift), week === 20 ? 100 : week % 3]);
    write(join(dir, "c.json"), { feast: { pinterest: curve(7), google: curve(0) } });
    const { out } = await read(dir, "compare", "c.json");
    assert.match(out, /feast \| 1\.00 \| 2026-05-24 \| 2026-05-24/);
    assert.match(out, /same peak week 1 of 1/);
  });
  await t.test("fails on a target page that is gone", async (t) => {
    const dir = temp(t);
    const server = createServer((request, response) => {
      response.statusCode = request.url === "/gone/" ? 404 : 200;
      response.end();
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => server.close());
    const base = "http://127.0.0.1:" + server.address().port;
    write(join(dir, "live.csv"), "key,link\na," + base + "/live/\n");
    write(join(dir, "urls.txt"), base + "/live/\n" + base + "/gone/\n");
    assert.equal((await read(dir, "links", "live.csv")).code, 0);
    const result = await read(dir, "links", "urls.txt");
    assert.equal(result.code, 1);
    assert.match(result.out, /404 .*\/gone\//);
  });
  await t.test("browser functions load and are all named in the guide", async () => {
    const functions = await import(skill("growth/thulolab-pinterest/scripts/collect.js"));
    const guide = readFileSync(skill("growth/thulolab-pinterest/COLLECT.md"), "utf8");
    for (const name of Object.keys(functions)) assert.ok(guide.includes(name), name);
  });
});
