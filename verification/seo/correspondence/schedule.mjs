import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { judge, propose } from "../../../skills/growth/thulolab-website/assets/kit/scripts/lib/release-plan.ts";
import { allCases } from "./schedule-cases.mjs";

const cases = allCases();
const proved = spawnSync("python3", ["-I", join(import.meta.dirname, "decide-schedule.py"), process.argv[2]], { encoding: "utf8", input: cases.map((one) => JSON.stringify(one)).join("\n") + "\n", maxBuffer: 1 << 28 });
if (proved.status !== 0) throw new Error(proved.stderr);
const answers = proved.stdout.trim().split("\n").map((line) => JSON.parse(line));
if (answers.length !== cases.length) throw new Error(`${answers.length} answers for ${cases.length} cases`);
const planned = (q, from) => {
  const found = propose(q, from);
  return found.entries ? found.entries.map(({ day }) => day) : found.refusal.rule;
};
const differs = cases.findIndex(({ q, m, entries }, i) => JSON.stringify({ judged: judge(q, m, entries)?.rule ?? null, ...(m.action === "schedule" ? { proposed: planned(q, m.from) } : {}) }) !== JSON.stringify(answers[i]));
if (differs >= 0) {
  const { q, m, entries } = cases[differs];
  throw new Error(`differs ${JSON.stringify(cases[differs])}\nproved ${JSON.stringify(answers[differs])}\ncode ${JSON.stringify([judge(q, m, entries), m.action === "schedule" && planned(q, m.from)])}`);
}
const plans = answers.filter(({ proposed }) => proposed !== undefined), made = plans.filter(({ proposed }) => Array.isArray(proposed));
if (!made.length) throw new Error("no case produced a plan, so the planners were not compared");
console.log(`${cases.length} verdicts and ${plans.length} plans compared, ${made.length} of them made, the code and the proved rule agree`);
