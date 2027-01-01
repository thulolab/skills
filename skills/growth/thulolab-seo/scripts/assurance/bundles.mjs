import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";

const names = (dir, pattern) => (existsSync(dir) ? readdirSync(dir).filter((name) => pattern.test(name)).sort() : []);
const read = (path) => {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
};

const SKIPPED = [".git", "node_modules"];
export const walk = (dir, passed = () => false) => {
  const entries = readdirSync(dir, { withFileTypes: true }).filter(({ name }) => !SKIPPED.includes(name)), at = ({ name }) => join(dir, name);
  const below = entries.filter((entry) => entry.isDirectory() && !passed(at(entry))).map((entry) => walk(at(entry), passed));
  return { folders: [dir, ...below.flatMap(({ folders }) => folders)], links: [...entries.filter((entry) => entry.isSymbolicLink()).map(at), ...below.flatMap(({ links }) => links)] };
};
export const linksIn = (site, links, own, outputs) => {
  const ours = (path) => relative(site, path).split("/").includes("seo") || own.some((dir) => path.startsWith(dir + "/"));
  return { held: links.filter(ours), passed: links.filter((path) => !ours(path) && existsSync(path) && (statSync(path).isDirectory() || outputs.has(basename(path)))) };
};

export const RECORDS = {
  baseline: { "baseline.json": "baselines/baseline", "content-baseline.json": "baselines/content-baseline" },
  "page-groups": { "page-groups.json": "page-groups" },
};
const BOOKS = Object.keys(RECORDS.baseline).map((name) => `seo/${name}`);

export const baselineFiles = (bundle) => {
  const file = read(join(bundle, "baseline-change.json"))?.file, inputs = ["before.json", "baseline-change.json"];
  return BOOKS.includes(file) ? { inputs, output: `../../${basename(file)}` } : { inputs, fault: `baseline-change.json must name ${BOOKS.join(" or ")}.` };
};
const below = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter((one) => !one.isDirectory() && one.name !== ".DS_Store").map((one) => relative(dir, join(one.parentPath, one.name))).sort() : []);

export const articleFiles = (bundle) => ({
  inputs: ["article.md", "record.json", "search-page.json", ...names(bundle, /^(?:record-[\w-]+|quotes)\.json$/), ...below(join(bundle, "readings")).map((name) => `readings/${name}`), ...names(join(bundle, "rounds"), /^\d+\.md$/).map((name) => `rounds/${name}`)],
});

const BELOW = /^(?:\.\.\/){0,8}[^./\\][^\\]*$/;
const EVIDENCE = ["staged", "settled", "look", "seen", "deployment", "live", "submission", "index", "answers"];

export const buildFolder = ({ build, output }) => `../builds/${build ?? output.slice(0, 12)}`;

export const lifecycleFiles = (bundle) => {
  const page = read(join(bundle, "page.json")), held = Object.fromEntries(EVIDENCE.map((name) => [name, read(join(bundle, `${name}.json`))]));
  const from = (folder, on, property, ...names) => (folder ? [{ on, folder, property, names: [...names, "certificate.json"] }] : []);
  const rests = [
    ...from(typeof held.settled?.output === "string" && buildFolder(held.settled), "public-pages", "SEO-LIF-004", "release.json", "policy.json"),
    ...from(page?.article, "article", "SEO-LIF-005", "verdict.json"),
    ...from(page?.schedule, "schedule", "SEO-LIF-008", "release-plan.json"),
    ...from(held.index?.readings, "index-loss", "SEO-LIF-011", "current.json"),
    ...from(held.answers?.audit, "answer-audit", "SEO-LIF-012", "answer-audit.json", "audit.json"),
  ];
  const sources = (Array.isArray(page?.sources) ? page.sources : []).map((path) => `${page.root}/${path}`);
  const inputs = ["page.json", ...names(bundle, /\.json$/).filter((name) => EVIDENCE.includes(name.slice(0, -5))), ...new Set(sources), ...rests.flatMap(({ folder, names: files }) => files.map((name) => `${folder}/${name}`))];
  const far = inputs.find((path) => !BELOW.test(path) || path.replace(/^(?:\.\.\/)+/, "").includes(".."));
  return far ? { inputs: ["page.json"], fault: `${far} must be a path from the record, at most eight folders up.` } : { inputs, rests };
};

export const groupFiles = (bundle) => {
  const approvals = read(join(bundle, "../page-groups.json"))?.approvals;
  const sources = (Array.isArray(approvals) ? approvals : []).map((one) => one?.evidence?.source).filter((path) => typeof path === "string" && path.trim()).map((path) => `../../${path.trim()}`);
  const far = sources.find((path) => !BELOW.test(path) || path.slice(6).includes(".."));
  const inputs = ["../page-groups.json", "../released-pages.txt", ...new Set(sources.filter((path) => existsSync(join(bundle, path))))];
  return far ? { inputs, fault: `${far} must be a file in the site.` } : { inputs };
};

const BY_ID = ["seo.scorecard", "seo.spending"];
const DATED = { outlook: ["multiTimeline.csv"], keywords: ["sources.json", "coverage.json", "phrases.csv"], brief: ["keywords/decisions.json", "keywords/sources.json", "keywords/coverage.json", "keywords/phrases.csv"], "public-pages": ["policy.json"] };

export const reportFiles = (bundle, kinds) => {
  const named = read(join(bundle, "owner-report.json"))?.sources, inputs = ["owner-report.json"], rests = [];
  for (const { folder } of Array.isArray(named) ? named.map((one) => one ?? {}) : []) {
    if (typeof folder !== "string" || !BELOW.test(folder) || folder.replace(/^(?:\.\.\/)+/, "").includes("..")) return { inputs, fault: `${folder} must be a path from the report, at most eight folders up.` };
    const certificate = read(join(bundle, folder, "certificate.json")), on = Object.keys(kinds).find((name) => kinds[name].id === certificate?.kind);
    if (!on || ["baseline", "page-groups", "release", "report"].includes(on)) return { inputs, fault: `${folder} holds no certificate that a report can rest on.` };
    rests.push({ on, folder, property: "SEO-RPT-013", ...(BY_ID.includes(certificate.kind) && { site: certificate.site }) });
    inputs.push(`${folder}/${kinds[on].output}`, `${folder}/certificate.json`, ...(DATED[on] ?? []).map((name) => `${folder}/${name}`).filter((name) => existsSync(join(bundle, name))));
  }
  return { inputs: [...new Set(inputs)], rests };
};

const LISTS = /(?:^|\/)(?:release\.json|published-urls\.txt|released-pages\.txt)$/;

export const briefFiles = (bundle) => {
  const { page, listed } = read(join(bundle, "brief.json")) ?? {};
  if (page !== "new" && page !== "existing") return { inputs: [] };
  if (page === "new" || listed === null || listed === undefined) return { inputs: ["keywords/decisions.json", "keywords/certificate.json"], rests: { on: "keywords", folder: "keywords", property: "SEO-BRF-003" } };
  if (typeof listed !== "string" || !LISTS.test(listed) || !BELOW.test(listed) || listed.replace(/^(?:\.\.\/)+/, "").includes("..")) return { inputs: [], fault: "listed names release.json of the built pages, published-urls.txt or released-pages.txt, as a path from the brief, or is null." };
  return { inputs: [listed] };
};

export const answerFiles = (bundle) => {
  const captures = read(join(bundle, "audit.json"))?.captures, since = read(join(bundle, "answer-audit.json"))?.since;
  const filesOf = (list) => (Array.isArray(list) ? list.map((one) => one?.file).filter((file) => /^[a-z0-9-]+\/[\w-]+\.md$/.test(file)) : []);
  const fixes = read(join(bundle, "fixes.json"))?.fixes, asked = [...new Set((Array.isArray(fixes) ? fixes : []).map((one) => one?.asked).filter((name) => /^answers-[\w-]+$/.test(name)))];
  const later = asked.flatMap((name) => [`../${name}/audit.json`, ...filesOf(read(join(bundle, "..", name, "audit.json"))?.captures).map((file) => `../${name}/${file}`)]);
  const inputs = ["prompts.md", "audit.json", "review.json", "facts.json", ...names(bundle, /^(?:fixes|asks)\.json$/), ...new Set([...filesOf(captures), ...later])];
  if (typeof since !== "string" || !/^answers-[\w-]+$/.test(since)) return { inputs };
  if (!(since < basename(resolve(bundle)))) return { inputs, fault: `${since} is not an earlier audit than ${basename(resolve(bundle))}.` };
  return { inputs: [...inputs, `../${since}/answer-audit.json`, `../${since}/certificate.json`], rests: { on: "answer-audit", folder: `../${since}`, property: "SEO-AEO-009" } };
};
