import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const root = join(import.meta.dirname, "../..");
export const OLD = "559096a404fd4d50477457818796e5e561f84f36", EARLIER_RELEASE = "9eb83919225e163cb3e2e621123a3ea969707c5b";
export const SITE = "example", AUDIT = "answers-2026-12-20";
const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "buffer", maxBuffer: 1 << 28 });

export function oldPack(at = OLD) {
  const has = () => git("cat-file", "-e", `${at}^{commit}`).status === 0;
  if (!has()) git("fetch", "--quiet", "--depth=1", "origin", at);
  if (!has()) throw new Error(`git does not hold commit ${at}, whose scripts write the old records. Fetch the whole history first`);
  const pack = mkdtempSync(join(realpathSync(tmpdir()), "seo-old-pack-"));
  const packed = join(pack, "packed.tar");
  git("archive", "--output", packed, at, "skills/growth", "skills/engineering/thulolab-setup", "scripts");
  execFileSync("tar", ["-xf", packed, "-C", pack]);
  rmSync(packed);
  return pack;
}

export const put = (path, value) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));
};
export const json = (path) => JSON.parse(readFileSync(path, "utf8"));
export const commit = (repo, words) => {
  execFileSync("git", ["add", ...[".githooks", "aeo", "website"].filter((name) => existsSync(join(repo, name)))], { cwd: repo });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "core.hooksPath=/dev/null", "commit", "-qm", words], { cwd: repo });
};
const done = (answer) => {
  if (answer.status !== 0) throw new Error(answer.stdout + answer.stderr);
  return answer.stdout;
};

const HOMEPAGE = { url: "/", body: '<a href="/a/">First example</a> <a href="/b/">Second example</a>' };
const pages = [HOMEPAGE, { url: "/a/", title: "First example page to read", description: "short" }, { url: "/b/", title: "Second example page to read", description: "short" }];

export function exportsIn(dir) {
  put(join(dir, "Pages.csv"), "Top pages,Clicks,Impressions,Position\nhttps://example.test/a/,0,50,20\nhttps://example.test/b/,2,80,5.5\n");
  put(join(dir, "Dates.csv"), "Date\n" + Array.from({ length: 28 }, (_, day) => "2026-11-" + String(day + 1).padStart(2, "0")).join("\n") + "\n");
}

function opportunities(pack, site) {
  const script = join(pack, "skills/growth/thulolab-seo/scripts/opportunities.py");
  for (const name of ["november", "lost-exports"]) {
    const dir = join(site, "seo", name);
    exportsIn(dir);
    writeFileSync(join(dir, "opportunities.json"), done(spawnSync("python3", ["-B", script, join(dir, "Pages.csv"), join(dir, "Dates.csv")], { encoding: "utf8" })));
  }
  rmSync(join(site, "seo/lost-exports/Pages.csv"));
}

async function answers(pack, site, state, config) {
  const { refreshAnswers } = await import(join(pack, "skills/growth/thulolab-seo/scripts/scorecard/answers-collect.mjs"));
  const { prompts } = await import(join(pack, "scripts/tests/scorecard-fixture.mjs"));
  const aeo = join(site, config.answers.dir), ask = () => refreshAnswers({ config, base: site, state, audit: "2026-12-20", offline: false, say: () => {} });
  put(join(aeo, "prompts.md"), "| id | prompt | type | words | lang |\n|---|---|---|---|---|\n" + prompts(35, 5).map((row) => `| ${row.id} | ${row.prompt} | ${row.type} | ${row.words} | ${row.lang} |`).join("\n") + "\n");
  await ask();
  const path = join(site, "seo/scorecard/answers/2026-12-20/chatgpt/responses.json"), pack_ = json(path);
  pack_.settings.signedIn = false;
  const words = "This answer compares several focus apps and says what each one does well, with prices and limits for each of them. ".repeat(3);
  pack_.responses.forEach((one, at) => Object.assign(one, { text: words, capturedAt: "2026-12-20T10:00:00Z", trace: { complete: at < 22, urls: ["https://other.org/"] } }));
  put(path, pack_);
  await ask();
  const { captures } = json(join(aeo, AUDIT, "audit.json"));
  const labels = Object.fromEntries(captures.map((one, at) => [one.id, { named: at < 11 ? "yes" : "no", recommended: at < 6 ? "yes" : "no", loss: at < 6 ? null : "not in the running" }]));
  put(join(aeo, AUDIT, "review.json"), { version: 1, reviewer: "ana", freshContext: true, date: "2026-12-21", labels, checks: [0, 1, 7, 12, 30].map((at) => ({ capture: captures[at].id, by: "ben", named: labels[captures[at].id].named, recommended: labels[captures[at].id].recommended })) });
  put(join(aeo, AUDIT, "facts.json"), { version: 1, assertions: [] });
  put(join(aeo, AUDIT, "fixes.json"), { version: 1, fixes: [], reasons: ["p07", "p08", "p09", "p10"].map((prompt) => ({ prompt, reason: "another kind of app" })) });
  put(join(aeo, "answers-2026-09-01/chatgpt/p01.md"), words);
  put(join(aeo, "report.md"), "# Report\n\nWe are recommended in 6 of 35 answers.\n");
}

async function spending(pack, state) {
  const { budget } = await import(join(pack, "skills/growth/thulolab-seo/scripts/scorecard/budget.mjs"));
  let at = Date.parse("2026-12-20T10:00:00Z");
  const book = budget(join(state, "audits/2026-12-19.json"), { prompts: 20, usd: 10, usdPerCall: 0.5, retries: 1 }, () => new Date(at += 1000).toISOString());
  for (const [key, cost] of [["p01", 0.25], ["p02", 0.1234567], ["p03", null]]) {
    book.begin(key);
    book.finish(key, { usd: cost, ok: cost !== null, outcome: cost === null ? "lost" : "answered" });
  }
}

async function tiedRuns(pack, state) {
  const { listRuns, loadRun, saveRun } = await import(join(pack, "skills/growth/thulolab-seo/scripts/scorecard/store.mjs"));
  const { analyze } = await import(join(pack, "skills/growth/thulolab-seo/scripts/scorecard/analyze.mjs"));
  const { digest } = await import(join(pack, "skills/growth/thulolab-seo/scripts/scorecard/util.mjs"));
  const { reportDigest: _, ...held } = loadRun(state, listRuns(state)[0]);
  const store = (run, clock) => saveRun(state, { ...held, run, clock, reportDigest: digest(analyze({ ...held, run, clock })) });
  store("20261201T080000Z-bbbbbb", "2026-12-01T08:00:01.100Z");
  store("20261201T080000Z-aaaaaa", "2026-12-01T08:00:01.900Z");
  store("20261201T090000007Z-eeeeee", "2026-12-01T09:00:00.007Z");
  store("20261202T080000Z-cccccc", "2026-12-02T08:00:01.500Z");
  store("20261202T080000Z-dddddd", "2026-12-02T08:00:01.500Z");
}

export async function oldProject(pack) {
  const { makeSite } = await import(join(pack, "skills/growth/thulolab-website/tests/gate-fixture.mjs"));
  const { makeConfig } = await import(join(pack, "scripts/tests/scorecard-fixture.mjs"));
  const made = makeSite(pages), repo = realpathSync(made.repo), site = join(repo, "website"), home = join(repo, "..", `${repo.split("/").at(-1)}-state`), state = join(home, SITE);
  const env = { ...process.env, SITE_CACHE: join(home, "cache"), SCORECARD_HOME: home, THULOLAB_SEO_DIR: join(pack, "skills/growth/thulolab-seo") };
  for (const name of ["SITE_CONFIG_FILE", "NODE_TEST_CONTEXT"]) delete env[name];
  const own = json(join(site, "seo/scorecard.config.json")), base = makeConfig();
  const config = { ...own, site: SITE, search: null, brand: null, links: null, answers: { ...base.answers, dir: "../aeo", repeats: 0 }, budgets: base.budgets };
  put(join(site, "scripts/build.mjs"), "");
  const go = (...args) => spawnSync(process.execPath, args, { cwd: site, encoding: "utf8", env, maxBuffer: 1 << 28 });
  put(join(site, "seo/page-groups.json"), { "/a/": "Ana said yes on 2026-12-10" });
  put(join(site, "content/later.md"), "---\ntitle: Later\nh1: Later\npath: /later/\nlang: en\npublished: 2999-01-01\nupdated: 2999-01-01\n---\n\nA short article.\n");
  done(go("scripts/check-seo.ts", "--write-baseline"));
  done(go("scripts/check-seo.ts", "--write-urls"));
  await answers(pack, site, state, config);
  put(join(site, "seo/scorecard.config.json"), { ...config, answers: null });
  const card = join(pack, "skills/growth/thulolab-seo/scripts/scorecard.mjs");
  const runs = [1, 2].map(() => {
    const one = go(card, "run", "--offline", "--site", site, "--json"), second = Math.floor(Date.now() / 1000);
    while (Math.floor(Date.now() / 1000) === second) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    return one;
  });
  for (const one of runs) if (!one.stdout.startsWith("{")) throw new Error(one.stdout + one.stderr);
  put(join(site, "seo/scorecard.config.json"), config);
  await tiedRuns(pack, state);
  await spending(pack, state);
  opportunities(pack, site);
  const work = join(site, "work/basil");
  put(join(work, "article.md"), "# Basil\n\nWater it when the soil is dry.\n");
  put(join(work, "record.json"), { writer: "ana", rounds: [] });
  put(join(work, "readings/editor-1.json"), { by: "ben" });
  commit(repo, "a project of the older skill");
  return { repo, site, home, state, env, go, reports: runs.map(({ stdout }) => JSON.parse(stdout)) };
}

export const filesUnder = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)).sort() : []);
export const remove = (...dirs) => { for (const dir of dirs) { for (const path of filesUnder(dir)) chmodSync(path, 0o600); rmSync(dir, { recursive: true, force: true }); } };
