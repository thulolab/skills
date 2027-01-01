import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { refreshAnswers } from "../../skills/growth/thulolab-seo/scripts/scorecard/answers-collect.mjs";
import { makeConfig, prompts } from "./scorecard-fixture.mjs";

export const CHECK = join(import.meta.dirname, "../../skills/growth/thulolab-seo/scripts/check-answers.mjs");
export const WORDS = "This answer compares several focus apps and says what each one does well, with prices and limits for each of them. ".repeat(3);
export const promptTable = (list) => "| id | prompt | type | words | lang |\n|---|---|---|---|---|\n" + list.map((p) => `| ${p.id} | ${p.prompt} | ${p.type} | ${p.words} | ${p.lang} |`).join("\n") + "\n";
export function home(more = {}, list = prompts(35, 5)) {
  const root = mkdtempSync(join(tmpdir(), "scorecard-aeo-")), base = join(root, "website"), dir = join(root, "aeo");
  mkdirSync(base, { recursive: true });
  mkdirSync(dir);
  writeFileSync(join(dir, "prompts.md"), promptTable(list));
  const config = makeConfig();
  return { root, base, dir, state: join(root, "state"), config: { ...config, answers: { ...config.answers, repeats: 0, ...more }, budgets: { ...config.budgets, ...more.budgets } } };
}
export const refresh = (h, more = {}) => refreshAnswers({ config: h.config, base: h.base, state: h.state, audit: "2026-12-20", offline: false, say: () => {}, ...more });
export const packOf = (h) => join(h.base, "seo/scorecard/answers/2026-12-20/chatgpt/responses.json");
export const edit = (path, fn) => { const value = JSON.parse(readFileSync(path, "utf8")); fn(value); writeFileSync(path, JSON.stringify(value)); };
export async function filled(change = () => {}) {
  const h = home();
  await refresh(h);
  edit(packOf(h), (pack) => {
    pack.settings.signedIn = false;
    pack.responses.forEach((r, i) => Object.assign(r, { text: WORDS + "See [ours](https://example.com/pricing).".repeat(i < 9 ? 1 : 0), capturedAt: "2026-12-20T10:00:00Z", trace: { complete: i < 22, urls: i < 14 ? ["https://example.com/"] : ["https://other.org/"] } }));
    change(pack);
  });
  await refresh(h);
  return h;
}
export const label = (h, change = () => {}) => {
  const { captures } = JSON.parse(readFileSync(join(h.dir, "answers-2026-12-20/audit.json"), "utf8"));
  const labels = Object.fromEntries(captures.map((c, i) => [c.id, { named: i < 11 ? "yes" : "no", recommended: i < 6 ? "yes" : "no", loss: i < 6 ? null : "not in the running" }]));
  const review = { version: 1, reviewer: "ana", freshContext: true, date: "2026-12-21", labels, checks: [0, 1, 7, 12, 30].map((i) => ({ capture: captures[i].id, by: "ben", named: labels[captures[i].id].named, recommended: labels[captures[i].id].recommended })) };
  change(review, captures);
  writeFileSync(join(h.dir, "answers-2026-12-20/review.json"), JSON.stringify(review));
  writeFileSync(join(h.dir, "answers-2026-12-20/facts.json"), JSON.stringify({ version: 1, assertions: [] }));
  return captures;
};
