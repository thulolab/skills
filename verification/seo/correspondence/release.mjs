import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const kit = join(import.meta.dirname, "../../../skills/growth/thulolab-website/assets/kit");
export const source = join(kit, "site/lib/release.ts");
const config = JSON.parse(readFileSync(join(kit, "tests/kit/site.config.json"), "utf8"));
const GATE = "2027-01-03", NOWS = ["2026-12-31", "2027-01-02", "2027-01-03", "2027-01-04"];

const kinds = ["", "queue", "2026-02-30", "soon", "2027-01-02", "2027-01-03", "2027-01-05", "2027-01-06"]
  .flatMap((published) => [true, false].flatMap((draft) => [true, false].map((passed) => ({ published, draft, passed }))));
const worlds = [[], ...kinds.map((kind) => [kind]), ...kinds.flatMap((one, i) => kinds.slice(i + 1).map((other) => [one, other]))];
const page = ({ published, draft }, i) => `---\npath: /${i}/\n${published && `published: ${published}\n`}${draft ? "draft: yes\n" : ""}---\nBody\n`;

const answered = (command, args, input, env = {}) => {
  const made = spawnSync(command, args, { encoding: "utf8", input: JSON.stringify(input), maxBuffer: 1 << 28, env: { ...process.env, SITE_TODAY: NOWS[0], ...env } });
  if (made.status !== 0) throw new Error(made.stderr);
  return JSON.parse(made.stdout);
};

export const sitesIn = (dir) => {
  const roots = worlds.map((articles, n) => {
    const root = join(dir, String(n));
    mkdirSync(join(root, "content"), { recursive: true });
    articles.forEach((article, i) => writeFileSync(join(root, "content", `${i}.md`), page(article, i)));
    writeFileSync(join(root, "reviews.json"), JSON.stringify(Object.fromEntries(articles.flatMap(({ passed }, i) => passed ? [[`content/${i}.md`, "read"]] : []))));
    return root;
  });
  return ["", GATE].map((gate) => {
    const file = join(dir, `config${gate}.json`);
    writeFileSync(file, JSON.stringify({ ...config, release: { reviews: gate && "reviews.json", reviewedFrom: gate } }));
    return { file, cases: worlds.flatMap((articles, n) => NOWS.map((now) => ({ gate, articles, now, root: roots[n] }))) };
  });
};

export const proved = (gates, kernel) => gates.flatMap(({ cases }) => answered("python3", ["-I", join(import.meta.dirname, "decide-release.py"), ...kernel], cases));
export const inCode = (gates, text = readFileSync(source, "utf8")) => {
  const dir = mkdtempSync(join(tmpdir(), "seo-release-kit-")), release = join(dir, "site/lib/release.ts");
  try {
    cpSync(join(kit, "site/lib"), join(dir, "site/lib"), { recursive: true });
    cpSync(join(kit, "scripts/lib/node-version.mjs"), join(dir, "scripts/lib/node-version.mjs"));
    writeFileSync(join(dir, "site.config.json"), JSON.stringify(config));
    writeFileSync(release, text);
    return gates.flatMap(({ file, cases }) => answered(process.execPath, [join(import.meta.dirname, "release-run.mjs"), release], cases, { SITE_CONFIG_FILE: file }));
  } finally {
    rmSync(dir, { recursive: true });
  }
};
export const firstDifference = (one, other) => one.findIndex((answer, i) => JSON.stringify(answer) !== JSON.stringify(other[i]));

if (import.meta.main) {
  const dir = mkdtempSync(join(tmpdir(), "seo-release-"));
  try {
    const gates = sitesIn(dir), right = proved(gates, [process.argv[2]]), code = inCode(gates), at = firstDifference(right, code);
    if (at >= 0) throw new Error(`differs ${JSON.stringify(gates.flatMap(({ cases }) => cases)[at])}\nproved ${JSON.stringify(right[at])}\ncode ${JSON.stringify(code[at])}`);
    console.log(`${right.length} sites of up to 2 articles, the code and the proved rule agree`);
  } finally {
    rmSync(dir, { recursive: true });
  }
}
