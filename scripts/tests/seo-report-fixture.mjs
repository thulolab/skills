import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { site } from "./scorecard-site.mjs";
import { certifier, source, writeOutlook, writeTitleTest } from "./seo-bundles.mjs";
import { issuer, quote, save, writeKeywords } from "./seo-keyword-bundles.mjs";
import { climb, upstream } from "./seo-ladder-fixture.mjs";

export const DAY = "2026-12-26", SITE = "site.example", PAGE = "https://site.example/a";
export const TOOL = join(source, "owner-report.mjs");
export const tool = (...args) => spawnSync(process.execPath, [TOOL, ...args], { encoding: "utf8" });
const certify = certifier();
const passed = (answer) => {
  if (answer.status !== 0) throw new Error(answer.stdout + answer.stderr);
  return answer.stdout;
};
const issue = (kind, bundle, ...more) => passed(certify("issue", "--kind", kind, "--bundle", bundle, "--site", SITE, "--run", "one", "--as-of", DAY, ...more));

export const writeBrief = (folder, edit = {}) => {
  save(join(folder, "brief.json"), { page: "existing", url: "https://site.example/pricing/", reader: "a parent who plans on Sunday and has ten minutes", takeaway: "what the free plan leaves out", search: { query: "Meal planner price", country: "us", language: "en" }, capabilities: [{ claim: "plans seven days from one list", evidence: "version 2.1 on the store, screenshot plan.png", seen: "2026-06-12", released: "2026-05-02" }], next: "open the store page", measure: "store visits from this page", live: "2026-06-20", review: "2026-07-18", writer: "Writer", judge: { by: "Reviewer", on: "2026-06-14", useful: true }, compares: null, listed: "published-urls.txt", ...edit });
  writeFileSync(join(folder, "published-urls.txt"), "https://site.example/pricing/\n");
  passed(issuer("brief", folder)());
};

export const certifiedSources = async (root, t) => {
  const at = (...parts) => join(root, ...parts), built = await upstream(root, t), page = climb(root, built);
  const draft = spawnSync("python3", ["-I", "-B", join(source, "assurance/lifecycle.py"), page, "--as-of", DAY, "--site", SITE, "--draft"], { encoding: "utf8" });
  save(join(page, "lifecycle.json"), passed(draft));
  issue("lifecycle", page);
  writeTitleTest(at("june"), { url: PAGE, first: "2026-11-24" });
  issue("opportunities", at("june/baseline"));
  issue("experiment", at("june"));
  writeOutlook(at("season"), "Month,tomato\n2023-12,20\n2024-01,30\n2024-12,20\n2025-01,30\n2025-12,20\n2026-01,20\n", DAY);
  issue("outlook", at("season"));
  save(at("quote/quote.json"), quote());
  passed(issuer("quote", at("quote"))());
  writeKeywords(at("keywords"));
  passed(issuer("keywords", at("keywords"))());
  writeBrief(at("brief"));
  return {
    opportunities: at("june/baseline"), experiment: at("june"), outlook: at("season"), quote: at("quote"), keywords: at("keywords"), brief: at("brief"), article: at("work"), "answer-audit": at("answers-2026-12-20"),
    "index-loss": at("site/seo/index/2026-12"), schedule: at("site/seo/schedules/2026-11-26-1"), lifecycle: page, "public-pages": join(root, "site/seo/lifecycle/builds", built.output.slice(0, 12)),
  };
};

export const scorecardSources = () => {
  const s = site();
  passed(s.go("run"));
  s.go("budget");
  const reports = join(s.state, "reports");
  return { scorecard: join(reports, readdirSync(reports).at(-1)), spending: join(s.state, "spending"), root: s.state };
};

export const factsOf = (folder, ...more) => JSON.parse(passed(tool("facts", "--source", folder, ...more)));

export const empty = { version: 1, writer: "", reader: "", sources: [], facts: [], recommendations: [], judgements: [], unknowns: [] };

export const everything = (bundle, folder, ...more) => ({
  ...empty,
  sources: [{ id: "S1", folder: relative(bundle, folder) }],
  facts: factsOf(folder, ...more).facts.map(({ say, about }, index) => ({ id: `F${index + 1}`, source: "S1", say, about })),
});

export const reportFolder = (root, name = "2026-12") => {
  const bundle = join(root, "site/seo/reports", name);
  mkdirSync(bundle, { recursive: true });
  return bundle;
};
export const textOf = (bundle) => readFileSync(join(bundle, "owner-report.md"), "utf8");

export const june = (bundle, from) => ({
  version: 1,
  writer: "Ana",
  reader: "Bo",
  sources: [["S1", "opportunities"], ["S2", "experiment"], ["S3", "index-loss"], ["S4", "lifecycle"], ["S5", "answer-audit"]].map(([id, kind]) => ({ id, folder: relative(bundle, from[kind]) })),
  facts: [
    { id: "F1", source: "S1", say: "page", about: PAGE },
    { id: "F2", source: "S1", say: "rule", about: PAGE },
    { id: "F3", source: "S2", say: "plan", about: PAGE },
    { id: "F4", source: "S4", say: "rung", about: "https://site.example/basil/" },
    { id: "F5", source: "S5", say: "question", about: "chatgpt p07" },
    { id: "F6", source: "S5", say: "total", about: "chatgpt cited" },
  ],
  recommendations: [
    { id: "A1", about: PAGE, decision: "test a new title", action: "write a title that names the plant", measure: "clicks on the same searches", reason: "", evidence: ["F1", "F3"], judgement: null, status: "recommended" },
    { id: "A2", about: "question number 7 about focus", decision: "leave it out", action: "", measure: "", reason: "the question is about another kind of app", evidence: ["F5"], judgement: null, status: "rejected" },
    { id: "A3", about: "https://site.example/basil/", decision: "ship the plant guide", action: "release the page", measure: "crawls of the page", reason: "", evidence: ["F4"], judgement: "J1", status: "done" },
  ],
  judgements: [{ id: "J1", text: "The guide answers a question that readers bring to support." }],
  unknowns: [{ id: "U1", text: "Nobody knows how many readers buy after the guide.", blocks: "any claim about sales.", next: "Ask the store for its referrals." }],
});
