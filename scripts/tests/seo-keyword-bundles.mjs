import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { certifier, certifierOn, source } from "./seo-bundles.mjs";

export const SITE = "site.example", AS_OF = "2026-06-15", LATER = "2026-07-13";
const market = { country: "us", language: "en" }, free = { quote: null, charged: 0 };

export const coverage = (...args) => spawnSync("python3", ["-I", join(source, "coverage.py"), ...args], { encoding: "utf8" });

export const save = (path, value) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));
};

export const html = ({ title, h1 = title, body = "", lang = "en", head = "" }) => `<!doctype html><html lang="${lang}"><head><title>${title}</title>${head}</head><body><h1>${h1}</h1><p>${body}</p></body></html>`;

export const quote = (edit = () => {}) => {
  const scope = { provider: "DataForSEO", lookup: "ranked keywords", targets: ["rival.example"], ...market, calls: 1, rows: 1000 };
  const found = { ...scope, price: { currency: "USD", perCall: 12000, perRow: 120, readOn: "2026-06-01" }, total: 132000, approval: { by: "Owner", on: "2026-06-02", currency: "USD", total: 132000, scope: structuredClone(scope) } };
  edit(found);
  return found;
};

export const window = (start, end, more = {}) => ({ start, end, search: "web", filters: [], method: "Search Console export", limit: 1000, hidden: "unknown", pages: false, limits: "rare queries are left out", ...more });

const results = (id, query, formats) => ({ id, query, ...market, on: "2026-06-10", ...free, top: formats.map((format, index) => ({ url: `https://result${index}.example/`, format })) });

const wait = { missing: "", needs: "unknown", results: null, considered: [], page: "", measure: "", review: "2026-09-01" };
const make = { missing: "", considered: [], action: "write the brief", measure: "impressions", review: LATER };

export const evidence = () => ({
  sources: [
    { id: "gsc", kind: "search-console", ref: "Queries.csv", ...market, on: "2026-06-14", rows: 1, ...free, window: window("2026-05-15", "2026-06-11") },
    { id: "rival", kind: "rival", ref: "rival.csv", ...market, on: "2026-06-03", rows: 3, site: "rival.example", provider: "DataForSEO", lookup: "ranked keywords", quote: "q1", charged: 12360 },
    { id: "suggest", kind: "suggestion", ref: "suggest.csv", ...market, on: "2026-06-04", rows: 1, ...free },
    { id: "thread", kind: "forum", ref: "https://forum.example/t/1", ...market, on: "2026-06-05", rows: 1, ...free, posted: "2026-02-01" },
  ],
  quotes: [{ id: "q1", ...quote() }],
  results: [results("apps", "free meal planner app", ["product", "store", "guide"]), results("sums", "recipe cost calculator", ["tool", "tool", "guide"])],
});

export const PHRASES = [
  "phrase,country,language,source,value,position,page",
  "Meal planner,us,en,gsc,120,8.2,",
  "meal planner,us,en,rival,900,3,https://rival.example/plan",
  "free meal planner app,us,en,rival,500,5,https://rival.example/app",
  "recipe cost calculator,us,en,rival,300,2,https://rival.example/cost",
  "cheap catering,us,en,suggest,,,",
  "planner lost my meals,us,en,thread,,,",
].join("\n") + "\n";

export const decisions = () => ({
  judge: { by: "Reviewer", on: "2026-06-14" },
  groups: [
    { id: "plan", ...market, need: "How do I plan a week of meals?", fit: "yes", served: { pages: [`https://${SITE}/plan/`] }, missing: "no shopping list", needs: "article", results: null, considered: [], page: "", decision: "improve-existing", reason: "the page answers it and leaves the list out", action: "add the shopping list", measure: "clicks on the same queries", review: LATER },
    { id: "app", ...market, need: "Which app plans meals for free?", fit: "yes", served: { none: "site" }, needs: "product", results: "apps", page: `https://${SITE}/app/`, decision: "create-product-page", reason: "the app does this and no page says so", ...make },
    { id: "cost", ...market, need: "What does this recipe cost?", fit: "yes", served: { none: "site" }, needs: "tool", results: "sums", page: `https://${SITE}/cost/`, decision: "create-tool", reason: "calculators win this search", ...make },
    { id: "catering", ...market, need: "Who cooks for my party?", ...wait, fit: "no", served: "unknown", decision: "reject", reason: "we do not sell catering", action: "", review: null },
    { id: "lost", ...market, need: "Where did my meals go?", ...wait, fit: "yes", served: { none: "site" }, decision: "defer", reason: "one thread, no measured demand", action: "look for more threads" },
  ],
  phrases: [["meal planner", "plan", { observed: 120 }], ["free meal planner app", "app", { estimate: 500 }], ["recipe cost calculator", "cost", { estimate: 300 }], ["cheap catering", "catering", "unknown"], ["planner lost my meals", "lost", "unknown"]].map(([phrase, group, demand]) => ({ phrase, ...market, group, demand, recurring: false })),
});

export const pages = { "index.html": html({ title: "Dinner" }), "plan/index.html": html({ title: "Meal planner", body: "Plan the week." }), "about/index.html": html({ title: "About us" }) };

export const writeKeywords = (dir, { sources = evidence(), phrases = PHRASES, record = decisions(), build = pages, on = "2026-06-14" } = {}) => {
  for (const [name, text] of Object.entries(build)) save(join(dir, "build", name), text);
  save(join(dir, "sources.json"), sources);
  save(join(dir, "phrases.csv"), phrases);
  save(join(dir, "decisions.json"), record);
  const made = coverage("match", join(dir, "phrases.csv"), join(dir, "build"), "--site", SITE, "--on", on);
  if (made.status !== 0) throw new Error(made.stderr);
  save(join(dir, "coverage.json"), made.stdout);
  return made;
};

export const issuer = (kind, dir, scripts) => (...more) => certifierOn(AS_OF, scripts)("issue", "--kind", kind, "--bundle", dir, "--site", SITE, "--run", "june", "--as-of", AS_OF, ...more);
export const checker = (kind, dir, scripts) => () => certifier(scripts)("check", "--kind", kind, "--bundle", dir);
