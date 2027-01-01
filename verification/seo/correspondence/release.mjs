import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runWithInput } from "../../../scripts/with-input.mjs";

const kit = join(import.meta.dirname, "../../../skills/growth/thulolab-website/assets/kit");
export const source = join(kit, "site/lib/release.ts");
export const paceSource = join(kit, "scripts/lib/release-pace.ts");
const config = JSON.parse(readFileSync(join(kit, "tests/kit/site.config.json"), "utf8"));
const GATE = "2027-01-03", NOWS = ["2026-12-31", "2027-01-02", "2027-01-03", "2027-01-04"];

const kinds = ["", "queue", "2026-02-30", "soon", "2027-01-02", "2027-01-03", "2027-01-05", "2027-01-06"]
  .flatMap((published) => [true, false].flatMap((draft) => ["same", "older", null].map((read) => ({ published, draft, read, text: "same", review: read }))));
const worlds = [[], ...kinds.map((kind) => [kind]), ...kinds.flatMap((one, i) => kinds.slice(i + 1).map((other) => [one, other]))];
const digest = (body) => createHash("sha256").update("\n\n\n" + body).digest("hex").slice(0, 16);
const READ = { same: digest("Body"), older: digest("An older body") };
const page = ({ published, draft }, i) => `---\npath: /${i}/\n${published && `published: ${published}\n`}${draft ? "draft: yes\n" : ""}---\nBody\n`;

const answered = (command, args, input, env = {}) => {
  const made = runWithInput(command, args, JSON.stringify(input), { env: { ...process.env, SITE_TODAY: NOWS[0], ...env } });
  if (made.status !== 0) throw new Error(made.stderr);
  return JSON.parse(made.stdout);
};

export const sitesIn = (dir) => {
  const roots = worlds.map((articles, n) => {
    const root = join(dir, String(n));
    mkdirSync(join(root, "content"), { recursive: true });
    articles.forEach((article, i) => writeFileSync(join(root, "content", `${i}.md`), page(article, i)));
    writeFileSync(join(root, "reviews.json"), JSON.stringify(Object.fromEntries(articles.flatMap(({ read }, i) => read ? [[`content/${i}.md`, { text: READ[read] }]] : []))));
    return root;
  });
  return ["", GATE].map((gate) => {
    const file = join(dir, `config${gate}.json`);
    writeFileSync(file, JSON.stringify({ ...config, release: { reviews: gate && "reviews.json", reviewedFrom: gate } }));
    return { file, cases: worlds.flatMap((articles, n) => NOWS.map((now) => ({ gate, articles, now, root: roots[n] }))) };
  });
};

const TODAY = "2027-01-04", product = (...lists) => lists.reduce((all, list) => all.flatMap((had) => list.map((item) => [...had, item])), [[]]);
const DATES = ["queue", "2027-01-02", TODAY, "2027-01-05", "2027-01-11"], LINES = [null, "2027-01-01", TODAY, "2027-01-05"], YES = [true, false];
const live = (published, line, passed, draft = false, built = true, group = "/a/") => ({ published, line, passed, draft, built, group, text: "same", review: passed ? "same" : null });
const paceCase = (articles, kept = true) => ({ today: TODAY, gate: "2026-01-01", per_day: 1, per_week: 1, kept, articles });
const typedPairs = product(DATES, LINES, YES).map((one) => live(...one));
export const paceCases = () => [
  ...product(DATES, LINES, YES, YES, YES, YES).map(([kept, ...rest]) => paceCase([live(kept, ...rest.slice(0, 4))], rest[4])),
  ...typedPairs.flatMap((one) => typedPairs.flatMap((other) => ["/a/", "/b/"].map((group) => paceCase([one, { ...other, group }])))),
];
export const provedPace = (cases, kernel) => answered("python3", ["-I", join(import.meta.dirname, "decide-release.py"), ...kernel], cases);

export const proved = (gates, kernel) => gates.flatMap(({ cases }) => answered("python3", ["-I", join(import.meta.dirname, "decide-release.py"), ...kernel], cases));
const inKit = (text, paceText, work) => {
  const dir = mkdtempSync(join(tmpdir(), "seo-release-kit-")), release = join(dir, "site/lib/release.ts");
  try {
    cpSync(join(kit, "site/lib"), join(dir, "site/lib"), { recursive: true });
    cpSync(join(kit, "scripts/lib/node-version.mjs"), join(dir, "scripts/lib/node-version.mjs"));
    writeFileSync(join(dir, "site.config.json"), JSON.stringify(config));
    writeFileSync(release, text);
    writeFileSync(join(dir, "scripts/lib/release-pace.ts"), paceText);
    return work((cases, file) => answered(process.execPath, [join(import.meta.dirname, "release-run.mjs"), dir], cases, { SITE_CONFIG_FILE: file }), dir);
  } finally {
    rmSync(dir, { recursive: true });
  }
};
const kitText = (path) => readFileSync(path, "utf8");
export const inCode = (gates, text = kitText(source)) => inKit(text, kitText(paceSource), (ask) => gates.flatMap(({ file, cases }) => ask(cases, file)));
export const paceInCode = (cases, text = kitText(paceSource)) => inKit(kitText(source), text, (ask, dir) => ask(cases, join(dir, "site.config.json")));
export const firstDifference = (one, other) => one.findIndex((answer, i) => JSON.stringify(answer) !== JSON.stringify(other[i]));

if (import.meta.main) {
  const dir = mkdtempSync(join(tmpdir(), "seo-release-"));
  try {
    const gates = sitesIn(dir), right = proved(gates, [process.argv[2]]), code = inCode(gates), at = firstDifference(right, code);
    if (at >= 0) throw new Error(`differs ${JSON.stringify(gates.flatMap(({ cases }) => cases)[at])}\nproved ${JSON.stringify(right[at])}\ncode ${JSON.stringify(code[at])}`);
    const days = paceCases(), rightDays = provedPace(days, [process.argv[2]]), codeDays = paceInCode(days), apart = firstDifference(rightDays, codeDays);
    if (apart >= 0) throw new Error(`differs ${JSON.stringify(days[apart])}\nproved ${JSON.stringify(rightDays[apart])}\ncode ${JSON.stringify(codeDays[apart])}`);
    console.log(`${days.length} sets of live days, recorded lines and full weeks, the code and the proved rule agree`);
    console.log(`${right.length} sites of up to 2 articles, the code and the proved rule agree`);
  } finally {
    rmSync(dir, { recursive: true });
  }
}
