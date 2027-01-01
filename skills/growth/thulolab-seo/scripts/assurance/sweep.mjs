import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { KINDS } from "./kinds.mjs";
import { legacyOf } from "./legacy.mjs";

const USAGE = "usage: certify.mjs check-all --root <folder> [--kind <kind>] [--site <domain>] [--run <id>]\n       certify.mjs check-all --site <folder>";
const OUTPUTS = new Set(["certificate.json", ...Object.values(KINDS).map(({ output }) => output)]);
const SKIPPED = [".git", "node_modules"];

const bundles = (dir) => {
  const entries = readdirSync(dir, { withFileTypes: true });
  const own = entries.some((entry) => entry.isFile() && OUTPUTS.has(entry.name)) ? [dir] : [];
  return [...own, ...entries.filter((entry) => entry.isDirectory() && !SKIPPED.includes(entry.name)).flatMap((entry) => bundles(join(dir, entry.name)))];
};

const sweep = (root, options, from) => {
  if (!existsSync(root)) { console.error(`FAIL folder\n${root} does not exist.`); return 2; }
  const found = bundles(root), asked = Object.entries(options).flatMap(([name, value]) => [`--${name}`, value]);
  if (!found.length) { console.error(`FAIL certificate\nNo certified output under ${root}.`); return 3; }
  let code = 0, kept = 0;
  for (const dir of found) {
    const answer = spawnSync(process.execPath, [join(import.meta.dirname, "../certify.mjs"), "check", "--bundle", dir, ...asked], { encoding: "utf8" });
    const why = answer.status && legacyOf(dir, from);
    if (answer.status === 0) console.log(`${answer.stdout.trim()}: ${dir}`);
    else if (why) {
      kept += 1;
      console.log(`LEGACY, not certified: ${dir}\n${why}`);
    } else {
      console.error(`${dir}\n${answer.stderr.trim()}`);
      code ||= answer.status ?? 6;
    }
  }
  if (kept) console.log(`${kept} of ${found.length} outputs are LEGACY. Nothing new may rest on them.`);
  return code;
};

const whole = async (site) => {
  const { stopped } = await import("./upgrade-apply.mjs"), { namesOf } = await import("./upgrade-names.mjs"), { config, home, used, work } = namesOf(site);
  if (stopped(work)) { console.error("An upgrade stopped halfway. Run migrate, which finishes it."); return 3; }
  const answers = config?.config.answers && resolve(site, config.config.answers.dir), beside = answers && existsSync(answers) && !(realpathSync(answers) + "/").startsWith(site + "/") && bundles(answers).length;
  return [[site, site], ...(beside ? [[answers, site]] : []), ...(used ? [[realpathSync(home)]] : [])].map(([root, from]) => sweep(root, {}, from)).find(Boolean) ?? 0;
};

const main = async ([, ...args]) => {
  let options;
  try {
    options = parseArgs({ args, options: Object.fromEntries(["root", "site", "kind", "run"].map((name) => [name, { type: "string" }])) }).values;
  } catch (error) { console.error(`${error.message}\n${USAGE}`); return 2; }
  const { root, ...rest } = options;
  if (root) return sweep(resolve(root), rest);
  if (!rest.site || rest.kind || rest.run || !existsSync(rest.site)) { console.error(rest.site && !existsSync(rest.site) ? `${rest.site} does not exist.` : USAGE); return 2; }
  return whole(realpathSync(rest.site));
};

process.exitCode = await main(process.argv.slice(2));
