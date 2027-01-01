import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { certifier, change, source } from "./seo-bundles.mjs";
import { builtWorld, climb, COMMIT, put, sha, TOOL, upstream, URL_OF, writeBuild } from "./seo-ladder-fixture.mjs";

const certify = certifier(), cleaners = [], ready = {};
before(async () => {
  ready.root = mkdtempSync(join(tmpdir(), "seo-ladder-"));
  cleaners.push(() => rmSync(ready.root, { recursive: true }));
  ready.build = await upstream(ready.root, { after: (clean) => cleaners.push(clean) });
});
after(() => cleaners.forEach((clean) => clean()));

const judge = (bundle, ...more) => {
  const answer = spawnSync("python3", ["-I", "-B", join(source, "assurance/lifecycle.py"), bundle, "--as-of", "2026-12-26", "--site", "site.example", ...more], { encoding: "utf8" });
  return answer.stdout ? JSON.parse(answer.stdout) : { message: answer.stderr };
};
const scene = (t) => {
  const root = mkdtempSync(join(tmpdir(), "seo-ladder-"));
  t.after(() => rmSync(root, { recursive: true }));
  cpSync(ready.root, root, { recursive: true });
  const bundle = climb(root, ready.build);
  return {
    root, bundle, at: (name) => join(bundle, name),
    draft: () => judge(bundle, "--draft"),
    write: () => { const report = judge(bundle, "--draft"); put(join(bundle, "lifecycle.json"), report); return report; },
    check: () => judge(bundle),
    issue: () => certify("issue", "--kind", "lifecycle", "--bundle", bundle, "--site", "site.example", "--run", "one", "--as-of", "2026-12-26"),
    certified: () => certify("check", "--kind", "lifecycle", "--bundle", bundle),
  };
};
const whyOf = (report, rung) => report.rungs.find((one) => one.rung === rung);

test("a page whose seven records agree is certified up to answered, and explains itself", (t) => {
  const s = scene(t), report = s.write();
  assert.equal(report.reached, "answered", JSON.stringify(report));
  assert.ok(report.rungs.every(({ state }) => state === "done"));
  assert.deepEqual(report.rungs.map(({ basis }) => basis), ["simulated here", "simulated here", "judged here", ...Array(4).fill("observed outside")]);
  const issued = s.issue();
  assert.equal(issued.status, 0, issued.stderr);
  assert.equal(s.certified().status, 0);
  assert.match(certify("explain", "--bundle", s.bundle).stdout, /Highest rung: answered, read on 2026-12-20\. Open: none\.[\s\S]*Not claimed: that the page is live or indexed now/);
});

const json = (name, edit) => (s) => change(s.at(name), edit);
const files = (edit) => (s) => {
  const html = "<title>Basil</title><p>Water it when dry.</p>", world = builtWorld(html, edit);
  writeBuild(join(s.root, "site/seo/lifecycle/builds"), world);
  change(s.at("settled.json"), (one) => { one.output = world.release.build.output; one.commit = world.release.build.commit; });
};
const gone = (name) => (s) => rmSync(s.at(name));
const mine = (edit) => json("live.json", (live) => { edit(live.pages[0], live); });
const faults = {
  "the article changed": [null, "staged", "other-text", (s) => writeFileSync(join(s.root, "site/content/basil.md"), readFileSync(join(s.root, "site/content/basil.md"), "utf8").replace("bright sill", "dark sill"))],
  "the staged check failed": [null, "staged", "did-not-pass", json("staged.json", (one) => { one.code = 1; })],
  "nobody ran the staged check": [null, "staged", "no-record", gone("staged.json")],
  "verify failed": ["staged", "settled", "did-not-pass", json("settled.json", (one) => { one.code = 1; })],
  "the build came from a dirty tree": ["staged", "settled", "uncommitted", files((w) => { w.release.build.dirty = true; })],
  "verify ran on another commit": ["staged", "settled", "other-build", json("settled.json", (one) => { one.commit = "b".repeat(40); })],
  "the article has no verdict": ["staged", "settled", "no-verdict", json("page.json", (one) => { one.article = null; })],
  "nobody looked at the page": ["settled", "seen", "no-record", gone("seen.json")],
  "the pictures were taken again after the look": ["settled", "seen", "no-record", json("look.json", (one) => { one.at = "2026-12-01T11:00:00Z"; })],
  "the live host was never read": ["seen", "deployed", "no-record", gone("live.json")],
  "a merge without a deployment": ["seen", "deployed", "no-record", gone("deployment.json")],
  "the deployment is a preview": ["seen", "deployed", "preview", json("deployment.json", (one) => { one.id = "https://dash.example/previews/7"; })],
  "another commit was deployed": ["seen", "deployed", "other-build", json("deployment.json", (one) => { one.commit = "b".repeat(40); })],
  "the host serves the previous text": ["seen", "deployed", "other-text", mine((one) => { one.same = false; })],
  "the live page was compared with another build": ["seen", "deployed", "other-build", mine((one) => { one.built = sha("other"); })],
  "a check of the live site failed": ["seen", "deployed", "did-not-pass", mine((_, live) => { live.ok = false; })],
  "the live check read another page": ["seen", "deployed", "other-address", mine((one) => { one.url = "https://site.example/"; })],
  "the live page was read before the deployment": ["seen", "deployed", "too-early", json("live.json", (one) => { one.at = "2026-12-02T08:00:00Z"; })],
  "the page went live before its planned date": ["seen", "deployed", "held-back", (s) => { change(s.at("deployment.json"), (one) => { one.at = "2026-11-30T08:00:00Z"; }); }],
  "the owner never said yes to this text": ["seen", "deployed", "no-yes", json("page.json", (one) => { one.authorised[0].source = sha("earlier"); })],
  "the owner said yes after the release": ["seen", "deployed", "no-yes", json("page.json", (one) => { one.authorised[0].on = "2026-12-03T08:00:00Z"; })],
  "the index job sent no address": ["deployed", "submitted", "no-record", json("submission.json", (one) => { one.sent = {}; })],
  "the address was refused and waits": ["deployed", "submitted", "still-waiting", json("submission.json", (one) => { one.waiting = { [URL_OF]: { version: "2", since: "2026-12-02T09:00:00Z", reason: "429" } }; })],
  "the submission is older than the deployment": ["deployed", "submitted", "too-early", json("submission.json", (one) => { one.sent[URL_OF].at = "2026-12-02T08:00:00Z"; })],
  "a redirect was taken for an acceptance": ["deployed", "submitted", "did-not-pass", json("submission.json", (one) => { one.sent[URL_OF].status = 304; })],
  "nobody allowed the submission": ["deployed", "submitted", "no-yes", json("page.json", (one) => { one.authorised.pop(); })],
  "Google last read the page before this text": ["submitted", "indexed", "too-early", json("index.json", (one) => { one.crawled = "2026-12-01T04:00:00Z"; })],
  "Google chose another address": ["submitted", "indexed", "other-address", json("index.json", (one) => { one.canonical = "https://site.example/"; })],
  "nobody read the index": ["submitted", "indexed", "no-record", gone("index.json")],
  "a prompt of the page was not asked": ["indexed", "answered", "not-asked", json("page.json", (one) => { one.prompts.push("Which pot is best for basil?"); })],
  "the prompts were asked too soon": ["indexed", "answered", "too-early", (s) => {
    change(s.at("deployment.json"), (one) => { one.at = "2026-12-08T08:00:00Z"; });
    change(s.at("live.json"), (one) => { one.at = "2026-12-08T09:00:00Z"; });
    change(s.at("submission.json"), (one) => { one.sent[URL_OF].at = "2026-12-08T09:00:00Z"; });
    change(s.at("index.json"), (one) => { one.crawled = "2026-12-09T09:00:00Z"; });
  }],
};
for (const [name, [reached, rung, why, harm]] of Object.entries(faults)) test("no advanced verdict: " + name, (t) => {
  const s = scene(t), before = s.write();
  assert.equal(before.reached, "answered");
  harm(s);
  const kept = s.check();
  assert.equal(kept.verdict, "rejected", JSON.stringify(kept));
  assert.match(kept.property, /^SEO-LIF-/);
  const now = s.write();
  assert.equal(now.reached, reached, JSON.stringify(now));
  assert.deepEqual([whyOf(now, rung).state, whyOf(now, rung).why], ["open", why]);
  const order = now.rungs.map((one) => one.rung);
  assert.ok(now.rungs.slice(order.indexOf(rung) + 1).every(({ state }) => state !== "done"));
  assert.equal(s.check().verdict, "accepted");
});

test("a held page stops before the pictures", (t) => {
  const s = scene(t);
  files((w) => {
    const drop = (list, key = (one) => one.url) => list.filter((one) => key(one) !== "/basil/");
    Object.assign(w.policy.articles[0], { released: false, recorded: "2026-12-11" });
    w.policy.articles[0].translations = null;
    w.policy.articles[1].translations = null;
    w.policy.retired = w.policy.retired.filter(({ to }) => to !== "/basil/").concat({ from: "/old/", to: "/es/calma/" });
    w.release.pages = drop(w.release.pages);
    w.release.pages.forEach((page) => { page.links = page.links.filter((to) => to !== "/basil/"); page.alternates = []; });
    w.release.pages[0].links.push("/thanks/", "/old/");
    w.release.sitemap = drop(w.release.sitemap);
    w.release.feeds[1].entries = [];
    w.release.llms = w.release.llms.filter((url) => url !== "/basil/");
    w.release.build.files = w.release.build.files.filter(({ path }) => path !== "basil/index.html");
  })(s);
  const report = s.write();
  assert.equal(report.reached, "settled", JSON.stringify(report));
  assert.deepEqual([whyOf(report, "seen").why, whyOf(report, "deployed").why, whyOf(report, "deployed").due], ["held-back", "held-back", "2026-12-01"]);
});

test("a rung nobody can reach is out of scope with its reason, and is never the highest rung", (t) => {
  const s = scene(t), skip = (rung, reason = "no Search Console access") => ({ rung, reason, by: "owner", on: "2026-12-01" });
  change(s.at("page.json"), (one) => { one.outOfScope = [skip("indexed"), skip("answered", "a page for app users only")]; one.prompts = []; });
  const report = s.write();
  assert.equal(report.reached, "submitted");
  assert.equal(whyOf(report, "indexed").state, "out-of-scope");
  assert.equal(report.citations, null);
  assert.equal(s.check().verdict, "accepted");
  change(s.at("lifecycle.json"), (one) => { one.reached = "indexed"; });
  assert.equal(s.check().property, "SEO-LIF-016");
  for (const wrong of [[skip("deployed"), skip("answered")], [skip("answered", " ")], []]) {
    change(s.at("page.json"), (one) => { one.outOfScope = wrong; });
    assert.equal(s.draft().property, "SEO-LIF-013", JSON.stringify(wrong));
  }
});

test("an open rung names its day, and answers are not citations", (t) => {
  const s = scene(t);
  const full = s.draft().citations;
  assert.ok(full.answers > 0 && full.cited <= full.answers);
  rmSync(s.at("index.json"));
  rmSync(s.at("answers.json"));
  const report = s.write();
  assert.deepEqual(report.rungs.slice(4).map(({ due }) => due), [null, "2026-12-09", "2026-12-16"]);
  change(s.at("lifecycle.json"), (one) => { one.rungs[5].due = "2027-02-01"; });
  assert.equal(s.check().verdict, "rejected");
});

test("links and index readings nobody could read stay unknown, and are never counted as missing", (t) => {
  const s = scene(t), audit = join(s.root, "answers-2026-12-20/answer-audit.json"), marks = (...values) => change(audit, (one) => { one.rows.filter(({ prompt }) => ["p01", "p02"].includes(prompt)).forEach((row, at) => { row.cited = values[at]; }); });
  const rows = JSON.parse(readFileSync(audit, "utf8")).rows.filter(({ prompt }) => ["p01", "p02"].includes(prompt));
  assert.equal(rows.length, 2);
  for (const [values, cited, unread] of [[["unknown", "unknown"], 0, 2], [["yes", "unknown"], 1, 1], [["no", "yes"], 1, 0]]) {
    marks(...values);
    assert.deepEqual(s.write().citations, { answers: 2, cited, unread });
    assert.equal(s.check().verdict, "accepted");
  }
  marks("unknown", "no");
  s.write();
  change(s.at("lifecycle.json"), (one) => { one.citations.unread = 0; });
  assert.equal(s.check().property, "SEO-LIF-016");
  change(join(s.root, "site/seo/index/2026-12/current.json"), (one) => { one.pages.readings.find(({ url }) => url === URL_OF).state = "not-read"; });
  assert.equal(whyOf(s.draft(), "indexed").why, "no-record");
});

test("a record may be up to the end of the next UTC day, and not a moment later", (t) => {
  const s = scene(t);
  const sent = (at) => change(s.at("submission.json"), (one) => { one.sent[URL_OF].at = at; });
  sent("2026-12-27T23:59:59Z");
  s.write();
  assert.equal(s.issue().status, 0);
  sent("2026-12-28T00:00:00Z");
  assert.equal(s.draft().property, "SEO-LIF-014");
});

test("the verdict is bound to its text, its yes and its site", (t) => {
  const s = scene(t);
  s.write();
  for (const edit of [(one) => { one.commit = "b".repeat(40); }, (one) => { one.authorised = []; }, (one) => { one.source = sha("x"); }, (one) => { one.citations.cited += 1; }]) {
    const kept = readFileSync(s.at("lifecycle.json"), "utf8");
    change(s.at("lifecycle.json"), edit);
    assert.equal(s.check().property, "SEO-LIF-016");
    writeFileSync(s.at("lifecycle.json"), kept);
  }
  change(s.at("deployment.json"), (one) => { one.at = "2027-06-01T08:00:00Z"; });
  assert.equal(s.draft().property, "SEO-LIF-014");
  assert.equal(s.issue().status, 1);
  const other = certify("issue", "--kind", "lifecycle", "--bundle", s.bundle, "--site", "rival.example", "--run", "one", "--as-of", "2026-12-26");
  assert.notEqual(other.status, 0);
});

test("a record under it that no longer holds takes the certificate with it", (t) => {
  const s = scene(t);
  s.write();
  assert.equal(s.issue().status, 0);
  for (const [path, property] of [["work/record.json", "SEO-LIF-005"], ["site/seo/index/2026-12/current.json", "SEO-LIF-011"], ["answers-2026-12-20/review.json", "SEO-LIF-012"], ["site/seo/schedules/2026-11-26-1/articles.json", "SEO-LIF-008"], [`site/seo/lifecycle/builds/${ready.build.output.slice(0, 12)}/release.json`, "SEO-LIF-004"]]) {
    const file = join(s.root, path), kept = readFileSync(file, "utf8");
    writeFileSync(file, kept + "\n\n{");
    const answer = s.certified();
    assert.notEqual(answer.status, 0, path);
    assert.match(answer.stderr, new RegExp(`FAIL ${property}`), path);
    writeFileSync(file, kept);
  }
  assert.equal(s.certified().status, 0);
  writeFileSync(join(s.root, "site/content/basil.md"), "Other words.\n");
  const stale = s.certified();
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /FAIL SEO-LIF-016\n.*a source changed/);
});

test("the checker runs on the Python that macOS ships", { skip: existsSync("/usr/bin/python3") ? false : "no /usr/bin/python3" }, (t) => {
  const s = scene(t), told = s.draft();
  const answer = spawnSync("/usr/bin/python3", ["-I", "-B", join(source, "assurance/lifecycle.py"), s.bundle, "--as-of", "2026-12-26", "--site", "site.example", "--draft"], { encoding: "utf8" });
  assert.deepEqual(JSON.parse(answer.stdout), told, answer.stderr);
});

test("a path that leaves the record too far is refused", (t) => {
  const s = scene(t);
  s.write();
  change(s.at("page.json"), (one) => { one.sources = ["../".repeat(9) + "etc/hosts"]; });
  const answer = s.issue();
  assert.equal(answer.status, 2);
  assert.match(answer.stderr, /at most eight folders up/);
});

test("the tool takes the verdict of an article and its planned date", (t) => {
  const s = scene(t), tool = (...args) => spawnSync(process.execPath, [TOOL, ...args, "--page", s.bundle, "--site", join(s.root, "site")], { encoding: "utf8" });
  change(s.at("page.json"), (one) => { one.article = null; one.schedule = null; });
  assert.match(tool("report").stdout, /OPEN settled: the article has no certified verdict/);
  assert.equal(tool("reviewed", "--article", join(s.root, "work")).status, 0);
  const planned = tool("planned", "--schedule", join(s.root, "site/seo/schedules/2026-11-26-1"));
  assert.match(planned.stdout, /highest rung answered[\s\S]*The site was cited in \d+ of the \d+ answers whose links could be read/, planned.stderr);
});

test("the tool refuses a step it cannot record honestly", (t) => {
  const s = scene(t), tool = (...args) => spawnSync(process.execPath, [TOOL, ...args, "--page", s.bundle, "--site", join(s.root, "site")], { encoding: "utf8" });
  const refused = (answer, pattern) => { assert.equal(answer.status, 2, answer.stdout + answer.stderr); assert.match(answer.stderr, pattern); };
  refused(tool("start", "--url", URL_OF, "--source", "content/basil.md", "--by", "ana"), /already has a page\.json/);
  refused(tool("deployed", "--deployment", "x", "--commit", "abc", "--on", "2026-12-02T08:00:00Z"), /full commit/);
  refused(tool("deployed", "--deployment", "x", "--commit", COMMIT, "--on", "2026-12-02T08:00:00Z"), /built\.html/);
  refused(tool("yes", "--act", "publish", "--by", "owner"), /release or submit/);
  refused(tool("indexed", "--readings", s.root, "--canonical", URL_OF), /no certificate\.json/);
  refused(tool("reviewed", "--article", s.root), /no certificate\.json/);
  refused(tool("climb"), /not a step[\s\S]*usage/);
  refused(tool("staged"), /staged, so the check would look at nothing/);
});
