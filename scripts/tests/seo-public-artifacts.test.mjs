import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { allCases, digestOf, FAULTS, planted, seal, sound } from "../../verification/seo/correspondence/public-pages-cases.mjs";
import { runWithInput } from "../with-input.mjs";
import { certifier, inFolder, source } from "./seo-bundles.mjs";

const root = join(import.meta.dirname, "../..");
const rules = join(root, "skills/growth/thulolab-website/assets/kit/scripts/lib/public-pages.ts");
const kernel = join(source, "assurance/kernel");
const cases = allCases();
const proved = runWithInput("python3", ["-I", join(root, "verification/seo/correspondence/decide-public-pages.py"), join(kernel, "runtime"), join(kernel, "public-pages")], cases.map((one) => JSON.stringify(one)).join("\n") + "\n");
const answers = proved.stdout.trim().split("\n").map((line) => JSON.parse(line));
const first = (judge, { policy, release }) => { const fault = judge(policy, release, digestOf(release.build.files))[0]; return fault ? [fault.rule, fault.at] : null; };
const same = (judge, i) => { try { return JSON.stringify(first(judge, cases[i])) === JSON.stringify(answers[i]); } catch { return false; } };
const unlike = (judge) => cases.findIndex((one, i) => !same(judge, i));
const names = [...new Set(Object.values(FAULTS).map(([rule]) => rule))].sort();

test("the kit and the shipped checker give one verdict on every release, and every rule is reached", async () => {
  assert.equal(proved.status, 0, proved.stderr);
  assert.equal(answers.length, cases.length);
  const { judge } = await import(pathToFileURL(rules).href), at = unlike(judge);
  assert.equal(at, -1, at === -1 ? "" : JSON.stringify({ ...cases[at], kit: first(judge, cases[at]), proved: answers[at] }));
  assert.equal(names.length, 22);
  assert.deepEqual([...new Set(answers.map((one) => one?.[0] ?? "Accepted"))].sort(), ["Accepted", ...names].sort());
});

test("each named fault breaks the rule it is named for", async () => {
  const { judge } = await import(pathToFileURL(rules).href);
  for (const [name, [rule]] of Object.entries(FAULTS)) assert.equal(first(judge, planted(name))?.[0], rule, name);
});

const faults = {
  "the digest is not compared": ["r.build.commit !== null && r.build.output === counted", "r.build.commit !== null"],
  "an unread list passes": ["r.unread.length ? [", "false ? ["],
  "a page twice passes": ["rises(w.r.pages[i - 1]?.url, page.url) && ", ""],
  "a page of no file passes": [" && files.has(page.file)", ""],
  "a blank reason counts": ["w.p.hidden[url]?.trim()", "w.p.hidden[url]"],
  "a waiting page may be built": ['w.held.has(url) ? "is built before', 'false ? "is built before'],
  "a released page may be missing": ["!released || w.at.has(url)", "true"],
  "a retired page may stay": ["if (w.served.has(from))", "if (false)"],
  "a redirect may lead to a hidden page": ["to === null || isOpen(w, to)", "to === null || w.served.has(to)"],
  "an address may be retired twice": ["!rises(w.p.retired[i - 1]?.from, from)", "false"],
  "a published page may go": ["w.served.has(url) || w.moved.has(url) || (w.held.has(url) && !w.live.has(url))", "true"],
  "a live page may wait again": [" && !w.live.has(url)", ""],
  "a page is live a day late": ["a.recorded <= p.day", "a.recorded < p.day"],
  "two canonicals pass": ["canonicals.length === 1 && ", ""],
  "a hidden page may name a lost canonical": ["to !== url && !w.open.has(to)", "false"],
  "a page may leave itself out": ["!page.alternates.some((a) => a.language === page.language && a.url === page.url)", "false"],
  "a language may come twice": ["!rises(page.alternates[i - 1]?.language, language)", "false"],
  "a language link may lead to a hidden page": ["if (!w.open.has(url)) return \"its \"", "if (!w.at.has(url)) return \"its \""],
  "the wrong language passes": ["language !== EVERYONE && ", "false && "],
  "a one-way link passes": ["!same(w.at.get(url)?.alternates ?? [], page.alternates)", "false"],
  "another article passes as the translation": ["other !== url && !translations.includes(other)", "false"],
  "a declared translation needs no link": ["w.open.has(other) && !linked.has(other)", "false"],
  "a blocked page passes": ["blocked.length ?", "false ?"],
  "a hidden page may be in the sitemap": ["if (!isOpen(w, url)) return [url, \"is in the sitemap", "if (!w.served.has(url)) return [url, \"is in the sitemap"],
  "a day that does not exist passes": ["new Date(at).toISOString().startsWith(text)", "true"],
  "the day after tomorrow passes": ["dayOf(w.p.day)! + 1", "dayOf(w.p.day)! + 2"],
  "a page may miss the sitemap": ["w.listed.has(url) ? null", "true ? null"],
  "a feed may repeat a story": ["!rises(entries[i - 1], url) || ", ""],
  "a feed may miss a story": ["if (misses.length)", "if (false)"],
  "a feed may hold another page": ["return extra.length ?", "return false ?"],
  "llms.txt may name a hidden page": ["isOpen(w, url) ? null : [\"/llms.txt\"", "w.served.has(url) ? null : [\"/llms.txt\""],
  "a dead link passes": ["return dead.length ?", "return false ?"],
  "an unread block passes": ["if (unread)", "if (false)"],
  "a missing field passes": ["if (lost.length)", "if (false)"],
  "a false value passes": ["!shows.includes(says)", "false"],
  "a path may pass a hidden page": ["from && !from.hidden", "from"],
  "a path needs no link": [" && from.links.includes(url)", ""],
  "a path may go round": [" && (from.depth ?? -1) < depth", ""],
};
for (const [name, [find, replace]] of Object.entries(faults)) {
  test("planted fault: " + name, async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "seo-public-")), text = readFileSync(rules, "utf8"), path = join(dir, "public-pages.ts");
    t.after(() => rmSync(dir, { recursive: true }));
    assert.equal(text.split(find).length, 2, "the planted fault must fit exactly one place");
    writeFileSync(path, text.replace(find, () => replace));
    assert.notEqual(unlike((await import(pathToFileURL(path).href)).judge), -1, "no case tells the fault from the proved rule");
  });
}

const issued = ({ policy, release }, day = policy.day) => inFolder((dir) => {
  writeFileSync(join(dir, "policy.json"), JSON.stringify(policy));
  writeFileSync(join(dir, "release.json"), JSON.stringify(release));
  const answer = certifier()("issue", "--kind", "public-pages", "--bundle", dir, "--site", "site.example", "--run", "one", "--as-of", day);
  return { code: answer.status, out: answer.stdout + answer.stderr };
});

test("a sound release gets a certificate", () => { const { code, out } = issued(sound()); assert.equal(code, 0, out); });

const refused = {
  "a hidden page in the sitemap": "SEO-PUB-003",
  "a one-way language link": "SEO-PUB-005",
  "a redirect chain": "SEO-PUB-006",
  "a live article was given a later date": "SEO-PUB-006",
  "a canonical to no page": "SEO-PUB-004",
  "a value the page does not show": "SEO-PUB-008",
  "an unreachable page": "SEO-PUB-009",
  "a hidden page in llms.txt": "SEO-PUB-001",
  "a waiting page is built": "SEO-PUB-002",
  "a feed misses a story": "SEO-PUB-007",
  "a blocked page": "SEO-PUB-010",
  "a file changed after the digest": "SEO-PUB-011",
};
for (const [name, property] of Object.entries(refused)) test("no certificate: " + name, () => {
  const { code, out } = issued(planted(name));
  assert.equal(code, 1, out);
  assert.match(out, new RegExp("FAIL " + property));
});

test("an unknown field, a short digest, a part of a commit, another day and another site are malformed", () => {
  const spoils = [(w) => { w.release.note = 1; }, (w) => { w.release.build.files[0].sha256 = "ab"; }, (w) => { w.release.build.commit = "abc"; }, (w) => { w.release.pages[0].hidden = "no"; }, (w) => { w.policy.origin = "https://other.example"; }, (w) => { w.release.feeds[0].entries = "/"; }];
  for (const spoil of spoils) {
    const world = sound();
    spoil(world);
    const { code, out } = issued(world);
    assert.equal(code, 2, out);
  }
  assert.equal(issued(sound(), "2026-12-09").code, 2);
});

test("a site of 4,000 pages with 40 links each is certified in time", () => {
  const w = sound(), home = w.release.pages[0], urls = Array.from({ length: 4000 }, (_, i) => "/p" + String(i).padStart(4, "0") + "/");
  const model = w.release.pages.find((page) => page.url === "/es/calma/");
  for (const [i, url] of urls.entries()) {
    w.release.pages.push({ ...model, url, file: url.slice(1) + "index.html", language: "en", canonicals: [url], alternates: [], links: urls.slice(i, i + 40), data: { unread: 0, nodes: [], claims: [], refs: [] } });
    w.release.sitemap.push({ url, date: "2026-12-01" });
    w.release.build.files.push({ path: url.slice(1) + "index.html", sha256: "0".repeat(64) }, { path: "img" + url.slice(0, -1) + ".webp", sha256: "1".repeat(64) });
  }
  home.links.push(...urls);
  const order = (a, b) => (a.url < b.url ? -1 : 1);
  w.release.pages.sort(order);
  w.release.sitemap.sort(order);
  const { code, out } = issued(seal(w));
  assert.equal(code, 0, out);
});
