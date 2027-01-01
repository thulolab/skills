#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";

const here = import.meta.dirname;
const REPORT = "owner-report.md", CERTIFICATE = "certificate.json";
const USAGE = `usage: owner-report.mjs facts --source <certified folder> [--site <domain>]
       owner-report.mjs write --bundle <report folder> --site <domain> [--as-of <date>]
       owner-report.mjs explain --bundle <report folder> [<id>]
       owner-report.mjs list --root <folder>`;

class Stop extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

const certify = (...args) => spawnSync(process.execPath, [join(here, "certify.mjs"), ...args], { encoding: "utf8" });
const certified = (bundle, ...more) => {
  const answer = certify("check", "--bundle", bundle, ...more);
  if (answer.status !== 0) throw new Stop(answer.stderr.trim(), answer.status ?? 6);
  return JSON.parse(readFileSync(join(bundle, CERTIFICATE), "utf8"));
};
const ask = (bundle, site, asOf, flag) => {
  const answer = spawnSync("python3", ["-I", "-B", join(here, "assurance/reports.py"), bundle, "--as-of", asOf, "--site", site, flag], { encoding: "utf8", maxBuffer: 1 << 26 });
  const told = answer.stdout?.startsWith("{") ? JSON.parse(answer.stdout) : { message: answer.stderr || answer.error?.message };
  if (answer.status !== 0) throw new Stop(`FAIL ${told.property ?? "record"}\n${told.message}`, answer.status ?? 6);
  return told;
};
const today = () => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
};
const save = (path, text) => {
  const draft = `${path}.${process.pid}`;
  writeFileSync(draft, text, { flag: "wx" });
  renameSync(draft, path);
};

const facts = ({ source, site }) => {
  const folder = resolve(source), { site: own, asOf } = certified(folder);
  const { kind, site: host, day, facts: found, unknown } = ask(folder, site ?? own, asOf, "--facts");
  console.log(JSON.stringify({ kind, site: host, day, facts: found, unknown }, null, 2));
};

const write = ({ bundle, site, "as-of": asOf = today() }) => {
  const folder = resolve(bundle), path = join(folder, REPORT), held = existsSync(path) ? readFileSync(path, "utf8") : null;
  if (held !== null && !existsSync(join(folder, CERTIFICATE))) throw new Stop(`${path} has no certificate, so this tool may not have written it. Move it away first.`, 2);
  save(path, ask(folder, site, asOf, "--draft").text);
  const issued = certify("issue", "--kind", "report", "--bundle", folder, "--site", site, "--run", basename(folder), "--as-of", asOf);
  if (issued.status !== 0) {
    if (held === null) rmSync(path);
    else save(path, held);
    throw new Stop(issued.stderr.trim(), issued.status ?? 6);
  }
  console.log(issued.stdout.trim());
};

const origin = (claim) => {
  if (claim.from) return `From ${claim.from} (${claim.kind}, run ${claim.run}, ${claim.read ? `read on ${claim.read}` : "without a reading day"}), statement "${claim.say}" about ${claim.about}.`;
  if (claim.evidence) return `Decided by ${claim.decided}. Evidence: ${claim.evidence.join(", ")}${claim.judgement ? `, judgement ${claim.judgement}` : ""}.${claim.review ? ` Review ${claim.review}: ${claim.reviewed}.` : ""}`;
  return `Typed by ${claim.writer} and read by ${claim.reader}. No record stands behind it.`;
};
const explain = ({ bundle }, [id]) => {
  const folder = resolve(bundle), { site, asOf } = certified(folder, "--kind", "report");
  const { claims } = ask(folder, site, asOf, "--explain"), shown = claims.filter((claim) => !id || claim.id === id);
  if (!shown.length) throw new Stop(`${id} is not in this report. It has ${claims.map((claim) => claim.id).join(", ")}.`, 2);
  console.log(shown.map((claim) => `${claim.id} [${claim.class}] ${claim.text}\n  ${origin(claim)}`).join("\n"));
};

const list = ({ root }) => {
  let refused = 0;
  const visit = (folder) => {
    const entries = readdirSync(folder, { withFileTypes: true }), names = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
    const ours = names.includes("owner-report.json"), other = !ours && names.includes(CERTIFICATE);
    if (ours) {
      const answer = certify("check", "--kind", "report", "--bundle", folder);
      if (answer.status !== 0) refused += 1;
      console.log(answer.status === 0 ? `CERTIFIED ${join(folder, REPORT)}` : `REFUSED ${join(folder, REPORT)}: ${answer.stderr.trim().replaceAll("\n", " ")}`);
    }
    if (other) return;
    for (const name of names.filter((one) => one.endsWith(".md") && !(ours && one === REPORT))) console.log(`LEGACY ${join(folder, name)}: free prose, nothing in it was checked`);
    for (const entry of entries) if (entry.isDirectory() && ![".git", "node_modules"].includes(entry.name)) visit(join(folder, entry.name));
  };
  visit(resolve(root));
  if (refused) throw new Stop(`${refused} report(s) refused`, 1);
};

const COMMANDS = { facts: [facts, "source"], write: [write, "bundle", "site"], explain: [explain, "bundle"], list: [list, "root"] };

try {
  const { values, positionals: [name, ...rest] } = parseArgs({ allowPositionals: true, options: Object.fromEntries(["source", "bundle", "site", "as-of", "root"].map((key) => [key, { type: "string" }])) });
  const [run, ...needs] = Object.hasOwn(COMMANDS, name ?? "") ? COMMANDS[name] : [];
  if (!run || needs.some((key) => !values[key]) || rest.length > (name === "explain" ? 1 : 0)) throw new Stop(USAGE, 2);
  run(values, rest);
} catch (error) {
  console.error(error instanceof Stop ? error.message : `${error.message}\n${USAGE}`);
  process.exitCode = error.code > 0 ? error.code : 2;
}
