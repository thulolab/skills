import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { KINDS } from "./assurance/kinds.mjs";
import { yesesBeside, yesesRenewed } from "./assurance/yeses.mjs";

const here = import.meta.dirname;
const CERTIFICATE = "certificate.json";
const AROUND = { doctor: "upgrade.mjs", migrate: "upgrade.mjs", "check-all": "sweep.mjs" };
const EXIT = { rejected: 1, malformed: 2, stale: 3, unsupported: 4, unavailable: 5, crashed: 6 };

class Refusal extends Error {
  constructor(code, label, message, fix) {
    super([`FAIL ${label}`, message, fix].filter(Boolean).join("\n"));
    this.code = EXIT[code];
  }
}

const sha = (data) => createHash("sha256").update(data).digest("hex");
const filled = (value) => typeof value === "string" && value.trim() === value && value !== "";

const today = () => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
};

const realDay = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

const readBytes = (path, code, label, fix) => {
  if (!existsSync(path) || !lstatSync(path).isFile()) throw new Refusal(code, label, `${path} is missing or is not a plain file.`, fix);
  return readFileSync(path);
};

const readJson = (path, bytes) => {
  try {
    return JSON.parse(bytes);
  } catch (error) {
    throw new Refusal("malformed", "record", `${path} is not JSON: ${error.message}`);
  }
};

const manifestOf = (name) => {
  const path = join(here, "assurance/manifest", `${name}.json`);
  return readJson(path, readBytes(path, "unsupported", "checker", "Reinstall the skill."));
};

const LEFT_BY_TOOLS = ["__pycache__", ".DS_Store"];
const allListed = () => {
  const names = ["around", ...Object.values(KINDS).map(({ id }) => id.replace(/^seo\./, ""))];
  const listed = new Set(names.flatMap((name) => [`assurance/manifest/${name}.json`, ...Object.keys(manifestOf(name).checker.files)]));
  const held = (dir) => readdirSync(dir, { withFileTypes: true }).filter(({ name }) => !LEFT_BY_TOOLS.includes(name)).flatMap((entry) => entry.isDirectory() ? held(join(dir, entry.name)) : [relative(here, join(dir, entry.name))]);
  const extra = held(join(here, "assurance")).filter((name) => !listed.has(name));
  if (extra.length) throw new Refusal("unsupported", "checker", `${extra.join(", ")} did not come with the skill, and a file there can change what the checker does.`, "Remove it, or remove the skill and install it again. Then issue the certificate again.");
};

const installed = (kind) => {
  allListed();
  const entry = manifestOf(kind.id.replace(/^seo\./, ""));
  if (entry.schema !== 2 || entry.kind !== kind.id) throw new Refusal("unsupported", "checker", `This install has no checker for ${kind.id}.`, "Update the skill.");
  for (const [name, digest] of Object.entries({ ...manifestOf("around").checker.files, ...entry.checker.files })) {
    const file = join(here, name);
    if (!existsSync(file) || sha(readFileSync(file)) !== digest) throw new Refusal("unsupported", "checker", `${name} is not the released checker file.`, "Reinstall the skill, then issue the certificate again.");
  }
  return entry;
};

const listing = (folder, fix) => {
  if (!existsSync(folder)) throw new Refusal("unavailable", "bundle", `${folder} is missing.`, fix);
  const names = readdirSync(folder).sort((a, b) => a < b ? -1 : 1);
  return JSON.stringify(names.map((name) => ({ name, digest: sha(readBytes(join(folder, name), "unavailable", "bundle", fix)) })));
};

const resting = ({ on, folder, property, site: own }, bundle, site) => {
  try {
    return check(join(bundle, folder), { kind: on, site: own ?? site });
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    const refusal = new Refusal("stale", property, `${folder}/ has no valid certificate, so nothing may rest on it.\n${error.message}`);
    refusal.code = error.code;
    throw refusal;
  }
};

const shaped = (kind, bundle) => {
  const { fault, ...shape } = kind.shape?.(bundle) ?? {};
  if (fault) throw new Refusal("malformed", "record", fault, kind.fix);
  return { ...kind, ...shape };
};

const judge = (asked, entry, bundle, record, beside = yesesBeside) => {
  const kind = shaped(asked, bundle);
  const bases = [kind.rests ?? []].flat().map((rest) => resting(rest, bundle, record.site));
  const names = [...kind.inputs, kind.output];
  const bytes = Object.fromEntries(names.map((name) => [name, readBytes(join(bundle, name), "unavailable", "bundle", kind.fix)]));
  const inputs = [...kind.inputs];
  if (kind.lists) {
    inputs.push(`${kind.lists}.json`);
    bytes[inputs.at(-1)] = listing(join(bundle, kind.lists), kind.fix);
  }
  const home = mkdtempSync(join(tmpdir(), "seo-certify-")), dir = join(home, ...Array(8).fill("up"), "bundle");
  try {
    for (const name of Object.keys(bytes)) {
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), bytes[name]);
    }
    if (kind.yeses) writeFileSync(join(dirname(dir), "yeses.json"), JSON.stringify(beside(bundle)));
    const answer = spawnSync("python3", ["-I", "-B", "-X", `pycache_prefix=${join(home, "cache")}`, ...kind.command(dir, record, ...bases)], { encoding: "utf8", timeout: 300000, maxBuffer: 1 << 24 });
    let verdict;
    try {
      verdict = JSON.parse(answer.stdout);
    } catch {
      verdict = {};
    }
    const agreed = { accepted: 0, rejected: 1, malformed: 2 }[verdict.verdict];
    if (answer.error || agreed === undefined || agreed !== answer.status) throw new Refusal("crashed", "checker", `The checker did not finish: ${answer.error?.message ?? (answer.stderr?.trim().split("\n").at(-1) || `exit ${answer.status}`)}`, "It needs Python 3.9 or newer as python3.");
    if (agreed === 2) throw new Refusal("malformed", "record", verdict.message.replaceAll(dir + "/", "").replaceAll(dirname(dir) + "/", "../"), kind.fix);
    if (agreed === 1) throw new Refusal("rejected", verdict.property, verdict.message, kind.fix);
  } finally {
    rmSync(home, { recursive: true });
  }
  return {
    schema: 1,
    kind: kind.id,
    site: record.site,
    run: record.run,
    target: record.target,
    asOf: record.asOf,
    specification: entry.specification,
    policyDigest: entry.policyDigest,
    checker: { version: entry.checker.version, digest: entry.checker.digest },
    inputs: inputs.map((path) => ({ path, digest: sha(bytes[path]) })),
    output: { path: kind.output, digest: sha(bytes[kind.output]) },
    properties: entry.properties,
    result: "CERTIFIED",
  };
};

const checkRecord = (kind, record) => {
  if (!filled(record.site) || !/^[a-z0-9._-]+$/.test(record.site)) throw new Refusal("malformed", "record", "Name the site as a bare lower-case domain, such as example.com.");
  if (!filled(record.run)) throw new Refusal("malformed", "record", "Name the run.");
  if (record.target !== null && !filled(record.target)) throw new Refusal("malformed", "record", "The target must be a page URL.");
  if (record.target !== null && !kind.targeted) throw new Refusal("malformed", "record", `${kind.id} takes no --target.`);
  if (!realDay(record.asOf)) throw new Refusal("malformed", "record", "The as-of date must be a real YYYY-MM-DD date.");
  if (record.asOf > today()) throw new Refusal("rejected", kind.future, `The as-of date ${record.asOf} is in the future.`);
  return record;
};

const renewed = (kind, bundle, record) => {
  const { kind: was, certificate } = stored(bundle), other = ["site", "run", "target", "asOf"].filter((key) => certificate[key] !== record[key]);
  if (was !== kind || other.length) throw new Refusal("stale", "certificate", `--renew gives the same certificate again, and the one here differs in ${other.join(", ") || "kind"}.`, "Issue a new one without --renew.");
  return (fresh) => {
    const now = new Map([...fresh.inputs, fresh.output].map(({ path, digest }) => [path, digest])), changed = [...certificate.inputs, certificate.output].filter(({ path, digest }) => now.get(path) !== digest).map(({ path }) => path);
    if (changed.length) throw new Refusal("stale", "certificate", `${changed.join(", ")} changed after the certificate was issued, so it cannot be renewed.`, "Check what changed, then issue a new one without --renew.");
  };
};

const issue = (kind, bundle, options) => {
  const record = checkRecord(kind, { site: options.site, run: options.run, target: options.target ?? null, asOf: options["as-of"] ?? today() });
  const same = options.renew ? renewed(kind, bundle, record) : null, certificate = judge(kind, installed(kind), bundle, record, (at) => (same ? yesesRenewed(at, record.asOf) : yesesBeside(at, today())));
  same?.(certificate);
  const path = join(bundle, CERTIFICATE);
  const draft = `${path}.${process.pid}`;
  writeFileSync(draft, JSON.stringify(certificate, null, 2) + "\n", { flag: "wx" });
  renameSync(draft, path);
  console.log(`CERTIFIED ${certificate.kind} for ${certificate.site}, run ${certificate.run}: ${path}`);
};

const stored = (bundle) => {
  const path = join(bundle, CERTIFICATE);
  const certificate = readJson(path, readBytes(path, "stale", "certificate", "Issue one with: certify.mjs issue --kind <kind> --bundle <folder> --site <domain> --run <id>"));
  const kind = Object.values(KINDS).find(({ id }) => id === certificate?.kind);
  if (!kind || certificate.schema !== 1) throw new Refusal("unsupported", "certificate", `${path} has an unsupported kind or schema.`);
  return { kind, certificate };
};

const check = (bundle, options) => {
  const { kind, certificate } = stored(bundle);
  if (options.kind && KINDS[options.kind] !== kind) throw new Refusal("stale", "certificate", `The certificate is for ${certificate.kind}.`);
  for (const key of ["site", "run"]) if (options[key] !== undefined && options[key] !== certificate[key]) throw new Refusal("stale", "certificate", `The certificate belongs to ${key} ${certificate[key]}, not ${options[key]}.`, kind.fix);
  const entry = installed(kind);
  const { site, run, target, asOf } = certificate;
  const fresh = judge(kind, entry, bundle, checkRecord(kind, { site, run, target, asOf }));
  const changed = [...new Set([...Object.keys(fresh), ...Object.keys(certificate)])].filter((key) => !isDeepStrictEqual(fresh[key], certificate[key]));
  if (changed.length) throw new Refusal("stale", `certificate of ${entry.specification.id}`, `These parts changed after the certificate was issued: ${changed.join(", ")}.`, "Check what changed, then issue a new certificate.");
  return certificate;
};

const describe = (certificate) => `CERTIFIED ${certificate.kind} for ${certificate.site}, run ${certificate.run}, as of ${certificate.asOf}`;

const explain = (bundle, options) => {
  const certificate = check(bundle, options);
  const { kind } = stored(bundle);
  console.log([
    describe(certificate),
    kind.covers(JSON.parse(readFileSync(join(bundle, kind.told ?? kind.output), "utf8")), certificate),
    `Proved rules applied: ${certificate.properties.join(", ")} (${certificate.specification.id} version ${certificate.specification.version}).`,
    `Taken on trust: ${kind.trusts}.`,
    `Not claimed: ${kind.unclaimed}.`,
  ].join("\n"));
};

const main = () => {
  if (Object.hasOwn(AROUND, process.argv[2] ?? "")) return spawnSync(process.execPath, [join(here, "assurance", AROUND[process.argv[2]]), ...process.argv.slice(2)], { stdio: "inherit" }).status ?? EXIT.crashed;
  let parsed;
  try {
    parsed = parseArgs({ allowPositionals: true, options: { ...Object.fromEntries(["kind", "bundle", "site", "run", "target", "as-of"].map((name) => [name, { type: "string" }])), renew: { type: "boolean" } } });
  } catch (error) {
    throw new Refusal("malformed", "command", error.message);
  }
  const { values: options, positionals } = parsed;
  const [command, ...rest] = positionals;
  const needs = { issue: ["kind", "bundle", "site", "run"], check: ["bundle"], explain: ["bundle"] }[command];
  const missing = needs?.filter((name) => !options[name]);
  if (!needs || rest.length || missing.length || (options.renew && command !== "issue") || (options.kind && !Object.hasOwn(KINDS, options.kind))) {
    throw new Refusal("malformed", "command", `usage: ${basename(import.meta.filename)} issue --kind <${Object.keys(KINDS).join("|")}> --bundle <folder> --site <domain> --run <id> [--target <url>] [--as-of <date>] [--renew]\n       check | explain --bundle <folder> [--kind <kind>] [--site <domain>] [--run <id>]\n       check-all --root <folder> | --site <folder>\n       doctor | migrate [--dry-run] --site <folder>`);
  }
  const bundle = resolve(options.bundle);
  if (command === "issue") issue(KINDS[options.kind], bundle, options);
  if (command === "check") console.log(describe(check(bundle, options)));
  if (command === "explain") explain(bundle, options);
  return 0;
};

try {
  process.exitCode = main();
} catch (error) {
  console.error(error instanceof Refusal ? error.message : `FAIL checker\n${error.stack}`);
  process.exitCode = error instanceof Refusal ? error.code : EXIT.crashed;
}
