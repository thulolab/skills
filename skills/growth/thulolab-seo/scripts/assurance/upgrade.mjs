import { spawnSync } from "node:child_process";
import { constants, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { WINDOW } from "../scorecard/budget.mjs";
import { lock } from "../scorecard/lock.mjs";
import { InvalidData, UsageError, writeJson } from "../scorecard/util.mjs";
import { pinned, PLACES, readRecord, RECORD, shaOf } from "./legacy.mjs";
import { apply, finish, Stop, stopped } from "./upgrade-apply.mjs";
import { surveyKit } from "./upgrade-kit.mjs";
import { namesOf } from "./upgrade-names.mjs";
import { foldersIn, stageAnswers, surveyAnswers, surveyArticles, surveyCertificates, surveyLinks, surveyRecords } from "./upgrade-records.mjs";
import { holdsAsks, neverUpgraded, surveyState } from "./upgrade-state.mjs";

const CERTIFY = join(import.meta.dirname, "../certify.mjs");
const USAGE = `usage: certify.mjs doctor --site <folder> [--domain <domain>]
       certify.mjs migrate --site <folder> [--dry-run] [--domain <domain>] [--by <name>] [--live <sitemap or list of addresses>]`;
const text = { type: "string" };
const TELLS = { ready: "can be upgraded now", current: "is up to date", legacy: "stays readable and is not certified", unknown: "is ambiguous and is not guessed", open: "waits for you", unsupported: "is not a format this version reads" };

const localDay = (now) => { const at = new Date(now); return [at.getFullYear(), at.getMonth() + 1, at.getDate()].map((part) => String(part).padStart(2, "0")).join("-"); };
const run = (script, args) => {
  const answer = spawnSync(process.execPath, [script, ...args], { encoding: "utf8", maxBuffer: 1 << 26 });
  return { code: answer.status ?? 6, why: (answer.stderr || answer.error?.message || "").trim().split("\n").slice(0, 3).join(" "), answer };
};
const certify = (...args) => {
  const answer = run(CERTIFY, args);
  if (answer.code === 4 && answer.why.startsWith("FAIL checker")) throw new Stop(4, `This copy of the skill is damaged or half installed, so nothing was decided.\n${answer.why}`);
  if (answer.code === 6) throw new Stop(6, `The checker did not run, so nothing was decided.\n${answer.why}`);
  return answer;
};

const madeAt = (path) => {
  const stamp = /(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)/.exec(basename(path));
  return Math.min(lstatSync(path).mtimeMs, stamp ? Date.UTC(stamp[1], stamp[2] - 1, ...stamp.slice(3)) : Infinity);
};
const WORKING = /^lock(\.|$)/;
const olderThan = (root, moment) => foldersIn(root).filter((dir) => dir !== join(root, "upgrade")).flatMap((dir) => readdirSync(dir, { withFileTypes: true }).filter((entry) => !entry.isDirectory() && !WORKING.test(entry.name)).map(({ name }) => join(dir, name))).find((path) => madeAt(path) < moment);
const RESTORE = { site: "Restore it from git or a backup, or take over the commit that holds it", state: "Restore it from a backup of that folder. Without one, move the folder away, and the next scorecard run starts a new one" };
const ASKS = ` The paid asks go with it, so the budget would count from nothing: set no paid budget in the site until the newest of them is more than ${WINDOW} days old`;

function recordsOf(site, state, work) {
  const at = { site: join(site, PLACES.site, RECORD), ...(state ? { state: join(state, PLACES.state, RECORD) } : {}) }, records = {};
  for (const [root, path] of Object.entries(at)) try { records[root] = readRecord(path); } catch (error) { throw new Stop(4, `${path} cannot be used: ${error.message}`); }
  const past = records.site ? null : spawnSync("git", ["log", "-1", "--format=%h", "--", join(PLACES.site, RECORD)], { cwd: site, encoding: "utf8" }).stdout?.trim();
  if (past) throw new Stop(1, `${at.site} existed at commit ${past}. It is written once, so that new work cannot be called legacy. Restore it from git.`);
  const kept = stopped(work) ? null : Object.keys(at).find((root) => !records[root] && existsSync(join(dirname(at[root]), "originals")));
  if (kept) throw new Stop(1, `${at[kept]} is gone. The folder originals/ beside it shows that an upgrade wrote it, and nobody can tell now what stood on it. ${RESTORE[kept]}.${kept === "state" && holdsAsks(state) ? `${ASKS}.` : ""}`);
  const first = records.site ?? records.state, [lost] = Object.keys(at).filter((root) => first && !records[root]);
  const older = lost && !(lost === "state" && neverUpgraded(state, foldersIn(state))) && olderThan({ site, state }[lost], Date.parse(first.at ?? `${first.started}T23:59:59.999`));
  if (older) throw new Stop(1, `${at[lost]} is gone. ${older} is older than the upgrade of ${first.started}, so that list was written, and nobody can tell now what stood on it. ${RESTORE[lost]}.${lost === "state" && holdsAsks(state) ? `${ASKS}.` : ""}`);
  return { at, records };
}

function jobOf(site, options) {
  const { config, domain, name, home, used, work } = namesOf(site, options.domain), state = used ? realpathSync(home) : null;
  const { at, records } = recordsOf(site, state, work), stage = mkdtempSync(join(realpathSync(tmpdir()), "seo-upgrade-")), now = new Date().toISOString();
  const items = [], changes = new Map(), fresh = { site: [], state: [] }, rootOf = (path) => (state && (path + "/").startsWith(state + "/") ? "state" : "site"), baseOf = (root) => (root === "state" ? state : site);
  const staged = (path) => join(stage, "tree", relative("/", path));
  const copyTo = (from, to, wanted = () => true) => { mkdirSync(dirname(to), { recursive: true }); cpSync(from, to, { recursive: true, mode: constants.COPYFILE_FICLONE, filter: (path) => ![".git", "node_modules"].includes(basename(path)) && wanted(path) }); };
  const say = (status, path, why) => items.push({ status, path, why: why.replaceAll(join(stage, "tree"), "") });
  return {
    site, state, work, name, domain, config, records, stage, now, items, changes, fresh, at, baseOf, staged, copyTo, say, certify, run, by: options.by?.trim(), live: options.live && resolve(options.live), today: localDay(now), notes: { site: {}, state: {} },
    copyIn: (path) => copyTo(path, staged(path), (one) => !changes.has(one)),
    forget: (path) => { rmSync(staged(path), { force: true }); if (existsSync(path)) copyTo(path, staged(path)); },
    change: (...paths) => { for (const path of paths) changes.set(path, staged(path)); },
    legacy(dir, output, why) {
      const root = rootOf(dir), record = records[root] ?? (records.site || records.state ? { legacy: [] } : null), path = output ? join(dir, output) : dir;
      if (!output) { say("legacy", path, why); return; }
      if (record && !pinned(baseOf(root), record, dir, output)) { say("open", path, `${why}. It was made after the upgrade, so it is not legacy`); return; }
      if (!record) fresh[root].push({ path: relative(baseOf(root), dir), output, digest: shaOf(path), why: why.replaceAll(join(stage, "tree"), "").replaceAll(baseOf(root) + "/", "") });
      say("legacy", path, why);
    },
  };
}

function survey(job) {
  surveyLinks(job);
  const folders = foldersIn(job.site);
  if (job.state) surveyState(job);
  if (job.state) surveyCertificates(job, [job.state, ...["reports", "spending"].map((name) => join(job.state, name)).filter(existsSync).flatMap(foldersIn)]);
  surveyCertificates(job, stageAnswers(job, folders));
  surveyAnswers(job, job.config);
  surveyArticles(job, folders);
  surveyKit(job);
  surveyRecords(job, folders);
}

function planned(job) {
  const keepOf = (root, path, before) => join(dirname(job.at[root]), "originals", `${before.slice(0, 12)}-${basename(path)}`);
  const roots = Object.keys(job.at), changes = [...job.changes].map(([target, from]) => {
    const before = shaOf(target), root = job.state && target.startsWith(job.state + "/") ? "state" : "site";
    return { root, target, from, before, keep: before === null ? null : keepOf(root, target, before) };
  });
  for (const root of roots) {
    const held = job.records[root], own = changes.filter((change) => change.root === root);
    if (held && !own.length) continue;
    const local = (path) => relative(job.baseOf(root), path), target = job.at[root], from = join(job.stage, `${root}-record.json`);
    const entry = { on: job.today, changed: own.map(({ target: path, from: next, before, keep }) => ({ path: local(path), before, after: shaOf(next), kept: keep && local(keep) })) };
    writeJson(from, { version: 1, place: PLACES[root], started: job.today, at: job.now, from: versionOf(job), legacy: job.fresh[root], ...held, ...job.notes[root], upgrades: [...(held?.upgrades ?? []), entry] });
    const before = shaOf(target);
    changes.push({ root, target, from, before, keep: before === null ? null : keepOf(root, target, before) });
  }
  return changes;
}

const versionOf = (job) => job.records.site?.from ?? (job.sealed ? "a release that issued certificates" : "before certificates, or none yet");

function told(job, done) {
  const started = job.records.site?.started ?? (done ? job.today : null), tells = done ? { ...TELLS, ready: "was upgraded" } : TELLS;
  const lines = [`${job.site}${job.domain ? ` (${job.domain})` : ""}: ${started ? `upgraded on ${started}` : "not upgraded yet"}. Records found then: ${versionOf(job)}`, `scorecard state: ${job.state ?? "none"}`];
  for (const [status, meaning] of Object.entries(tells)) {
    const own = job.items.filter((item) => item.status === status);
    if (own.length) lines.push(`\n${own.length} ${done && status === "ready" ? "DONE" : status.toUpperCase()}, ${meaning}:`, ...own.map(({ path, why }) => `  ${path}\n    ${why}`));
  }
  return lines.join("\n");
}

const codeOf = (job, done) => {
  const has = (status) => job.items.some((item) => item.status === status);
  if (has("unsupported")) return 4;
  return has("open") || (!done && has("ready")) ? 3 : 0;
};

function alone(home, work) {
  mkdirSync(home, { recursive: true, mode: 0o700 });
  const folders = [home, join(home, "audits")].filter(existsSync), held = [];
  try {
    for (const folder of folders) {
      const one = lock(folder);
      if (!one.ok) throw new Stop(1, `Another process is writing in ${folder}. Nothing was changed. Run migrate again when it ends.`);
      held.push(one);
    }
    return work();
  } finally { for (const one of held.reverse()) one.release(); }
}

function look(site, options) {
  const job = jobOf(site, options);
  try {
    if (stopped(job.work)) throw new Stop(3, `An upgrade stopped halfway. Run migrate, which finishes it from ${job.work}.`);
    survey(job);
    console.log(told(job));
    if (options["dry-run"]) {
      const changes = planned(job);
      console.log(changes.length ? `\nmigrate would write ${changes.length} files:\n${changes.map(({ target, before }) => `  ${before ? "replace" : "create "} ${target}`).join("\n")}\nNothing was written.` : "\nNothing to write.");
    }
    return codeOf(job, false);
  } finally { rmSync(job.stage, { recursive: true, force: true }); }
}

function migrate(site, options) {
  const { home, work } = namesOf(site, options.domain);
  return alone(home, () => {
    if (stopped(work)) console.log(`Finished the upgrade that had stopped: ${finish(work)} files checked.\n`);
    rmSync(work, { recursive: true, force: true });
    const job = jobOf(site, options);
    try {
      survey(job);
      const changes = planned(job);
      const count = changes.length ? apply(job.work, site, changes) : 0;
      console.log(told(job, true));
      console.log(count ? `\nWrote ${count} files. Every file that was replaced is kept under originals/ beside ${Object.values(job.at).join(" and ")}.` : "\nNothing to change.");
      return codeOf(job, true);
    } finally { rmSync(job.stage, { recursive: true, force: true }); }
  });
}

function main([command, ...args]) {
  let options;
  try {
    options = parseArgs({ args, options: { site: text, domain: text, ...(command === "migrate" ? { "dry-run": { type: "boolean" }, by: text, live: text } : {}) } }).values;
  } catch (error) { throw new Stop(2, `${error.message}\n${USAGE}`); }
  if (!options.site) throw new Stop(2, USAGE);
  for (const path of [options.site, options.live].filter(Boolean)) if (!existsSync(path)) throw new Stop(2, `${path} does not exist.`);
  const site = realpathSync(options.site);
  return command === "doctor" || options["dry-run"] ? look(site, options) : migrate(site, options);
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof Stop) && !(error instanceof InvalidData) && !(error instanceof UsageError)) throw error;
  console.error(error.message);
  process.exitCode = error instanceof Stop ? error.code : 2;
}
