import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const names = (dir, pattern) => (existsSync(dir) ? readdirSync(dir).filter((name) => pattern.test(name)).sort() : []);
const read = (path) => {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
};

export const articleFiles = (bundle) => ({
  inputs: ["article.md", "record.json", "search-page.json", ...names(bundle, /^(?:record-[\w-]+|quotes)\.json$/), ...names(join(bundle, "readings"), /\.json$/).map((name) => `readings/${name}`), ...names(join(bundle, "rounds"), /^\d+\.md$/).map((name) => `rounds/${name}`)],
});

export const answerFiles = (bundle) => {
  const captures = read(join(bundle, "audit.json"))?.captures, since = read(join(bundle, "answer-audit.json"))?.since;
  const files = Array.isArray(captures) ? captures.map((one) => one?.file).filter((file) => /^[a-z0-9-]+\/[\w-]+\.md$/.test(file)) : [];
  const inputs = ["prompts.md", "audit.json", "review.json", ...names(bundle, /^(?:facts|fixes|asks)\.json$/), ...new Set(files)];
  if (typeof since !== "string" || !/^answers-[\w-]+$/.test(since)) return { inputs };
  if (!(since < basename(resolve(bundle)))) return { inputs, fault: `${since} is not an earlier audit than ${basename(resolve(bundle))}.` };
  return { inputs: [...inputs, `../${since}/answer-audit.json`, `../${since}/certificate.json`], rests: { on: "answer-audit", folder: `../${since}`, property: "SEO-AEO-009" } };
};
