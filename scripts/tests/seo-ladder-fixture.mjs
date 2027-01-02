import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { digestOf, sound } from "../../verification/seo/correspondence/public-pages-cases.mjs";
import { CHECK, filled, label } from "./answer-fixture.mjs";
import { fixture } from "./article-work.mjs";
import { certifier, source } from "./seo-bundles.mjs";

export const URL_OF = "https://site.example/basil/";
export const COMMIT = "a".repeat(40);
export const TOOL = join(source, "lifecycle.mjs");
export const sha = (data) => createHash("sha256").update(data).digest("hex");
export const put = (path, value) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value, null, 1));
};
const passed = (answer) => {
  if (answer.status !== 0) throw new Error(answer.stdout + answer.stderr);
  return answer.stdout;
};
const issue = (kind, bundle, site, ...more) => passed(certifier()("issue", "--kind", kind, "--bundle", bundle, "--site", site, "--run", "one", ...more));

export const builtWorld = (html, change = () => {}) => {
  const world = JSON.parse(JSON.stringify(sound()).replaceAll("/calm/", "/basil/").replaceAll("calm/index.html", "basil/index.html"));
  world.release.build.files.find(({ path }) => path === "basil/index.html").sha256 = sha(html);
  change(world);
  world.release.build.output = digestOf(world.release.build.files);
  return world;
};
export const writeBuild = (builds, world, site = "site.example") => {
  const folder = join(builds, world.release.build.output.slice(0, 12));
  put(join(folder, "policy.json"), world.policy);
  put(join(folder, "release.json"), world.release);
  issue("public-pages", folder, site, "--as-of", world.policy.day);
  return folder;
};

const writeReadings = (folder, state = "indexed") => {
  const readings = (states) => ({ method: "URL Inspection", readings: states.map(([url, held]) => ({ url, state: held, published: null })) });
  const reading = (date, pages) => ({ site: "site.example", date, index: null, pages, traffic: null });
  put(join(folder, "baseline.json"), reading("2026-11-20", readings([["https://site.example/", "indexed"]])));
  put(join(folder, "current.json"), reading("2026-12-20", readings([["https://site.example/", "indexed"], [URL_OF, state]])));
  put(join(folder, "changes.json"), { removed: [], events: [], recovery: null });
  put(join(folder, "index-loss.json"), passed(spawnSync("python3", [join(source, "index-loss.py"), folder, "--site", "site.example", "--as-of", "2026-12-26"], { encoding: "utf8" })));
  issue("index-loss", folder, "site.example", "--as-of", "2026-12-26");
};

const writePlan = (folder) => {
  const row = { file: "basil.md", path: "/basil/" };
  put(join(folder, "articles.json"), { articles: [{ ...row, alternates: [], published: "queue" }], routes: [], per_day: 8, per_week: 2 });
  put(join(folder, "release-plan.json"), { action: "schedule", from: "2026-12-01", days: null, dates: [{ ...row, published: "2026-12-01" }] });
  issue("schedule", folder, "site.example", "--as-of", "2026-11-26");
};

const writeAudit = async () => {
  const h = await filled(), audit = join(h.dir, "answers-2026-12-20"), config = join(h.root, "config.json");
  label(h);
  put(config, { ...h.config, owned: [...h.config.owned, { host: "site.example" }], answers: { ...h.config.answers, dir: h.dir } });
  put(join(audit, "fixes.json"), { fixes: [], reasons: ["p07", "p08", "p09", "p10"].map((prompt) => ({ prompt, reason: "another kind of app" })) });
  passed(spawnSync(process.execPath, [CHECK, h.dir, "--answers", "answers-2026-12-20", "--config", config, "--certify", "site.example"], { encoding: "utf8" }));
  return audit;
};

export async function upstream(root, t) {
  const work = fixture(t), finished = work.finish();
  if (finished.code !== 0) throw new Error(finished.out);
  const audit = await writeAudit();
  passed(spawnSync("cp", ["-R", work.write.folder, join(root, "work")], { encoding: "utf8" }));
  passed(spawnSync("cp", ["-R", audit, join(root, "answers-2026-12-20")], { encoding: "utf8" }));
  mkdirSync(join(root, "site/content"), { recursive: true });
  copyFileSync(join(root, "work/article.md"), join(root, "site/content/basil.md"));
  writeReadings(join(root, "site/seo/index/2026-12"));
  writePlan(join(root, "site/seo/schedules/2026-11-26-1"));
  const html = "<title>Basil</title><p>Water it when dry.</p>", world = builtWorld(html);
  writeBuild(join(root, "site/seo/lifecycle/builds"), world);
  return { html, output: world.release.build.output };
}

export const climb = (root, { html, output }) => {
  const bundle = join(root, "site/seo/lifecycle/basil"), file = sha(html), text = passed(spawnSync(process.execPath, ["-e", "const {createHash:h}=require('crypto'),f=require('fs');const s=d=>h('sha256').update(d).digest('hex');console.log(s('content/basil.md\\0'+s(f.readFileSync(process.argv[1]))+'\\n'))", join(root, "site/content/basil.md")], { encoding: "utf8" })).trim();
  const run = (rung, command, at, more) => ({ rung, command, code: 0, source: text, commit: null, output: null, at, ...more });
  const look = JSON.stringify({ version: 1, at: "2026-12-01T10:00:00Z", ok: true, folder: "pictures", pages: [{ path: "/basil/", built: file }], pictures: [{ name: "basil-390-top.png", sha256: sha("picture") }], faults: [] });
  const records = {
    "page.json": { version: 1, url: URL_OF, root: "../../..", sources: ["content/basil.md"], article: "../../../../work", schedule: "../../schedules/2026-11-26-1", prompts: ["question number 1 about focus", "question number 2 about focus"], outOfScope: [], authorised: [{ act: "release", by: "owner", on: "2026-12-01T12:00:00Z", source: text }, { act: "submit", by: "owner", on: "2026-12-01T12:00:00Z", source: text }] },
    "staged.json": run("staged", "node scripts/check-staged.ts", "2026-12-01T08:00:00Z"),
    "settled.json": run("settled", "bun run verify", "2026-12-01T09:00:00Z", { commit: COMMIT, output }),
    "look.json": look,
    "seen.json": { by: "ana", at: "2026-12-01T10:05:00Z", look: sha(look) },
    "deployment.json": { id: "https://dash.example/builds/7", commit: COMMIT, at: "2026-12-02T08:04:00Z" },
    "live.json": { version: 1, site: "https://site.example", at: "2026-12-02T09:00:00Z", ok: true, pages: [{ url: URL_OF, status: 200, problems: [], same: true, built: file }], problems: [] },
    "submission.json": { from: "seo/indexnow.json", sha256: sha("log"), sent: { [URL_OF]: { version: "2026-12-02", at: "2026-12-02T08:20:00Z", endpoint: "https://api.indexnow.org/indexnow", status: 202 } }, waiting: {} },
    "index.json": { readings: "../../index/2026-12", url: URL_OF, canonical: URL_OF, crawled: "2026-12-05T04:00:00Z" },
    "answers.json": { audit: "../../../../answers-2026-12-20" },
  };
  for (const [name, value] of Object.entries(records)) put(join(bundle, name), value);
  return bundle;
};
