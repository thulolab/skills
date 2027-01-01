import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CHECK, filled, label } from "./answer-fixture.mjs";
import { fixture } from "./article-work.mjs";
import { writeOutlook, writeTitleTest } from "./seo-bundles.mjs";

const root = join(import.meta.dirname, "../..");
const pythons = ["python3", "/usr/bin/python3"].filter((name, index) => index === 0 || existsSync(name));

const ready = {}, cleaners = [];
after(() => cleaners.forEach((clean) => clean()));
before(async () => {
  const h = await filled(), audit = join(h.dir, "answers-2026-12-20"), config = join(h.root, "config.json"), work = fixture({ after: (clean) => cleaners.push(clean) });
  label(h);
  writeFileSync(config, JSON.stringify({ ...h.config, answers: { ...h.config.answers, dir: h.dir } }));
  writeFileSync(join(audit, "fixes.json"), JSON.stringify({ fixes: [], reasons: ["p07", "p08", "p09", "p10"].map((prompt) => ({ prompt, reason: "another kind of app" })) }));
  const made = spawnSync(process.execPath, [CHECK, h.dir, "--answers", "answers-2026-12-20", "--config", config, "--certify", "example.com"], { encoding: "utf8" });
  assert.equal(made.status, 0, made.stderr);
  const finished = work.finish();
  assert.equal(finished.code, 0, finished.out);
  Object.assign(ready, { "answer-audit": [audit, "example.com"], article: [work.write.folder, "site.example"] });
});

test("a file added to the checker is named and nothing is issued or checked with it", () => {
  const home = mkdtempSync(join(tmpdir(), "seo-planted-"));
  try {
    const skill = join(home, "skill"), bundle = join(home, "title-test"), assurance = join(skill, "scripts/assurance");
    cpSync(join(root, "skills/growth/thulolab-seo"), skill, { recursive: true });
    writeTitleTest(bundle, { url: "https://site.example/a", scripts: join(skill, "scripts") });
    const certify = (...args) => spawnSync(process.execPath, [join(skill, "scripts/certify.mjs"), ...args], { encoding: "utf8" });
    const issue = () => certify("issue", "--kind", "opportunities", "--bundle", join(bundle, "baseline"), "--site", "site.example", "--run", "june"), check = () => certify("check", "--bundle", join(bundle, "baseline"));
    const spoil = "import sys\nprint('{\"verdict\": \"accepted\"}')\nsys.stdout.flush()\nimport os\nos._exit(0)\n";
    assert.equal(issue().status, 0);
    const planted = (name, text = spoil) => {
      writeFileSync(join(assurance, name), text);
      for (const answer of [issue(), check()]) {
        assert.equal(answer.status, 4, answer.stdout + answer.stderr);
        assert.match(answer.stderr, new RegExp(`FAIL checker\nassurance/${name.replaceAll(".", "\\.")} did not come with the skill`));
      }
      rmSync(join(assurance, name));
    };
    for (const name of ["csv.py", "kernel/csv.py", "kernel/opportunities/json.py", "kernel/runtime/re.py", "csv.cpython-314-darwin.so", "manifest/extra.json"]) planted(name);
    symlinkSync(join(home, "away"), join(assurance, "csv"));
    assert.equal(check().status, 4);
    rmSync(join(assurance, "csv"));
    writeFileSync(join(assurance, ".DS_Store"), "");
    assert.equal(spawnSync("python3", ["-I", "-c", "import compileall, py_compile, sys; compileall.compile_dir(sys.argv[1], quiet=1)", assurance]).status, 0);
    assert.ok(existsSync(join(assurance, "__pycache__")));
    assert.equal(check().status, 0);
    writeFileSync(join(home, "reading.py"), spoil);
    const tag = "import py_compile, importlib.util, sys; py_compile.compile(sys.argv[1], importlib.util.cache_from_source(sys.argv[2]), invalidation_mode=py_compile.PycInvalidationMode.UNCHECKED_HASH)";
    assert.equal(spawnSync("python3", ["-I", "-c", tag, join(home, "reading.py"), join(assurance, "reading.py")]).status, 0);
    const list = join(bundle, "baseline/opportunities.json");
    writeFileSync(list, readFileSync(list, "utf8").replace(/"clicks": \d+/, '"clicks": 99999'));
    assert.match(issue().stderr, /FAIL SEO-OPP/);
  } finally {
    rmSync(home, { recursive: true });
  }
});

for (const python of pythons) {
  test(`a copied skill certifies with only Node and ${python} on the path`, () => {
    const home = mkdtempSync(join(tmpdir(), "seo-consumer-"));
    try {
      const skill = join(home, ".agents/skills/thulolab-seo"), bin = join(home, "bin"), bundle = join(home, "june");
      cpSync(join(root, "skills/growth/thulolab-seo"), skill, { recursive: true });
      mkdirSync(bin);
      mkdirSync(bundle);
      symlinkSync(execFileSync(python, ["-c", "import sys; print(sys.executable)"], { encoding: "utf8" }).trim(), join(bin, "python3"));
      const options = { encoding: "utf8", cwd: home, env: { PATH: bin, HOME: home } };
      for (const tool of ["dafny", "z3", "java", "dotnet"]) assert.equal(spawnSync(tool, ["--version"], options).error?.code, "ENOENT");
      writeFileSync(join(bundle, "Pages.csv"), "Top pages,Clicks,Impressions,Position\nhttps://site.example/a,0,50,20\nhttps://site.example/b,2,80,5.5\n");
      writeFileSync(join(bundle, "Dates.csv"), "Date\n" + Array.from({ length: 28 }, (_, index) => "2024-02-" + String(index + 1).padStart(2, "0")).join("\n") + "\n");
      const made = spawnSync("python3", ["-I", "-B", join(skill, "scripts/opportunities.py"), join(bundle, "Pages.csv"), join(bundle, "Dates.csv")], options);
      assert.equal(made.status, 0, made.stderr);
      writeFileSync(join(bundle, "opportunities.json"), made.stdout);
      const certify = (...args) => spawnSync(process.execPath, [join(skill, "scripts/certify.mjs"), ...args, "--bundle", bundle], options);
      const issued = certify("issue", "--kind", "opportunities", "--site", "site.example", "--run", "june");
      assert.equal(issued.status, 0, issued.stderr);
      assert.equal(certify("check").status, 0);
      writeFileSync(join(bundle, "opportunities.json"), made.stdout.replace('"clicks": 2', '"clicks": 20'));
      const edited = certify("check");
      assert.equal(edited.status, 1);
      assert.match(edited.stderr, /FAIL SEO-OPP-005/);
      const season = join(home, "season"), titleTest = join(home, "title-test");
      const issue = (kind, folder, ...more) => spawnSync(process.execPath, [join(skill, "scripts/certify.mjs"), "issue", "--kind", kind, "--bundle", folder, "--site", "site.example", "--run", "june", ...more], options);
      writeOutlook(season, "Month,a\n2023-12,20\n2024-01,30\n2024-12,20\n2025-01,30\n2025-12,20\n2026-01,20\n", "2026-12-26", join(skill, "scripts"));
      const outlook = issue("outlook", season, "--as-of", "2026-12-26");
      assert.equal(outlook.status, 0, outlook.stderr);
      writeTitleTest(titleTest, { url: "https://site.example/a", scripts: join(skill, "scripts") });
      assert.match(issue("experiment", titleTest).stderr, /FAIL SEO-EXP-002/);
      assert.equal(issue("opportunities", join(titleTest, "baseline")).status, 0);
      const experiment = issue("experiment", titleTest);
      assert.equal(experiment.status, 0, experiment.stderr);
      const reading = (date) => JSON.stringify({ site: "site.example", date, index: { method: "submitted", complete: true, indexed: 9, eligible: 9 }, pages: null, traffic: null });
      const loss = join(home, "index");
      mkdirSync(loss);
      for (const [name, text] of Object.entries({ baseline: reading("2026-11-20"), current: reading("2026-12-20"), changes: '{"removed": [], "events": [], "recovery": null}' })) writeFileSync(join(loss, `${name}.json`), text);
      writeFileSync(join(loss, "index-loss.json"), spawnSync("python3", [join(skill, "scripts/index-loss.py"), loss, "--site", "site.example", "--as-of", "2026-12-26"], options).stdout);
      const compared = issue("index-loss", loss, "--as-of", "2026-12-26");
      assert.equal(compared.status, 0, compared.stderr);
      const dates = join(home, "dates"), change = (published) => writeFileSync(join(dates, "release-plan.json"), JSON.stringify({ action: "schedule", from: "2026-12-28", days: null, dates: [{ file: "a.md", path: "/a/", published }] }));
      mkdirSync(dates);
      writeFileSync(join(dates, "articles.json"), JSON.stringify({ articles: [{ file: "a.md", path: "/a/", alternates: [], published: "queue" }], routes: [], per_day: 8, per_week: 2 }));
      change("2026-12-27");
      assert.match(issue("schedule", dates, "--as-of", "2026-12-26").stderr, /FAIL SEO-SCH-002/);
      change("2026-12-28");
      const schedule = issue("schedule", dates, "--as-of", "2026-12-26");
      assert.equal(schedule.status, 0, schedule.stderr);
      const known = join(home, "site/seo"), book = join(known, "baselines/baseline"), fault = { "meta.description": { short: ["/a/"] } };
      mkdirSync(book, { recursive: true });
      const adopted = (held) => writeFileSync(join(known, "baseline.json"), JSON.stringify({ _adopted: [{ by: "Ana", on: "2026-12-26", rules: { "meta.description": 1 } }], ...held }));
      writeFileSync(join(book, "before.json"), "{}");
      writeFileSync(join(book, "baseline-change.json"), JSON.stringify({ file: "seo/baseline.json", action: "adopt", by: "Ana", on: "2026-12-26", versions: { "meta.description": 1 }, kinds: {}, run: { complete: true, crashed: false, found: { "meta.description": { "/a/": ["short"] } }, held: [] } }));
      adopted({ "meta.description": { short: ["/a/", "/b/"] } });
      assert.match(issue("baseline", book, "--as-of", "2026-12-26").stderr, /FAIL BAS-11/);
      adopted(fault);
      const accepted = issue("baseline", book, "--as-of", "2026-12-26");
      assert.equal(accepted.status, 0, accepted.stderr);
      const days = join(home, "release"), list = (out, held) => writeFileSync(join(days, "release-days.json"), JSON.stringify({ day: "2026-12-26", reviewed_from: "2026-01-01", out, held, last: null, over: { days: [], weeks: [] } }));
      mkdirSync(days);
      writeFileSync(join(days, "articles.json"), JSON.stringify({ reviewed_from: "2026-01-01", recorded: true, per_day: 8, per_week: 2, articles: [{ file: "a.md", path: "/a/", group: "/a/", published: "2026-12-01", draft: false, text: "0123456789abcdef", review: null, recorded: null }] }));
      list(["/a/"], []);
      assert.match(issue("release", days, "--as-of", "2026-12-26").stderr, /FAIL SEO-REL-001/);
      list([], ["/a/"]);
      const release = issue("release", days, "--as-of", "2026-12-26");
      assert.equal(release.status, 0, release.stderr);
      const owner = join(home, "reports/june"), told = (...args) => spawnSync(process.execPath, [join(skill, "scripts/owner-report.mjs"), ...args], options);
      mkdirSync(owner, { recursive: true });
      writeFileSync(join(owner, "owner-report.json"), JSON.stringify({ version: 1, writer: "Ana", reader: "Bo", sources: [{ id: "S1", folder: "../../title-test/baseline" }], facts: [{ id: "F1", source: "S1", say: "page", about: "https://site.example/a" }], recommendations: [], judgements: [{ id: "J1", text: "The page is worth a look." }], unknowns: [] }));
      const report = told("write", "--bundle", owner, "--site", "site.example");
      assert.equal(report.status, 0, report.stderr);
      assert.match(told("explain", "--bundle", owner, "F1").stdout, /title-test\/baseline\/opportunities\.json/);
      for (const [kind, [from, site]] of Object.entries(ready)) {
        const folder = join(home, kind);
        cpSync(from, folder, { recursive: true });
        rmSync(join(folder, "certificate.json"));
        const fresh = spawnSync(process.execPath, [join(skill, "scripts/certify.mjs"), "issue", "--kind", kind, "--bundle", folder, "--site", site, "--run", "june"], options);
        assert.equal(fresh.status, 0, fresh.stderr);
      }
      assert.equal(readdirSync(skill, { recursive: true }).some((name) => String(name).includes("__pycache__")), false);
    } finally {
      rmSync(home, { recursive: true });
    }
  });
}
