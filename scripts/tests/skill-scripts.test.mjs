import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const skill = (path) => join(root, "skills", path);

const run = (command, args, options = {}) =>
  new Promise((resolve) => {
    execFile(command, args, { encoding: "utf8", ...options }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, out: stdout + stderr }));
  });

const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "skill-scripts-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

const write = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content));
};

const fullKeywords = "church,study,gospel,faith,quiet,lesson,family,memory,travel,brain,letter,kids,senior,relax,day,calm";

const listing = (dir, changes = {}) => {
  write(join(dir, "app-info/en-US.json"), { name: "Lamp Word Search", subtitle: "Verse Puzzles Offline", ...changes.info });
  write(join(dir, "version/1.10.0/en-US.json"), { keywords: fullKeywords, ...changes.version });
  write(join(dir, "version/1.9.0/en-US.json"), { keywords: "old" });
};

test("check-listing", async (t) => {
  const script = skill("growth/thulolab-aso/scripts/check-listing.py");
  const cases = [
    ["accepts a full listing and picks the newest version", {}, 0, /version 1\.10\.0/],
    ["catches a name over 30 characters", { info: { name: "Lamp Word Search With Far Too Many" } }, 1, /name is \d+ characters/],
    ["catches a plural repeated across fields", { info: { subtitle: "Verse Puzzles for Churches Kid" } }, 1, /"kids" in keywords repeats "Kid"/],
    ["catches an accent repeat", { info: { subtitle: "Verse Fáith" } }, 1, /"faith" in keywords repeats "Fáith"/],
    ["catches a space after a comma", { version: { keywords: fullKeywords.replace(",study", ", study") } }, 1, /space beside a comma/],
    ["catches an underfilled field", { version: { keywords: "church,study" } }, 1, /12 of 100 bytes/],
  ];
  for (const [name, changes, code, pattern] of cases) {
    await t.test(name, async (t) => {
      const dir = temp(t);
      listing(dir, changes);
      const result = await run("python3", [script, dir]);
      assert.equal(result.code, code, result.out);
      assert.match(result.out, pattern);
    });
  }
  await t.test("fails when there is nothing to check", async (t) => {
    const result = await run("python3", [script, temp(t)]);
    assert.equal(result.code, 1);
  });
  await t.test("asks for a fresh source per word", async (t) => {
    const dir = temp(t);
    listing(dir);
    const today = new Date().toISOString().slice(0, 10);
    const all = `Lamp,Word,Search,Verse,Puzzles,Offline,${fullKeywords}`.split(",");
    const rows = (date) => ["locale,word,source,date", ...all.map((word) => `en-US,${word},autocomplete,${date}`)].join("\n");
    write(join(dir, "good.csv"), rows(today));
    write(join(dir, "stale.csv"), rows("2020-01-01"));
    write(join(dir, "short.csv"), rows(today).split("\n").slice(0, -1).join("\n"));
    assert.equal((await run("python3", [script, dir, "--evidence", join(dir, "good.csv")])).code, 0);
    assert.match((await run("python3", [script, dir, "--evidence", join(dir, "stale.csv")])).out, /days ago/);
    assert.match((await run("python3", [script, dir, "--evidence", join(dir, "short.csv")])).out, /"calm" has no evidence row/);
  });
});

test("check-answers", async (t) => {
  const script = skill("growth/thulolab-seo/scripts/check-answers.mjs");
  const answer = (id) => `Answer ${id}. ${"A whole answer with its reasons and sources. ".repeat(8)} https://example.com/${id}`;
  const build = (dir) => {
    write(join(dir, "prompts.md"), "| id | prompt | type | words | lang |\n|---|---|---|---|---|\n| p01 | best lamp app | best | category | en |\n| b01 | what is Lamp |  |  | en |\n");
    for (const id of ["p01", "b01"]) write(join(dir, `answers/claude/${id}.md`), answer(id));
    write(join(dir, "results.json"), { claude: {} });
  };
  const cases = [
    ["accepts a whole run", () => {}, 0, /claude 2/],
    ["catches a missing answer", (dir) => rmSync(join(dir, "answers/claude/p01.md")), 1, /p01: no answer file/],
    ["accepts a missing answer with a reason", (dir) => { rmSync(join(dir, "answers/claude/p01.md")); write(join(dir, "answers/claude/not-run.md"), "- p01: signed out\n"); }, 0, /claude 1/],
    ["catches a stub", (dir) => write(join(dir, "answers/claude/p01.md"), "error"), 1, /not a whole answer/],
    ["catches one answer saved twice", (dir) => write(join(dir, "answers/claude/p01.md"), answer("b01")), 1, /same text as|is the same/],
    ["catches a saved session token", (dir) => write(join(dir, "answers/claude/p01.md"), `${answer("p01")} Bearer ${"a".repeat(30)}`), 1, /session token/],
    ["catches unscored answers", (dir) => rmSync(join(dir, "results.json")), 1, /score the answers first/],
  ];
  for (const [name, change, code, pattern] of cases) {
    await t.test(name, async (t) => {
      const dir = temp(t);
      build(dir);
      change(dir);
      const result = await run(process.execPath, [script, dir]);
      assert.equal(result.code, code, result.out);
      assert.match(result.out, pattern);
    });
  }
  await t.test("catches a prompt reworded since the last run", async (t) => {
    const dir = temp(t);
    build(dir);
    write(join(dir, "before.md"), "| p01 | best lamp apps | best | category | en |\n");
    assert.match((await run(process.execPath, [script, dir, "--since", join(dir, "before.md")])).out, /p01 was reworded/);
  });
});

test("verify-live", async (t) => {
  const script = skill("growth/thulolab-seo/scripts/verify-live.mjs");
  const cases = [
    ["accepts a sound site", {}, [], 0, /live ok: 0 changed and 2 sampled/],
    ["finds the new sentence", {}, ["--expect", "/a=Fresh words & more"], 0, /1 changed/],
    ["catches an old page still served", {}, ["--expect", "/a=Tomorrow"], 1, /does not say "Tomorrow"/],
    ["catches a changed page missing from the sitemap", {}, ["--path", "/hidden"], 1, /hidden: is not in the sitemap/],
    ["catches noindex in a header", { header: "noindex" }, [], 1, /X-Robots-Tag/],
    ["catches noindex in the page", { meta: '<meta content="noindex" name="robots">' }, [], 1, /meta tag/],
    ["catches a wrong canonical", { canonical: "/other" }, [], 1, /canonical names/],
    ["catches a translation that is not published yet", { meta: '<link rel="alternate" hreflang="es" href="/es-later">' }, [], 1, /names a es version/],
    ["accepts a published translation", { meta: '<link rel="alternate" hreflang="es" href="/b">' }, [], 0, /live ok/],
    ["catches a page empty without JavaScript", { text: "" }, [], 1, /characters of text/],
    ["catches broken JSON-LD", { meta: '<script type="application/ld+json">{bad</script>' }, [], 1, /does not parse/],
    ["catches a blocked bot", { robots: "User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n" }, [], 1, /blocks GPTBot/],
    ["accepts a bot the owner blocks", { robots: "User-agent: GPTBot\nDisallow: /\n" }, ["--blocked", "GPTBot"], 0, /live ok/],
    ["catches a missing page that answers 200", { missing: 200 }, [], 1, /404: an invented path answered 200/],
    ["fails on an empty sitemap", { empty: true }, [], 1, /0 pages to check/],
  ];
  await Promise.all(cases.map(([name, site, args, code, pattern]) => t.test(name, async (t) => {
    const server = createServer((request, response) => {
      const origin = `http://${request.headers.host}`;
      if (request.url === "/robots.txt") return response.end(`${site.robots ?? "User-agent: *\nAllow: /\n"}\nSitemap: ${origin}/sitemap.xml\n`);
      if (request.url === "/sitemap.xml") return response.end(`<urlset>${site.empty ? "" : ["/a", "/b"].map((path) => `<url><loc>${origin}${path}</loc></url>`).join("")}</urlset>`);
      if (!["/a", "/b", "/hidden"].includes(request.url)) { response.statusCode = site.missing ?? 404; return response.end("none"); }
      response.setHeader("content-type", "text/html");
      if (site.header) response.setHeader("x-robots-tag", site.header);
      response.end(`<title>Page</title>${site.meta ?? ""}<link rel="canonical" href="${origin}${site.canonical ?? request.url}"><h1>Page</h1><p>${site.text ?? `Fresh words &amp; more. ${"Plain text. ".repeat(40)}`}</p>`);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => server.close());
    const result = await run(process.execPath, [script, `http://127.0.0.1:${server.address().port}`, "--every", "1", ...args]);
    assert.equal(result.code, code, result.out);
    assert.match(result.out, pattern);
  })));
});

test("check-handback", async (t) => {
  const script = skill("engineering/thulolab-verify/scripts/check-handback.sh");
  const git = (dir, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } }).trim();
  const body = "Adds the lamp screen and its test. Checked on one simulator, with two green passes of the smoke suite.";
  const cases = [
    ["accepts a finished PR", {}, () => {}, 0, /ready: PR 7/],
    ["catches an uncommitted file", {}, (dir) => write(join(dir, "stray.txt"), "x"), 1, /uncommitted files/],
    ["catches unpushed work", { headRefOid: "0".repeat(40) }, () => {}, 1, /push first/],
    ["catches a tool hint in the body", { body: `hint: run this instead\n${body}` }, () => {}, 1, /hint line/],
    ["catches a dash in the body", { body: `${body} One \u2014 two.` }, () => {}, 1, /em or en dash/],
    ["catches a failing check", { statusCheckRollup: [{ name: "pack", status: "COMPLETED", conclusion: "FAILURE" }] }, () => {}, 1, /failing checks: pack/],
    ["catches a running check", { statusCheckRollup: [{ name: "pack", status: "IN_PROGRESS", conclusion: "" }] }, () => {}, 1, /still running: pack/],
    ["asks for smoke passes when Swift changed", {}, (dir) => rmSync(join(dir, ".logs/e2e-smoke-2.json")), 1, /no \.logs\/e2e-smoke-2\.json/],
    ["catches a smoke pass older than the commit", {}, (dir) => utimesSync(join(dir, ".logs/e2e-smoke-1.json"), 1000, 1000), 1, /older than the last commit/],
  ];
  await Promise.all(cases.map(([name, changes, change, code, pattern]) => t.test(name, async (t) => {
    const dir = temp(t);
    const bin = temp(t);
    git(dir, "init", "-q", "-b", "main");
    write(join(dir, ".gitignore"), ".logs/\n");
    write(join(dir, ".argent/e2e/smoke/smoke-a.yaml"), "name: a\n");
    git(dir, "add", ".gitignore", ".argent/e2e/smoke/smoke-a.yaml");
    git(dir, "commit", "-q", "-m", "one");
    git(dir, "update-ref", "refs/remotes/origin/main", "HEAD");
    git(dir, "switch", "-q", "-c", "feat/lamp");
    write(join(dir, "Lamp.swift"), "let lamp = 1\n");
    git(dir, "add", "Lamp.swift");
    git(dir, "commit", "-q", "-m", "two");
    for (const pass of [1, 2]) write(join(dir, `.logs/e2e-smoke-${pass}.json`), "{}");
    const pr = { state: "OPEN", headRefOid: git(dir, "rev-parse", "HEAD"), headRefName: "feat/lamp", baseRefName: "main", mergeable: "MERGEABLE", body, statusCheckRollup: [{ name: "pack", status: "COMPLETED", conclusion: "SUCCESS" }], ...changes };
    write(join(bin, "pr.json"), pr);
    write(join(bin, "gh"), `#!/bin/sh\ncat "${join(bin, "pr.json")}"\n`);
    chmodSync(join(bin, "gh"), 0o755);
    change(dir);
    const result = await run("sh", [script, "7"], { cwd: dir, env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
    assert.equal(result.code, code, result.out);
    assert.match(result.out, pattern);
  })));
});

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

test("check-skills", async (t) => {
  const router = "skills/engineering/thulolab/SKILL.md";
  const edit = (dir, path, from, to) => {
    const file = join(dir, path);
    const text = readFileSync(file, "utf8");
    assert.ok(text.includes(from), `${path} should contain ${from}`);
    writeFileSync(file, text.replaceAll(from, to));
  };
  const cases = [
    ["accepts the pack", () => {}, 0, /pack ok/],
    ["catches a skill the router dropped", (dir) => edit(dir, router, "thulolab-sound", "sounds"), 1, /router does not mention thulolab-sound/],
    ["catches a user-invoked skill without its slash", (dir) => edit(dir, router, "/thulolab-teardown", "thulolab-teardown"), 1, /write \/thulolab-teardown/],
    ["catches a page the router names that is gone", (dir) => edit(dir, router, "FLOWS.md", "NOFLOWS.md"), 1, /names NOFLOWS\.md/],
    ["catches a script no page tells the agent to run", (dir) => write(join(dir, "skills/growth/thulolab-seo/scripts/lonely.mjs"), "export {};\n"), 1, /lonely\.mjs: no page/],
    ["catches a call to a skill nobody ships", (dir) => edit(dir, "skills/engineering/thulolab-verify/SKILL.md", "Skill tool with `argent-create-e2e`", "Skill tool with `argent-create-flow`"), 1, /calls the skill argent-create-flow/],
    ["catches a skill missing from the README", (dir) => edit(dir, "README.md", "thulolab-sound", "sounds"), 1, /README does not list thulolab-sound/],
  ];
  await Promise.all(cases.map(([name, change, code, pattern]) => t.test(name, async (t) => {
    const dir = temp(t);
    for (const entry of ["skills", "scripts", "hooks", "README.md", "AGENTS.md", "PLAN.md", "CHANGELOG.md"]) cpSync(join(root, entry), join(dir, entry), { recursive: true });
    change(dir);
    const result = await run(process.execPath, [join(dir, "scripts/check-skills.mjs")], { cwd: dir });
    assert.equal(result.code, code, result.out);
    assert.match(result.out, pattern);
  })));
});
