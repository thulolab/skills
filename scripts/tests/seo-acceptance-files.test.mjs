import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { run } from "./article-fixture.mjs";
import { fixture, url } from "./article-work.mjs";
import { promptTable, WORDS } from "./answer-fixture.mjs";
import { prompts } from "./scorecard-fixture.mjs";
import { rewrite, site } from "./scorecard-site.mjs";
import { edit, plant } from "./seo-acceptance.mjs";
import { issuer, writeKeywords } from "./seo-keyword-bundles.mjs";
import { put } from "../../skills/growth/thulolab-website/tests/gate-fixture.mjs";

const temp = (t) => { const dir = mkdtempSync(join(tmpdir(), "seo-acceptance-")); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir; };
const sha = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const today = new Date().toISOString().slice(0, 10);

const ASKED = prompts(35, 5);
function aeo(t) {
  const dir = temp(t);
  put(dir, "prompts.md", promptTable(ASKED));
  for (const { id, prompt } of ASKED) put(dir, `answers/claude/${id}.md`, `# ${prompt}\n\nAnswer ${id}. ${WORDS} https://example.com/${id}`);
  put(dir, "answers/settings.json", JSON.stringify({ claude: { date: today, country: "US", signedIn: false } }));
  put(dir, "results.json", JSON.stringify({ brand: "Lamp", answers: ASKED.map(({ id, prompt }) => ({ engine: "claude", id, prompt, brand_named: true, own_site_cited: false, cited_urls: [`https://example.com/${id}`], recommended: ["Lamp"], recommended_as_matched: ["Lamp"], label: "recommended" })) }));
  return dir;
}
plant("answers.results", "two scores for one answer", (t) => {
  const dir = aeo(t);
  return { aeo: dir, spoil: () => edit(join(dir, "results.json"), (told) => { told.answers.push(told.answers[0]); }), says: /scores claude\/p01 twice/ };
});
plant("answers.verdict", "an answer that was cut short", (t) => {
  const dir = aeo(t);
  return { aeo: dir, spoil: () => put(dir, "answers/claude/p01.md", `# ${ASKED[0].prompt}\n\nShort.`), says: /claude\/p01: only \d+ characters/ };
});
plant("answers.paid-quote", "a cap that is no amount", () => {
  const s = site();
  return { site: s.site, env: s.env, spoil: () => s.set((config) => { config.budgets.usd = "20"; }), says: /budgets needs prompts, usd/ };
});
plant("answers.paste-pack", "a pasted answer that is not whole", () => {
  const s = site(), pack = () => { const at = join(s.site, "seo/scorecard/answers"); return join(at, readdirSync(at)[0], "chatgpt/responses.json"); };
  put(s.site, "aeo/prompts.md", promptTable(prompts(35, 5)));
  s.set((config) => { config.answers = { dir: "aeo", engines: ["chatgpt"], buyers: ["p01"], repeats: 0, locale: "en-US", wrapper: "{prompt}", panel: { unbranded: [35, 90], branded: 5 }, competitors: [] }; config.brand = { aliases: [{ text: "calm lock" }], exclude: [] }; });
  return { site: s.site, env: s.env, spoil: () => edit(pack(), (told) => { told.settings.signedIn = false; Object.assign(told.responses[0], { text: "Short.", capturedAt: new Date().toISOString() }); }), says: /not a whole answer/ };
});

function article() {
  let folder;
  run({ record(_, at) { folder = dirname(at("any", "")); } });
  return { "article.md": join(folder, "article.md"), "record.json": join(folder, "record.json"), readings: join(folder, "readings"), "source.tsv": join(folder, "source.tsv"), "pages.tsv": join(folder, "pages.tsv") };
}
plant("article.check", "a record with a claim taken out", () => {
  const files = article();
  return { ...files, spoil: () => edit(files["record.json"], (record) => { record.claims = record.claims.slice(1); }), says: /4 claims checked, the floor is 5/ };
});
plant("article.links", "a link to a page that is not built", (t) => {
  const { write, build } = fixture(t);
  return { build: join(write.folder, "build"), address: url, spoil: () => rmSync(join(write.folder, "build/light"), { recursive: true }), says: /Missing destination[^"]*\/light\// };
});
function look(t) {
  const dir = temp(t), png = Buffer.alloc(24);
  png.writeUInt32BE(390, 16);
  put(dir, "dist/basil/index.html", "<h1>Basil</h1>");
  put(dir, "shots/basil-390-top.png", png);
  put(dir, "look.json", JSON.stringify({ version: 1, at: new Date().toISOString(), ok: true, folder: join(dir, "shots"), pages: [{ path: "/basil/", built: sha(join(dir, "dist/basil/index.html")) }], pictures: [{ name: "basil-390-top.png", sha256: sha(join(dir, "shots/basil-390-top.png")) }], faults: [] }));
  return { dir, build: join(dir, "dist"), "look.json": join(dir, "look.json") };
}
const LOOKS = {
  "a picture that was replaced": [({ dir }) => put(dir, "shots/basil-390-top.png", "another"), /basil-390-top\.png is gone or was changed/],
  "a picture that is gone": [({ dir }) => rmSync(join(dir, "shots/basil-390-top.png")), /is gone or was changed/],
  "a picture of another width": [({ dir }) => { const path = join(dir, "shots/basil-390-top.png"), png = readFileSync(path); png.writeUInt32BE(800, 16); writeFileSync(path, png); edit(join(dir, "look.json"), (told) => { told.pictures[0].sha256 = sha(path); }); }, /not as wide as it says/],
  "a page that was built again": [({ dir }) => put(dir, "dist/basil/index.html", "<h1>Mint</h1>"), /\/basil\/ is not the page that was looked at/],
  "a look that failed": [({ dir }) => edit(join(dir, "look.json"), (told) => { told.ok = false; told.faults = ["2 visible h1"]; }), /the look itself failed: 2 visible h1/],
  "a record without pictures": [({ dir }) => edit(join(dir, "look.json"), (told) => { told.pictures = []; }), /names no page or no picture/],
};
for (const [name, [spoil, says]] of Object.entries(LOOKS)) plant("article.screenshots", name, (t) => { const at = look(t); return { ...at, spoil: () => spoil(at), says }; });

plant("research.coverage-match", "a phrase moved to another place on the site", (t) => {
  const folder = temp(t);
  writeKeywords(folder);
  const issued = issuer("keywords", folder)();
  assert.equal(issued.status, 0, issued.stderr);
  return { folder, spoil: () => edit(join(folder, "coverage.json"), (found) => { found.phrases.pop(); }), says: /FAIL record[^]*coverage/ };
});

plant("scorecard.link-review", "a queue without its ratings", () => {
  const s = site();
  s.set((config) => { config.links = { imports: "seo/scorecard/links", ratings: "seo/scorecard/link-ratings.json", sharedHosts: [] }; });
  const { property } = JSON.parse(readFileSync(join(s.site, "seo/scorecard.config.json"), "utf8"));
  put(s.site, "seo/scorecard/links/top.csv", "Site,Linking pages,Target pages\nother.org,3,2\n");
  put(s.site, "seo/scorecard/links/a.import.json", JSON.stringify({ version: 1, kind: "links", provider: "google-search-console", property, observedAt: today, files: { sites: "top.csv" } }));
  return { site: s.site, env: s.env, spoil: () => edit(join(s.site, "seo/scorecard/link-review.json"), (told) => { delete told.queue[0].rating; }), says: /was left as it is[^]*each have a rating/ };
});
plant("scorecard.gate-evidence", "a stored run whose gate lost a finding", () => {
  const s = site();
  assert.equal(s.go("run").status, 0);
  const [id] = readdirSync(join(s.state, "reports"));
  return { state: s.state, "run-id": id, spoil: () => { const path = join(s.state, "reports", id, "run.json.gz"); rewrite(s, (told) => { told.sources.find(({ source }) => source === "gate").rows.findings.pop(); }); writeFileSync(path, readFileSync(join(s.state, "runs", readdirSync(join(s.state, "runs")).find((name) => name.endsWith(".json.gz"))))); }, says: /FAIL SEO-SC-\d+/ };
});
plant("website.gate-evidence", "a gate whose build changed while it ran", () => {
  const s = site(undefined, { external: [["touch", "console.log('fine');"]] });
  return { site: s.site, env: s.env, spoil: () => put(s.site, "scripts/touch.mjs", 'import { appendFileSync } from "node:fs"; appendFileSync("dist/index.html", " ");'), says: /the build changed while the gate ran/ };
});

const LIST = "seo/march";
function upgraded(t) {
  const s = site(), at = join(s.site, LIST), certify = (...args) => spawnSync(process.execPath, [join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/certify.mjs"), ...args], { encoding: "utf8", env: s.env });
  put(s.site, `${LIST}/multiTimeline.csv`, "Category: All categories\n\nMonth,calm: (United States)\n2026-01,1\n");
  put(s.site, `${LIST}/outlook.json`, "{}");
  put(s.site, "seo/published-urls.txt", "/\n/a/\n/b/\n");
  const done = certify("migrate", "--site", s.site, "--by", "Ana");
  assert.equal(done.status, 0, done.stdout + done.stderr);
  for (const args of [["add", "-A"], ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "core.hooksPath=/dev/null", "commit", "-qm", "upgraded"]]) assert.equal(spawnSync("git", args, { cwd: s.repo }).status, 0);
  return { site: s.site, env: s.env, state: s.state, list: join(at, "outlook.json"), record: join(s.site, "seo/assurance/upgrade.json") };
}
plant("upgrade.report", "an output made after the upgrade without a certificate", (t) => {
  const at = upgraded(t);
  return { ...at, spoil: () => put(at.site, "seo/fresh/outlook.json", "{}"), says: /OPEN, waits for you/ };
});
plant("upgrade.record", "a record that was taken away", (t) => {
  const at = upgraded(t);
  return { ...at, spoil: () => rmSync(at.record), says: /existed at commit \w+\. It is written once/ };
});
plant("upgrade.changes", "an upgrade that stopped halfway", (t) => {
  const at = upgraded(t);
  return { ...at, spoil: () => put(at.state, "upgrade/journal.json", "{}"), says: /An upgrade stopped halfway/ };
});
plant("upgrade.sweep", "an output of the closed list that was edited", (t) => {
  const at = upgraded(t);
  return { ...at, spoil: () => writeFileSync(at.list, "{ }"), says: /FAIL certificate/ };
});
