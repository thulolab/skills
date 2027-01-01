import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { folder, WEB } from "./with-config.mjs";

const words = "plain words for the reader ".repeat(30);
const OPEN = "User-agent: *\nAllow: /\n";
const DECLINED = ["Amazonbot", "Applebot-Extended", "Bytespider", "CCBot", "ClaudeBot", "Google-Extended", "GPTBot", "meta-externalagent"].map((name) => "User-agent: " + name + "\nDisallow: /\n").join("");

async function site(t, { robots = OPEN, child = 200, head = "", header = {} } = {}) {
  const pages = ["/", "/a/", "/b/", "/c/"];
  const server = createServer((request, reply) => {
    const base = "http://" + request.headers.host, path = request.url;
    const send = (status, body = "", more = {}) => reply.writeHead(status, { "content-type": "text/html", ...more }).end(body);
    const list = (...paths) => "<urlset>" + paths.map((one) => "<url><loc>" + base + one + "</loc></url>").join("") + "</urlset>";
    if (path === "/robots.txt") return send(200, robots + "Sitemap: " + base + "/sitemap.xml\n");
    if (path === "/sitemap.xml") return send(200, "<sitemapindex><sitemap><loc>" + base + "/one.xml</loc></sitemap><sitemap><loc>" + base + "/two.xml</loc></sitemap></sitemapindex>");
    if (path === "/one.xml") return send(200, list("/", "/a/"));
    if (path === "/two.xml") return send(child, child === 200 ? list("/b/", "/c/") : "");
    if (path === "/es") return send(301, "", { location: "/es/" });
    if (path === "/index.html") return send(301, "", { location: "/" });
    if (!pages.includes(path)) return send(404);
    const links = pages.map((one) => '<a href="' + one + '">' + one + "</a>").join("");
    send(200, '<html lang="en"><head><title>T</title><link href="' + base + path + '" rel="canonical">' + (path === "/c/" ? head : "") + "</head><body><h1>H</h1><p>" + words + "</p>" + links + "</body></html>", path === "/c/" ? header : {});
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  t.after(() => server.close());
  return "127.0.0.1:" + server.address().port;
}

const run = (script, args) => new Promise((done) => {
  const child = spawn(process.execPath, [join(WEB, "scripts", script), ...args], { cwd: WEB });
  let out = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (text) => { out += text; });
  child.on("close", (code) => done({ code, out }));
});
async function crawl(host, ...args) {
  const out = join(folder({}), "crawl.json");
  const answer = await run("seo-crawl.ts", ["--scheme", "http", "--hosts", host, "--rate", "1000", "--out", out, ...args]);
  return { ...answer, found: answer.code === 2 ? null : JSON.parse(readFileSync(out, "utf8")) };
}
const look = (host, ...args) => run("check-live-indexing.ts", ["--host", "http://" + host, ...args]);

test("a whole crawl of a healthy site passes and says what it did not check", async (t) => {
  const answer = await crawl(await site(t));
  assert.equal(answer.code, 0, answer.out);
  assert.match(answer.out, /workers\.dev NOT CHECKED/);
  assert.match(answer.found.preview_hosts, /^not checked/);
});

test("a sitemap part that cannot be read is named, and no page is blamed for it", async (t) => {
  const host = await site(t, { child: 500 }), answer = await crawl(host);
  assert.equal(answer.code, 1);
  assert.deepEqual(answer.found.fails.map(({ check, detail }) => [check, detail]), [["sitemap", "http://" + host + "/two.xml answered 500, so its pages are not in this crawl"]]);
});

test("a crawl stopped by its limit fails as a sample and accuses no unread page", async (t) => {
  const answer = await crawl(await site(t), "--limit", "2");
  assert.equal(answer.code, 1);
  assert.deepEqual(answer.found.fails.map(({ check }) => check), ["partial"]);
  assert.match(answer.out, /stopped at --limit 2 with 2 known addresses unread/);
});

test("declined training crawlers pass only when the policy is given and carried out", async (t) => {
  const declined = await site(t, { robots: DECLINED + OPEN }), open = await site(t);
  assert.equal((await crawl(declined, "--training", "declined")).code, 0);
  assert.match((await crawl(declined)).out, /GPTBot is blocked\. When the owner refuses it, record that in crawlers in site\.config\.json, or pass --blocked GPTBot or --training declined/);
  assert.match((await crawl(open, "--training", "declined")).out, /GPTBot is allowed, and the owner's policy refuses it/);
  const searchClosed = await site(t, { robots: "User-agent: Googlebot\nDisallow: /\n" + DECLINED + OPEN });
  assert.match((await crawl(searchClosed, "--training", "declined")).out, /Googlebot is blocked/);
});

test("the crawl reads the crawler policy of the site's own config", async (t) => {
  const config = JSON.parse(readFileSync(join(WEB, "tests/kit/site.config.json"), "utf8")), before = process.env.SITE_CONFIG_FILE;
  t.after(() => { if (before === undefined) delete process.env.SITE_CONFIG_FILE; else process.env.SITE_CONFIG_FILE = before; });
  const under = (crawlers) => { process.env.SITE_CONFIG_FILE = join(folder({ "site.config.json": JSON.stringify({ ...config, crawlers }) }), "site.config.json"); };
  const declined = await site(t, { robots: DECLINED + OPEN }), open = await site(t);
  const searchClosed = await site(t, { robots: "User-agent: Googlebot\nDisallow: /\n" + DECLINED + OPEN });
  under({ training: "declined", blocked: [] });
  assert.equal((await crawl(declined)).code, 0);
  assert.match((await crawl(open)).out, /GPTBot is allowed, and the owner's policy refuses it/);
  assert.match((await crawl(searchClosed)).out, /Googlebot is blocked/);
  under({ training: "", blocked: ["Bingbot"] });
  const refused = await crawl(declined);
  assert.equal(refused.code, 2);
  assert.match(refused.out, /Bingbot, which is a search crawler/);
});

test("the preview address is asked only for the account that was named", async (t) => {
  const watch = join(folder({ "watch.mjs": 'const real = globalThis.fetch; globalThis.fetch = async (url, options) => { if (!/workers[.]dev/.test(url)) return real(url, options); console.log("asked " + url); return new Response("", { status: 404 }); };' }), "watch.mjs");
  const host = await site(t), before = process.env.NODE_OPTIONS;
  process.env.NODE_OPTIONS = "--import=" + watch;
  t.after(() => { if (before === undefined) delete process.env.NODE_OPTIONS; else process.env.NODE_OPTIONS = before; });
  assert.doesNotMatch((await crawl(host)).out, /asked/);
  const named = await crawl(host, "--workers-dev", "studio");
  assert.match(named.out, /asked https:\/\/[\w-]+\.studio\.workers\.dev\//);
  assert.doesNotMatch(named.out, /NOT CHECKED/);
});

test("crawl options that cannot be meant are refused", async () => {
  for (const args of [["--rate", "0"], ["--limit", "all"], ["--training", "no"], ["--blocked", "Gogglebot"], ["--wat"]]) assert.equal((await run("seo-crawl.ts", args)).code, 2, args.join(" "));
});

test("the live check reads every page it names and refuses a sample size that takes none", async (t) => {
  const host = await site(t), all = await look(host, "--every", "1");
  assert.equal(all.code, 0, all.out);
  assert.match(all.out, /4 of 4 sitemap URLs checked, 0 problems/);
  for (const every of ["all", "0", "-1", "1.5", ""]) assert.equal((await look(host, "--every=" + every)).code, 2, every);
});

test("the live check finds a page closed to search however it is written", async (t) => {
  for (const closed of [{ head: '<meta content="noindex" name="robots">' }, { head: "<META NAME='googlebot' CONTENT='none'>" }, { header: { "x-robots-tag": "none" } }]) {
    const answer = await look(await site(t, closed), "--every", "1");
    assert.equal(answer.code, 1, JSON.stringify(closed));
    assert.match(answer.out, /\/c\/: (?:robots meta|X-Robots-Tag)/);
  }
});

test("the live check names an unread sitemap part and a host that is down", async (t) => {
  const broken = await look(await site(t, { child: 503 }), "--every", "1");
  assert.equal(broken.code, 1);
  assert.match(broken.out, /two\.xml: status 503, so its pages were not checked/);
  const down = await look("127.0.0.1:1");
  assert.equal(down.code, 1);
  assert.match(down.out, /stopped before it finished: .*ECONNREFUSED/);
});
