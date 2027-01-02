import test from "node:test";
import assert from "node:assert/strict";
import { execFile, execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { certifier, source } from "./seo-bundles.mjs";
import { put, sha, TOOL } from "./seo-ladder-fixture.mjs";

const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const VERIFY = `#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const sha = (data) => createHash("sha256").update(data).digest("hex"), git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
if (process.env.BROKEN) process.exit(1);
const now = new Date(), day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
const origin = process.env.ORIGIN, words = readFileSync("content/plan.md", "utf8");
const html = (path, text) => '<!doctype html><meta name="viewport" content="width=device-width"><title>Plan</title><link rel="canonical" href="' + origin + path + '"><main><h1>Plan</h1><p>' + text + " " + "Water on Monday. ".repeat(30) + '</p><a href="/">Home</a> <a href="/plan/">Plan</a></main>';
const built = { "index.html": html("/", "Home."), "plan/index.html": html("/plan/", words) };
mkdirSync("dist/plan", { recursive: true });
for (const [name, text] of Object.entries(built)) writeFileSync("dist/" + name, text);
const files = Object.entries(built).map(([path, text]) => ({ path, sha256: sha(text) }));
const page = (url, file, via, depth) => ({ url, file, hidden: false, language: "en", canonicals: [url], alternates: [], links: ["/", "/plan/"], via, depth, blocked: [], data: { unread: 0, nodes: [], claims: [], refs: [] } });
const output = sha(files.map((f) => f.path + "\\0" + f.sha256 + "\\n").join(""));
mkdirSync("seo/public-pages", { recursive: true });
const write = (name, value) => writeFileSync("seo/public-pages/" + name, JSON.stringify(value));
write("policy.json", { origin, home: "/", day, hidden: {}, services: [], published: [], retired: [], articles: [], feeds: [], required: {} });
write("release.json", { build: { commit: git("rev-parse", "HEAD"), dirty: git("status", "--porcelain", "--", "content") !== "", output, prefix: "", files }, unread: [], pages: [page("/", "index.html", null, 0), page("/plan/", "plan/index.html", "/", 1)], sitemap: [{ url: "/", date: day }, { url: "/plan/", date: day }], feeds: [], llms: [] });
execFileSync(process.execPath, [process.env.CERTIFY, "issue", "--kind", "public-pages", "--bundle", "seo/public-pages", "--site", "127.0.0.1", "--run", "one"]);
if (process.env.EDITED) writeFileSync("content/plan.md", process.env.EDITED);
`;

const project = (root, origin) => {
  put(join(root, "bin/verify.mjs"), VERIFY);
  put(join(root, "bin/bun"), `#!/bin/sh\nexec "${process.execPath}" "${join(root, "bin/verify.mjs")}"\n`);
  chmodSync(join(root, "bin/bun"), 0o755);
  put(join(root, "scripts/check-staged.ts"), "process.exit(0);\n");
  put(join(root, ".gitignore"), "bin\ndist\nseo\n.logs\n");
  put(join(root, "content/plan.md"), "First words.\n");
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", ...args], { cwd: root, encoding: "utf8" }).trim();
  git("init", "-q");
  return { git, env: { ...process.env, PATH: join(root, "bin") + delimiter + process.env.PATH, ORIGIN: origin, CERTIFY: join(source, "certify.mjs") } };
};

test("a page settles after the commit, when the build itself stayed the same", (t) => {
  const root = mkdtempSync(join(tmpdir(), "seo-settle-"));
  t.after(() => rmSync(root, { recursive: true }));
  const { env, git } = project(root, "http://127.0.0.1:9");
  const tool = (name, step, ...args) => spawnSync(process.execPath, [TOOL, step, "--page", join(root, "seo/lifecycle", name), "--site", root, ...args], { cwd: root, env, encoding: "utf8" });
  const settled = (name) => JSON.parse(readFileSync(join(root, "seo/lifecycle", name, "lifecycle.json"), "utf8")).rungs.find(({ rung }) => rung === "settled").state;
  for (const name of ["plan", "other"]) tool(name, "start", "--url", "http://127.0.0.1:9/plan/", "--source", "content/plan.md", "--by", "ana", "--skip", "answered=no prompt");
  git("add", "content", "scripts", ".gitignore");
  for (const name of ["plan", "other"]) assert.equal(tool(name, "staged").status, 0);
  git("commit", "-qm", "one", "--", "scripts", ".gitignore");
  assert.match(tool("plan", "settled").stdout, /OPEN settled: the build holds changes nobody committed/);
  git("commit", "-qm", "two");
  const clean = tool("plan", "settled");
  assert.equal(clean.status, 0, clean.stdout + clean.stderr);
  assert.equal(tool("other", "settled").status, 0);
  git("commit", "-qm", "the records", "--allow-empty");
  const later = tool("plan", "settled");
  assert.equal(later.status, 0, later.stdout + later.stderr);
  const check = certifier()("check", "--kind", "lifecycle", "--bundle", join(root, "seo/lifecycle/other"), "--site", "127.0.0.1");
  assert.equal(check.status, 0, check.stderr);
  tool("other", "report");
  assert.equal(settled("other"), "done");
  const kept = join(root, "seo/lifecycle/builds", JSON.parse(readFileSync(join(root, "seo/lifecycle/plan/settled.json"), "utf8")).build, "certificate.json");
  put(kept, { ...JSON.parse(readFileSync(kept, "utf8")), checker: {} });
  assert.equal(tool("plan", "settled").status, 0, "a stale copy is replaced");
  put(join(root, "content/notes.md"), "Not in the build.\n");
  assert.match(tool("plan", "settled").stdout, /OPEN settled: the build holds changes nobody committed/);
  tool("other", "report");
  assert.equal(settled("other"), "done");
});

test("words typed while verify runs are never settled", (t) => {
  const root = mkdtempSync(join(tmpdir(), "seo-edited-")), page = join(root, "seo/lifecycle/plan");
  t.after(() => rmSync(root, { recursive: true }));
  const { env, git } = project(root, "http://127.0.0.1:9");
  const tool = (step, more = {}, ...args) => spawnSync(process.execPath, [TOOL, step, "--page", page, "--site", root, ...args], { cwd: root, env: { ...env, ...more }, encoding: "utf8" });
  tool("start", {}, "--url", "http://127.0.0.1:9/plan/", "--source", "content/plan.md", "--by", "ana", "--skip", "answered=no prompt");
  git("add", "content", "scripts", ".gitignore");
  assert.equal(tool("staged").status, 0);
  git("commit", "-qm", "one");
  const edited = tool("settled", { EDITED: "Words nobody built.\n" });
  assert.equal(edited.status, 2, edited.stdout + edited.stderr);
  assert.match(edited.stderr, /a source changed while verify ran/);
  assert.equal(existsSync(join(page, "settled.json")), false, "no record of a build of other words");
});

test("one page climbs from its first draft to the index job, and a new text starts again", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "seo-journey-")), served = { html: "" };
  const server = createServer((request, response) => {
    const origin = `http://${request.headers.host}`;
    for (const name of ["content-security-policy", "x-content-type-options", "referrer-policy", "permissions-policy"]) response.setHeader(name, "x");
    if (request.url === "/robots.txt") return response.end(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
    if (request.url === "/sitemap.xml") return response.end(`<urlset><url><loc>${origin}/plan/</loc></url></urlset>`);
    if (request.url !== "/plan/") { response.statusCode = 404; return response.end("none"); }
    response.setHeader("content-type", "text/html");
    response.end(served.html);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  t.after(() => { server.close(); rmSync(root, { recursive: true }); });
  const origin = `http://127.0.0.1:${server.address().port}`, url = `${origin}/plan/`, record = join(root, "seo/lifecycle/plan");
  const { env, git } = project(root, origin);
  const tool = (step, ...args) => new Promise((done) => execFile(process.execPath, [TOOL, step, "--page", record, "--site", root, ...args], { cwd: root, env: { ...env, ...(served.broken ? { BROKEN: "1" } : {}) }, encoding: "utf8" }, (error, stdout, stderr) => done({ code: error ? error.code : 0, out: stdout + stderr })));
  const report = () => JSON.parse(readFileSync(join(record, "lifecycle.json"), "utf8"));
  const passes = async (rung, ...step) => { const answer = await tool(...step); assert.equal(answer.code, 0, answer.out); assert.equal(report().reached, rung, answer.out); return answer.out; };
  const fails = async (pattern, ...step) => { const answer = await tool(...step); assert.equal(answer.code, 1, answer.out); assert.match(answer.out, pattern); };

  assert.match((await tool("start", "--url", url, "--source", "content/plan.md", "--by", "ana")).out, /name the prompts/);
  assert.match((await tool("start", "--url", url, "--source", "content/plan.md", "--by", "ana", "--skip", "deployed=no host", "--prompt", "x")).out, /must be submitted, indexed or answered/);
  await passes(null, "start", "--url", url, "--source", "content/plan.md", "--by", "ana", "--skip", "answered=a page for people who have the app", "--skip", "indexed=no Search Console access");
  git("add", "content", "scripts", ".gitignore");
  await passes("staged", "staged");
  git("commit", "-qm", "one");
  served.broken = true;
  await fails(/OPEN settled: the last run failed/, "settled");
  served.broken = false;
  await passes("settled", "settled");

  if (existsSync(chrome)) await tool("look");
  else t.diagnostic("no Chrome here, so the record of the pictures is made up");
  if (!existsSync(chrome)) put(join(record, "look.json"), { version: 1, at: new Date().toISOString(), ok: true, folder: "x", pages: [{ path: "/plan/", built: sha(readFileSync(join(root, "dist/plan/index.html"))) }], pictures: [{ name: "x.png", sha256: sha("x") }], faults: [] });
  assert.equal(report().reached, "settled");
  await passes("seen", "seen", "--by", "ana");

  const commit = git("rev-parse", "HEAD"), deploy = (...more) => ["deployed", "--deployment", "https://dash.example/builds/1", "--commit", commit, "--on", new Date().toISOString(), ...more];
  const first = readFileSync(join(root, "dist/plan/index.html"), "utf8");
  served.html = first;
  await fails(/OPEN deployed: the owner had not said yes/, ...deploy());
  await tool("yes", "--act", "release", "--by", "owner");
  served.html = first.replace("First words", "Older words");
  await fails(/OPEN deployed: the host does not serve this text[\s\S]*does not read as/, ...deploy());
  served.html = first;
  await passes("deployed", ...deploy());

  const log = join(root, "seo/indexnow.json");
  put(log, { sent: {}, waiting: {} });
  await fails(/OPEN submitted: nobody recorded this step/, "submitted");
  await tool("yes", "--act", "submit", "--by", "owner");
  put(log, { sent: { [url]: { version: "x", at: new Date().toISOString(), endpoint: "https://api.indexnow.org/indexnow", status: 200 } }, waiting: {} });
  assert.match(await passes("submitted", "submitted"), /left indexed: out of scope, no Search Console access/);
  assert.equal((await tool("report", "--need", "submitted")).code, 0);
  assert.equal((await tool("report", "--need", "indexed")).code, 1);
  const certified = () => certifier()("check", "--kind", "lifecycle", "--bundle", record, "--site", "127.0.0.1").status;
  assert.equal(certified(), 0);

  writeFileSync(join(root, "content/plan.md"), "Second words.\n");
  assert.equal(certified(), 1);
  assert.match((await tool("staged")).out, /staged, so the check would look at nothing/);
  await fails(/OPEN settled: the build holds changes nobody committed/, "settled");
  assert.equal(report().reached, null);
  await tool("report");
  assert.equal(report().rungs.find(({ rung }) => rung === "submitted").state, "open");
});
