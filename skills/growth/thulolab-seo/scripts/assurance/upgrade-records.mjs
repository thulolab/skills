import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { linksIn, walk } from "./bundles.mjs";
import { KINDS } from "./kinds.mjs";
import { OUTPUTS, PLACES, shaOf, unsealed } from "./legacy.mjs";
import { Stop } from "./upgrade-apply.mjs";
import { personOf } from "../person.mjs";

const CERTIFICATE = "certificate.json";
const CHECKS = join(import.meta.dirname, "../check-answers.mjs");
const kindOf = (id) => Object.entries(KINDS).find(([, kind]) => kind.id === id);
const byDepth = (a, b) => b.split("/").length - a.split("/").length || (a < b ? -1 : 1);
const RESTS = { "seo.experiment": 1, "seo.brief": 1, "seo.answer-audit": 1, "seo.lifecycle": 2, "seo.report": 3 };
const rankOf = ({ dir, sealed }) => (sealed && RESTS[parsed(join(dir, CERTIFICATE))?.kind]) || 0;
const parsed = (path) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return null; } };

const yesOf = (dir) => {
  const yes = parsed(join(dir, CERTIFICATE))?.kind === KINDS.quote.id ? parsed(join(dir, KINDS.quote.output))?.approval : null;
  const { targets, ...scope } = yes?.scope ?? {};
  return yes ? JSON.stringify([personOf(yes.by), yes.on, yes.currency, yes.total, [targets].flat().sort(), Object.entries(scope).sort()]) : null;
};
const sharingYes = (dirs) => {
  const yeses = new Map(dirs.map((dir) => [dir, yesOf(dir)]));
  return (dir) => dirs.filter((one) => one !== dir && yeses.get(dir) && yeses.get(one) === yeses.get(dir));
};

const lookAt = (root) => walk(root, (path) => Object.values(PLACES).some((place) => path.endsWith("/" + place)));
export const foldersIn = (root) => lookAt(root).folders;
const answersOf = (job) => (job.config?.config.answers ? resolve(job.site, job.config.config.answers.dir) : join(job.site, "aeo"));

export function surveyLinks(job) {
  const own = [answersOf(job), job.state].filter((dir) => dir && existsSync(dir)), links = [...new Set([job.site, ...own].flatMap((dir) => lookAt(dir).links))];
  const { held, passed } = linksIn(job.site, links, own, OUTPUTS);
  if (held.length) throw new Stop(1, `These are links, so nobody can see which records lie behind them. Nothing was changed.\n${held.join("\n")}\nPut the folder or the file itself there, then run this again.`);
  for (const path of passed) job.say("unknown", path, "it is a link, and nothing behind it was looked at");
}

const differing = (dir, kind, certificate) => [...(certificate.inputs ?? []), certificate.output]
  .filter((file) => basename(file.path) !== CERTIFICATE && file.path !== `${kind.lists}.json`)
  .map(({ path, digest }) => ({ path, now: shaOf(join(dir, path)), digest })).filter(({ now, digest }) => now !== digest);

function reissue(job, dir, certificate, name, kind) {
  const { site, run, target, asOf } = certificate, path = join(dir, CERTIFICATE), changed = differing(dir, kind, certificate);
  const edited = changed.filter(({ now }) => now !== null).map((file) => file.path), gone = changed.filter(({ now }) => now === null).map((file) => file.path);
  if (edited.length) { job.say("open", path, `${edited.join(", ")} changed after the certificate was issued. Check what changed, then issue again`); return; }
  if (gone.length) { job.legacy(dir, kind.output, `${gone.join(", ")} is gone, so nothing can check it again`); return; }
  for (const file of [...certificate.inputs, certificate.output].filter(({ path }) => path !== `${kind.lists}.json`).map((one) => join(dir, one.path))) if (!existsSync(job.staged(file))) job.copyIn(file);
  const issued = job.certify("issue", "--kind", name, "--bundle", job.staged(dir), "--site", String(site), "--run", String(run), "--as-of", String(asOf), ...(kind.yeses ? ["--renew"] : []), ...(target === null ? [] : [`--target=${target}`]));
  if (issued.code === 4) { job.say("unsupported", path, issued.why); return; }
  if (issued.code) { job.legacy(dir, kind.output, `the rules of today refuse it. ${issued.why}`); return; }
  job.change(path);
  job.say("ready", path, `every input is still here and passes, so ${name} gets a new certificate`);
}

function certified(job, dir, shared) {
  const path = join(dir, CERTIFICATE), certificate = parsed(path), [name, kind] = kindOf(certificate?.kind) ?? [];
  if (!kind || certificate.schema !== 1 || !certificate.output) { job.say("unsupported", path, certificate ? `kind ${certificate.kind}, schema ${certificate.schema}` : "it is not JSON"); return; }
  const checked = job.certify("check", "--bundle", dir);
  if (checked.code && shared.length) job.say("open", path, `one yes buys one lookup, and ${shared.join(", ")} holds the same yes. Keep the quote the owner was asked about, and take the other out or ask again for it`);
  else if (checked.code) reissue(job, dir, certificate, name, kind);
  else job.say("current", path, name);
}

function opportunities(job, dir) {
  const path = join(dir, "opportunities.json");
  if (!job.domain) { job.say("open", path, "name the site with --domain to check it against its exports"); return; }
  const one = parsed(path)?.pages, ask = (...more) => job.certify("issue", "--kind", "opportunities", "--bundle", job.staged(dir), "--site", job.domain, "--run", basename(dir), ...more);
  const whole = ask(), issued = whole.code && one?.length === 1 ? ask(`--target=${one[0].url}`) : whole;
  if (issued.code) { job.legacy(dir, "opportunities.json", `it does not pass against its exports. ${whole.why}`); return; }
  job.change(join(dir, CERTIFICATE));
  job.say("ready", path, "it passes against its original exports and gets a certificate");
}

function bare(job, dir, output) {
  if (output === "opportunities.json") opportunities(job, dir);
  else if (output === "outlook.json") job.legacy(dir, output, "the day it was made is not written down. Make it again with next-month.py --as-of");
  else job.say("open", join(dir, output), "it has no certificate. Issue one, or take it out");
}

export function surveyCertificates(job, folders) {
  const bundles = folders.map((dir) => ({ dir, names: readdirSync(dir) })).map(({ dir, names }) => ({ dir, sealed: names.includes(CERTIFICATE), outputs: names.filter((name) => OUTPUTS.has(name)) }))
    .filter(({ dir, sealed, outputs: found }) => !job.changes.has(join(dir, CERTIFICATE)) && (sealed || (found.length && dir !== job.state))).map((one) => ({ ...one, rank: rankOf(one) })).sort((a, b) => a.rank - b.rank || byDepth(a.dir, b.dir));
  job.sealed ||= bundles.some(({ sealed }) => sealed);
  const bought = folders.filter((dir) => existsSync(join(dir, "sources.json")) && !bundles.some((one) => one.dir === dir));
  const sharers = sharingYes(bundles.filter(({ sealed }) => sealed).map(({ dir }) => dir));
  for (const dir of [...bundles.map((one) => one.dir), ...bought]) job.copyIn(dir);
  for (const { dir, sealed, outputs: found } of bundles) {
    if (sealed) certified(job, dir, sharers(dir));
    else for (const output of found) bare(job, dir, output);
  }
}

export function surveyRecords(job, folders) {
  for (const { path, fix } of folders.filter((dir) => basename(dir) === "seo").flatMap(unsealed)) {
    if (!job.items.some((item) => item.path === path && item.status !== "current")) job.say("open", path, `it has no certificate. ${fix}`);
  }
}

function audit(job, dir, config, earlier) {
  const own = join(dir, "audit.json"), has = (name) => existsSync(join(dir, name));
  if (!has("audit.json")) { job.legacy(dir, null, "these answers were scored by hand and hold no frozen panel, so they are TESTED at most"); return earlier; }
  if (has("answer-audit.json")) return basename(dir);
  if (!has("review.json")) { job.say("open", own, "nobody has labelled these answers. Finish the audit, then certify it"); return earlier; }
  if (!config || !job.domain) { job.legacy(dir, "audit.json", "there is no scorecard config that names its buyer prompts"); return earlier; }
  const files = ["prompts.md", "asks.json", "answer-audit.json", CERTIFICATE], ledger = join(job.state ?? "", "audits", basename(dir).replace(/^answers-/, "") + ".json");
  const paid = job.state && existsSync(ledger) ? ["--ledger", existsSync(job.staged(ledger)) ? job.staged(ledger) : ledger] : [];
  const made = job.run(CHECKS, [job.staged(join(dir, "..")), "--answers", basename(dir), "--config", config.path, "--certify", job.domain, ...(earlier ? ["--earlier", earlier] : []), ...paid]);
  if (made.code) {
    for (const name of files) job.forget(join(dir, name));
    job.legacy(dir, "audit.json", `it cannot be certified as it stands. ${made.why}`);
    return earlier;
  }
  job.change(...files.map((name) => join(dir, name)).filter((path) => shaOf(job.staged(path)) !== shaOf(path)));
  job.say("ready", own, "its frozen questions, captures and review pass, so it becomes a certified audit");
  return basename(dir);
}

const auditsIn = (home) => readdirSync(home, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name.startsWith("answers-")).map(({ name }) => join(home, name)).sort();
export const stageAnswers = (job, folders) => {
  const home = answersOf(job);
  if (!existsSync(home) || !auditsIn(home).length) return folders;
  job.copyIn(home);
  return [...new Set([...folders, ...foldersIn(home)])];
};

export function surveyAnswers(job, config) {
  const home = answersOf(job);
  if (!existsSync(home)) return;
  const audits = auditsIn(home);
  let earlier = null;
  for (const dir of audits) earlier = audit(job, dir, config?.config.answers ? config : null, earlier);
  if (existsSync(join(home, "report.md"))) job.legacy(home, "report.md", "free prose that no record backs. Copy the numbers of the next report from a certified audit");
}

export function surveyArticles(job, folders) {
  for (const dir of folders) {
    const has = (name) => existsSync(join(dir, name));
    if (!has("record.json") || !has("article.md") || !has("readings") || has("verdict.json")) continue;
    const gone = ["quotes.json", "search-page.json"].filter((name) => !has(name));
    job.legacy(dir, "record.json", `${gone.length ? `Missing: ${gone.join(", ")}. ` : ""}Only finish.mjs, run on the built page, can certify an article`);
  }
}
