import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { KINDS } from "./assurance/kinds.mjs";
import { FRESH_DAYS, researchProblems, sharedRun } from "./search-page-lib.ts";

const text = value => typeof value === "string" && value.trim();
const domain = value => {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) ? url.hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
};

const day = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const stamp = Date.parse(value);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value;
};

const recent = date => {
  const age = (Date.now() - Date.parse(date)) / 86400000;
  return age >= 0 && age <= FRESH_DAYS + 1;
};

const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const SAME = "clicks on the same queries";
const MEASURES = { refresh: [SAME], resource: ["uses", "links", "shares"], "internal-link": ["onward visits"], title: ["clicks and CTR on the same queries"], "new-intent": ["indexing", "impressions"] };
const WHOLE_DAYS = 28;
const later = (date, days) => new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);

const certified = (kind, folder) => {
  if (!text(folder)) return { refusal: `name the folder with the certified ${kind} in "bundle". ASSURANCE.md says how to make it` };
  const bundle = resolve(folder);
  const result = spawnSync(process.execPath, [join(import.meta.dirname, "certify.mjs"), "check", "--kind", kind, "--bundle", bundle], { encoding: "utf8", timeout: 180000 });
  if (result.status !== 0) return { refusal: result.stderr?.trim() || "the certificate check did not finish" };
  return { record: JSON.parse(readFileSync(join(bundle, KINDS[kind].output), "utf8")) };
};

const checkExperiment = (plan, fail, inText) => {
  if (!Object.hasOwn(MEASURES, plan.action)) return fail("experiment", "select a documented organic tactic");
  if (!domain(plan.url) || !text(plan.basis) || !inText(plan.quote)) fail("experiment", "name the page URL, baseline evidence and exact useful passage");
  if (!day(plan.start) || !day(plan.review)) fail("experiment", "give the start and review dates as YYYY-MM-DD");
  else if (plan.review < later(plan.start, WHOLE_DAYS)) fail("experiment", `set the review date after ${WHOLE_DAYS} whole days: ${later(plan.start, WHOLE_DAYS)} or later`);
  if (!MEASURES[plan.action].includes(plan.metric)) fail("experiment", `a ${plan.action} is measured by ${MEASURES[plan.action].join(", ")}`);
  if (plan.action !== "title") return;
  const { refusal, record } = certified("experiment", plan.bundle);
  if (refusal) return fail("experiment", refusal);
  for (const key of ["url", "metric", "start", "review"]) if (plan[key] !== record[key]) fail("experiment", `${key} is ${plan[key]} here and ${record[key]} in the certified experiment.json`);
};

const checkPage = (search, fail, article) => {
  if (!text(search.page) || !existsSync(search.page)) return fail("search page", "nobody recorded what the results page shows. Make it with search-page.ts and name the file in search.page");
  const research = JSON.parse(readFileSync(search.page, "utf8"));
  if (!recent(research.on)) fail("search page", `the research is dated ${research.on}, it must be from the last ${FRESH_DAYS} days`);
  for (const problem of researchProblems(research, article.path, article.text, article.pages)) fail("search page", problem);
  for (const thread of research.forums?.threads ?? []) {
    const run = [thread.title, thread.asks, thread.replies].map(said => sharedRun(article.text, String(said ?? ""))).find(Boolean);
    if (run) console.log(`look: "${run}" also stands in the forum record of "${thread.title}". Say it in your own words`);
  }
};

export const checkSearch = (search, fail, inText, article) => {
  checkPage(search, fail, article);
  checkExperiment(search.experiment ?? {}, fail, inText);
  const ranking = Array.isArray(search.ranking) ? search.ranking : [];
  const hosts = ranking.filter(row => text(row?.title)).map(row => domain(row.site)).filter(Boolean);
  if (new Set(hosts).size < 3) fail("title proof", "needs the titles of 3 ranking pages from different sites with full URLs");
  if (![search.query, search.country, search.language, search.why].every(text)) fail("title proof", "name the query, country, language and unresolved reader need");
  const plan = search.trends ?? {};
  if (!text(plan.evidence)) fail("trends", "record actual demand evidence or the independent evergreen basis");
  if (plan.mode === "evergreen") {
    if (!text(plan.check) || plan.target || plan.series || plan.bundle) fail("trends", "record the check or access gap and omit seasonal claims for evergreen work");
    else if (!recent(plan.check.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? "")) fail("trends", `date the check as YYYY-MM-DD, within the last ${FRESH_DAYS} days`);
    return;
  }
  if (plan.mode !== "seasonal") return fail("trends", "choose seasonal or evergreen after checking demand");
  if (!text(plan.series) || domain(plan.explore) !== "trends.google.com") return fail("trends", "seasonal decisions require the Explore URL and the exact series label");
  const { refusal, record: outlook } = certified("outlook", plan.bundle);
  if (refusal) return fail("trends", refusal);
  const row = outlook.results.find(item => item.series === plan.series);
  if (plan.target !== outlook.target || row?.status !== "candidate") fail("trends", `need a recurring candidate for ${outlook.target}, found ${row?.status ?? "no matching series"}`);
  else if (plan.target < thisMonth()) fail("trends", `${plan.target} has passed, screen the next month with a new export`);
  else console.log(`trends: ${row.series} for ${outlook.target}, ${row.hits}/3 historical rises`);
};
