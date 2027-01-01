import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/verify-live.mjs");

const run = (args) =>
  new Promise((resolve) => {
    execFile(process.execPath, args, { encoding: "utf8" }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, out: stdout + stderr }));
  });

const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "verify-live-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

const pageOf = (site, canonical) => `<title>Page</title>${site.meta ?? ""}${site.link ?? `<link rel="canonical" href="${canonical}">`}${site.heading ?? "<h1>Page</h1>"}<p>${site.text ?? `Fresh words &amp; more. ${"Plain text. ".repeat(40)}`}</p>`;

const managed = `User-agent: *\nContent-Signal: search=yes,ai-train=no\nAllow: /\n${["Amazonbot", "Applebot-Extended", "Bytespider", "CCBot", "ClaudeBot", "Google-Extended", "GPTBot", "meta-externalagent"].map((name) => `\nUser-agent: ${name}\nDisallow: /\n`).join("")}`;

test("verify-live", async (t) => {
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
    ["catches a security header that was not deployed", { bare: true }, [], 1, /has no Content-Security-Policy header/],
    ["accepts another address that redirects in one step", { twin: [301, ""] }, ["--also", "TWIN"], 0, /1 other addresses/],
    ["catches another address that answers itself", {}, ["--also", "TWIN"], 1, /answered 200, wanted one 301 or 308/],
    ["catches a temporary redirect", { twin: [302, ""] }, ["--also", "TWIN"], 1, /answered 302, wanted one 301/],
    ["catches a redirect to the wrong page", { twin: [301, "/b"] }, ["--also", "TWIN"], 1, /wanted .*\/a in one step/],
    ["accepts a retired URL that leads to its new page", { moves: { "/old": "/b", "/gone": "nobody read it" } }, ["--moved", "FILE"], 0, /2 retired URLs/],
    ["catches a retired URL that leads to a missing page", { moves: { "/old": "merged into /later" } }, ["--moved", "FILE"], 1, /moved to .*\/later, which answers 404/],
    ["catches a sample size that is not a number", {}, ["--path", "/a", "--every", "all"], 2, /--every all is not a whole number of 1 or more/],
    ["catches a sample size of zero", {}, ["--path", "/a", "--every", "0"], 2, /--every 0 is not a whole number/],
    ["catches an empty sample beside a changed page", { empty: true }, ["--path", "/a"], 1, /0 pages to check in the sitemap sample/],
    ["samples this site's own pages when the sitemap starts with another host", { sitemap: (origin) => ["https://other.test/x", `${origin}/a`, `${origin}/b`] }, ["--path", "/b", "--every", "15"], 1, /lists another host[\s\S]*on 2 pages of 3/],
    ["catches a changed page that is not HTML", { type: "text/plain", text: "Nothing" }, ["--expect", "/a=Fresh words"], 1, /a: answered text\/plain, so no page check ran/],
    ["catches a sampled page that is not HTML", { type: "application/pdf" }, [], 1, /b: answered application\/pdf, so no page check ran/],
    ["finds the new sentence in a text file named on purpose", { files: { "/llms.txt": ["text/plain", "Lamp is free for ten rooms"] } }, ["--path", "/a", "--file", "/llms.txt", "--expect", "/llms.txt=free for ten"], 0, /1 files/],
    ["catches a text file without the new sentence", { files: { "/llms.txt": ["text/plain", "Lamp"] } }, ["--path", "/a", "--file", "/llms.txt", "--expect", "/llms.txt=free for ten"], 1, /llms.txt: the live page does not say "free for ten"/],
    ["catches a sentence it cannot look for in a PDF", { files: { "/guide.pdf": ["application/pdf", "free for ten"] } }, ["--path", "/a", "--file", "/guide.pdf", "--expect", "/guide.pdf=free for ten"], 1, /application\/pdf, which this script cannot search/],
    ["catches a new sentence that only a comment holds", { meta: "<!-- <p>Tomorrow</p> -->" }, ["--expect", "/a=Tomorrow"], 1, /does not say "Tomorrow"/],
    ["catches a heading that only a script holds", { heading: "<script>const a = '<h1>Page</h1>'</script>" }, [], 1, /0 h1 tags/],
    ["catches a canonical without an address", { link: '<link rel="canonical">' }, [], 1, /canonical has no address/],
    ["refuses an expected sentence that is empty", {}, ["--expect", "/a="], 2, /--expect "\/a=" must be/],
    ["refuses an expected sentence without a path", {}, ["--expect", "Fresh words"], 2, /--expect "Fresh words" must be/],
    ["refuses a changed page on another site", {}, ["--path", "https://other.test/a"], 2, /is not an address on/],
    ["catches a move it cannot read", { moves: { "/old": "merged into /b on 3 May" }, forgot: true }, ["--moved", "FILE"], 1, /old: its note "merged into \/b on 3 May" cannot be read/],
    ["catches a move that names no address", { moves: { "/old": "merged into the sleep guide" }, forgot: true }, ["--moved", "FILE"], 1, /cannot be read/],
    ["catches a retired URL without a reason", { moves: { "/old": "" } }, ["--moved", "FILE"], 1, /old: has no new address and no reason/],
    ["catches a retired URL that answers a server error", { moves: { "/old": "nobody read it" }, missing: 500 }, ["--moved", "FILE"], 1, /old: is retired and answered 500, wanted 404 or 410/],
    ["catches an empty record of retired URLs", { moves: {} }, ["--moved", "FILE"], 1, /holds 0 retired URLs/],
    ["catches a record of retired URLs that is not there", {}, ["--moved", "FILE"], 1, /retired-urls.json: cannot be read: ENOENT/],
    ["catches a record of retired URLs that is a list", { moves: ["/old"] }, ["--moved", "FILE"], 1, /must be one object/],
    ["refuses a run that names no changed page", {}, ["PLAIN"], 2, /names no changed page[\s\S]*--crawl-only/],
    ["counts the pages that had no new sentence", {}, ["--path", "/a", "--expect", "/b=Fresh words"], 0, /2 changed[\s\S]*1 new sentences found/],
    ["catches Googlebot blocked from the changed page alone", { robots: "User-agent: Googlebot\nDisallow: /a\n\nUser-agent: *\nAllow: /\n" }, ["--path", "/a"], 1, /blocks Googlebot from 1 of 3 checked addresses, first \S+\/a\./],
    ["catches a page blocked by a pattern", { robots: "User-agent: *\nDisallow: /*a$\n" }, ["--path", "/a"], 1, /blocks Googlebot from 1 of 3/],
    ["accepts a page that a longer rule opens", { robots: "User-agent: *\nDisallow: /\nAllow: /$\nAllow: /a\nAllow: /b\n" }, ["--path", "/a"], 0, /live ok/],
    ["catches a crawler that the owner blocks and robots.txt lets in", {}, ["--blocked", "GPTBot"], 1, /GPTBot may fetch 3 of 3 checked addresses/],
    ["accepts search kept and training declined", { robots: managed }, ["--training", "declined"], 0, /8 training crawlers refused in robots.txt[\s\S]*Bing[\s\S]*not refused[\s\S]*live ok/],
    ["accepts Bing's training token", { robots: `${managed}\nUser-agent: __usage_ai-training\nDisallow: /\n` }, ["--training", "declined"], 0, /8 training crawlers refused in robots.txt\n/],
    ["catches training declined in words only", {}, ["--training", "declined"], 1, /Google-Extended may fetch/],
    ["catches Googlebot refused in place of Google-Extended", { robots: managed.replace("User-agent: Google-Extended", "User-agent: Googlebot") }, ["--training", "declined"], 1, /blocks Googlebot[\s\S]*Google-Extended may fetch/],
    ["refuses a training choice it does not know", {}, ["--training", "no"], 2, /--training no must be declined/],
    ["says what a crawler's name from here does not prove", {}, ["--path", "/a"], 0, /not proof of what the real Googlebot gets[\s\S]*edge UNKNOWN/],
    ["catches an edge that refuses Googlebot by name", { refuses: /Googlebot/ }, ["--path", "/a"], 1, /as Googlebot: answered 403 for 2 of 2 addresses/],
    ["catches an edge that refuses an assistant by name", { refuses: /OAI-SearchBot/ }, ["--path", "/a"], 1, /as OAI-SearchBot: answered 403 for 2 of 2/],
    ["expects no answer for a crawler the owner refuses", { refuses: /GPTBot|ClaudeBot|CCBot/, robots: managed }, ["--path", "/a", "--training", "declined"], 0, /live ok/],
    ["accepts a refusal when the real crawler was seen at the edge, and says who said so", { refuses: /Googlebot/ }, ["--path", "/a", "--edge-read", "Googlebot"], 0, /answered 403[\s\S]*declared by you with --edge-read and not checked here/],
    ["refuses an edge reading for a crawler it does not ask as", {}, ["--path", "/a", "--edge-read", "Foo"], 2, /--edge-read Foo/],
    ["catches other rules in the robots.txt Googlebot gets", { robotsFor: [/Googlebot/, "User-agent: *\nDisallow: /\n"] }, ["--path", "/a"], 1, /as Googlebot: its robots.txt blocks it from 3 addresses that the plain copy allows/],
    ["catches a page hidden from Googlebot alone", { hidesFrom: /Googlebot/ }, ["--path", "/a"], 1, /\/a as Googlebot: noindex in the X-Robots-Tag header/],
    ["sends a crawler's name to no other address", { twin: [301, ""] }, ["--path", "/a", "--also", "TWIN"], 0, /live ok/],
    ["catches a sitemap that is a web page", { files: { "/sitemap.xml": ["text/html", "<h1>Home</h1>"] } }, ["--path", "/a"], 1, /sitemap.xml: is not a sitemap this script can read/],
    ["catches an empty part of a sitemap index", { files: { "/sitemap.xml": ["text/xml", "<sitemapindex><sitemap><loc>ORIGIN/one.xml</loc></sitemap><sitemap><loc>ORIGIN/two.xml</loc></sitemap></sitemapindex>"], "/one.xml": ["text/xml", "<urlset><url><loc>ORIGIN/a</loc></url></urlset>"], "/two.xml": ["text/xml", "<urlset></urlset>"] } }, ["--path", "/a"], 1, /two.xml: lists 0 addresses/],
    ["catches a sitemap index that never reaches pages", { files: { "/sitemap.xml": ["text/xml", "<sitemapindex><sitemap><loc>ORIGIN/sitemap.xml</loc></sitemap></sitemapindex>"] } }, ["--path", "/a"], 1, /is an index inside more than 3 others, so its pages were not read/],
    ["accepts a live page that reads as its built file", { built: {} }, ["--same", "/a=BUILT"], 0, /1 changed/],
    ["accepts a built file that differs only in code and spacing", { built: { heading: "<script>1</script>\n<h1>Page</h1>" } }, ["--same", "/a=BUILT"], 0, /1 changed/],
    ["catches another build on the host", { built: { text: `Newer words. ${"Plain text. ".repeat(40)}` } }, ["--same", "/a=BUILT"], 1, /does not read as .*built\.html/],
    ["catches another description on the host", { built: { meta: '<meta name="description" content="New">' } }, ["--same", "/a=BUILT"], 1, /does not read as/],
    ["refuses a built file that is not there", {}, ["--same", "/a=gone.html"], 2, /--same cannot read gone.html: ENOENT/],
    ["refuses a built file without its page", {}, ["--same", "gone.html"], 2, /--same "gone.html" must be/],
    ["catches a retired URL with no redirect", { moves: { "/old": "/b" }, forgot: true }, ["--moved", "FILE"], 1, /old: answered 404, wanted one 301/],
  ];
  const visits = [];
  await Promise.all(cases.map(([name, site, args, code, pattern]) => t.test(name, async (t) => {
    const server = createServer((request, response) => {
      const origin = `http://${request.headers.host}`, caller = request.headers["user-agent"];
      visits.push([request.headers.host, caller]);
      if (site.refuses?.test(caller)) { response.writeHead(403); return response.end("blocked"); }
      if (site.hidesFrom?.test(caller)) response.setHeader("x-robots-tag", "noindex");
      if (site.twin && request.headers.host.startsWith("localhost")) { response.writeHead(site.twin[0], { location: `http://127.0.0.1:${server.address().port}${site.twin[1] || request.url}` }); return response.end(); }
      const target = site.forgot ? undefined : site.moves?.[request.url]?.match(/\/\S+$/)?.[0];
      if (target) { response.writeHead(301, { location: target }); return response.end(); }
      if (!site.bare) for (const name of ["content-security-policy", "x-content-type-options", "referrer-policy", "permissions-policy"]) response.setHeader(name, "x");
      if (site.files?.[request.url]) { const [type, text] = site.files[request.url]; response.setHeader("content-type", type); return response.end(text.replaceAll("ORIGIN", origin)); }
      if (request.url === "/robots.txt") return response.end(`${(site.robotsFor?.[0].test(caller) && site.robotsFor[1]) || (site.robots ?? "User-agent: *\nAllow: /\n")}\nSitemap: ${origin}/sitemap.xml\n`);
      if (request.url === "/sitemap.xml") return response.end(`<urlset>${site.empty ? "" : (site.sitemap?.(origin) ?? [`${origin}/a`, `${origin}/b`]).map((url) => `<url><loc>${url}</loc></url>`).join("")}</urlset>`);
      if (!["/a", "/b", "/hidden"].includes(request.url)) { response.statusCode = site.missing ?? 404; return response.end("none"); }
      response.setHeader("content-type", site.type ?? "text/html");
      if (site.header) response.setHeader("x-robots-tag", site.header);
      response.end(pageOf(site, `${origin}${site.canonical ?? request.url}`));
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => server.close());
    const moved = join(temp(t), "retired-urls.json");
    if (site.moves) writeFileSync(moved, JSON.stringify(site.moves));
    const built = join(temp(t), "built.html");
    if (site.built) writeFileSync(built, pageOf(site.built, "/a"));
    const filled = args.filter((arg) => arg !== "PLAIN").map((arg) => (arg === "TWIN" ? `http://localhost:${server.address().port}` : arg === "FILE" ? moved : arg.replace("BUILT", built)));
    const result = await run([script, `http://127.0.0.1:${server.address().port}`, ...(args.some((arg) => ["--path", "--expect", "--same", "PLAIN"].includes(arg)) ? [] : ["--crawl-only"]), ...(args.includes("--every") ? [] : ["--every", "1"]), ...filled]);
    assert.equal(result.code, code, result.out);
    assert.match(result.out, pattern);
  })));
  const plain = (caller) => caller.includes("site-verify/1.0");
  assert.ok(visits.some(([host, caller]) => host.startsWith("127.0.0.1") && !plain(caller)));
  assert.ok(visits.some(([host]) => host.startsWith("localhost")));
  assert.deepEqual(visits.filter(([host, caller]) => host.startsWith("localhost") && !plain(caller)), []);
});

test("--record keeps what the host answered, also when the run fails", async (t) => {
  const dir = temp(t), record = join(dir, "live.json"), built = join(dir, "built.html"), served = { text: undefined };
  const server = createServer((request, response) => {
    const origin = `http://${request.headers.host}`;
    for (const name of ["content-security-policy", "x-content-type-options", "referrer-policy", "permissions-policy"]) response.setHeader(name, "x");
    if (request.url === "/robots.txt") return response.end(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
    if (request.url === "/sitemap.xml") return response.end(`<urlset><url><loc>${origin}/a</loc></url></urlset>`);
    if (request.url !== "/a") { response.statusCode = 404; return response.end("none"); }
    response.setHeader("content-type", "text/html");
    response.end(pageOf(served, `${origin}/a`));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const site = `http://127.0.0.1:${server.address().port}`, ask = () => run([script, site, "--same", `/a=${built}`, "--record", record]);
  writeFileSync(built, pageOf({}, "/a"));
  const sound = await ask();
  assert.equal(sound.code, 0, sound.out);
  const kept = JSON.parse(readFileSync(record, "utf8"));
  assert.deepEqual([kept.ok, kept.site, kept.problems], [true, site, []]);
  assert.deepEqual(kept.pages, [{ url: `${site}/a`, status: 200, problems: [], same: true, built: createHash("sha256").update(readFileSync(built)).digest("hex") }]);
  served.text = `Older words. ${"Plain text. ".repeat(40)}`;
  assert.equal((await ask()).code, 1);
  const failed = JSON.parse(readFileSync(record, "utf8"));
  assert.deepEqual([failed.ok, failed.pages[0].same], [false, false]);
});

test("a www address that fails is named, and one that does not exist is said to be absent", async (t) => {
  const dir = temp(t), fake = join(dir, "fake.mjs");
  writeFileSync(fake, `globalThis.fetch = async (address) => {
    const url = new URL(address), headers = { "content-security-policy": "x", "x-content-type-options": "x", "referrer-policy": "x", "permissions-policy": "x", "strict-transport-security": "x" };
    if (url.hostname === "www.example.test") throw Object.assign(new TypeError("fetch failed"), { cause: { code: process.env.WWW } });
    if (url.protocol === "http:") return new Response("", { status: 301, headers: { location: "https://example.test" + url.pathname } });
    if (url.pathname === "/robots.txt") return new Response("User-agent: *\\nAllow: /\\nSitemap: https://example.test/sitemap.xml");
    if (url.pathname === "/sitemap.xml") return new Response("<urlset><url><loc>https://example.test/a</loc></url></urlset>");
    if (url.pathname !== "/a") return new Response("none", { status: 404 });
    return new Response("<title>Page</title><link rel=canonical href=https://example.test/a><h1>Page</h1><p>" + "Plain text. ".repeat(40), { headers: { ...headers, "content-type": "text/html" } });
  };`);
  const ask = (code) => new Promise((resolve) => execFile(process.execPath, ["--import", fake, script, "https://example.test", "--path", "/a"], { encoding: "utf8", env: { ...process.env, WWW: code } }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, out: stdout + stderr })));
  const absent = await ask("ENOTFOUND"), broken = await ask("ETIMEDOUT");
  assert.equal(absent.code, 0, absent.out);
  assert.match(absent.out, /www.example.test does not exist/);
  assert.equal(broken.code, 1, broken.out);
  assert.match(broken.out, /https:\/\/www.example.test\/a: no answer \(ETIMEDOUT\)/);
});
