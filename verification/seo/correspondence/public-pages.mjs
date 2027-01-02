import { join } from "node:path";
import { runWithInput } from "../../../scripts/with-input.mjs";
import { judge } from "../../../skills/growth/thulolab-website/assets/kit/scripts/lib/public-pages.ts";
import { allCases, digestOf } from "./public-pages-cases.mjs";

const cases = allCases();
const proved = runWithInput("python3", ["-I", join(import.meta.dirname, "decide-public-pages.py"), process.argv[2]], cases.map((one) => JSON.stringify(one)).join("\n") + "\n");
if (proved.status !== 0) throw new Error(proved.stderr);
const answers = proved.stdout.trim().split("\n").map((line) => JSON.parse(line));
if (answers.length !== cases.length) throw new Error(`${answers.length} answers for ${cases.length} cases`);
const first = ({ policy, release }) => { const fault = judge(policy, release, digestOf(release.build.files))[0]; return fault ? [fault.rule, fault.at] : null; };
const differs = cases.findIndex((one, i) => JSON.stringify(first(one)) !== JSON.stringify(answers[i]));
if (differs >= 0) throw new Error(`case ${differs}: the kit says ${JSON.stringify(first(cases[differs]))} and the proved rule ${JSON.stringify(answers[differs])}\n${JSON.stringify(cases[differs])}`);
const rules = new Set(answers.map((one) => one?.[0] ?? "Accepted"));
console.log(`the kit and the proved rule agree on ${cases.length} releases, ${rules.size - 1} rules reached`);
