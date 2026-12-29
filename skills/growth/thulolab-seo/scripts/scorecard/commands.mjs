import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { analyze } from "./analyze.mjs";
import { collectAnswers } from "./answers-read.mjs";
import { refreshAnswers } from "./answers-collect.mjs";
import { WINDOW } from "./budget.mjs";
import { configured, loadConfig } from "./config.mjs";
import { missing, POLICY, reason, SCHEMA } from "./contract.mjs";
import { collectGate } from "./gate-collect.mjs";
import { collectLinks } from "./links-import.mjs";
import { definitions, due } from "./schedule.mjs";
import { analyzeSearch, inspectionList } from "./search.mjs";
import { collectSearch, inspectUrls } from "./search-collect.mjs";
import { advance, listRuns, loadRun, lock, newRunId, priorFor, prune, readHistory, saveRun, stateFor, writeHistory } from "./store.mjs";
import { digest, InvalidData, isDate, pacificDate, readJson, stable, UsageError, writeJson, writeWhole } from "./util.mjs";

const HELD = (holder) => `another scorecard for this site is running${holder ? ` (process ${holder.pid} since ${holder.since})` : ""}`;

function deployments(config, base) {
  const file = config.routes.deployments;
  if (!file) return [];
  const { version, deployments: list } = readJson(resolve(base, file));
  if (version !== 1 || !Array.isArray(list) || list.some((d) => !isDate(d.date) || !Array.isArray(d.routes))) throw new InvalidData(`${file} must be { version: 1, deployments: [{ date, routes }] }`);
  return list;
}

const tried = async (basis, fn) => { try { return await fn(); } catch (error) { return missing(basis, "unavailable", [reason("failed", error.message, "Run again. If it repeats, report it with the run id.")]); } };

async function gather({ config, site, now, run, offline, say }) {
  const wanted = configured(config), basis = (source) => ({ source, site: config.site, collectedAt: now });
  say("building and testing the site");
  const out = [await tried(basis("gate"), () => collectGate({ config, site, now, run, say }))];
  if (wanted.includes("search")) {
    say(offline || !config.search.credentials ? "reading search exports" : "reading Search Console");
    let got;
    try { got = await collectSearch({ config, base: site, now, offline }); } catch (error) { got = wanted.filter((s) => ["search", "ai", "brand"].includes(s)).map((s) => missing(basis(s), "unavailable", [reason("failed", error.message, "Run again.")])); }
    out.push(...got);
    const search = got.find((e) => e.source === "search");
    if (!offline && config.search.credentials && search.rows) {
      const urls = inspectionList(analyzeSearch(search.rows, { config, gate: out[0].rows }), config);
      const index = await tried(basis("index"), () => inspectUrls({ config, now, urls }));
      if (index) out.push(index);
    }
  }
  if (wanted.includes("links")) out.push(await tried(basis("links"), () => collectLinks({ config, base: site, now })));
  if (wanted.includes("answers")) out.push(await tried(basis("answers"), () => collectAnswers({ config, base: site, now })));
  return out;
}

const VERDICT = { complete: 0, partial: 0, stale: 0, unavailable: 1, invalid: 1 };
export function exitCode(report, config, strict) {
  const of = (source) => report.sources.find((s) => s.source === source)?.status ?? "unavailable";
  if (report.sources.some((s) => s.status === "invalid")) return 1;
  if (config.required.some((s) => VERDICT[of(s)])) return 1;
  return strict && (report.gaps.length || configured(config).some((s) => of(s) !== "complete")) ? 1 : 0;
}

export async function runScorecard(o, say) {
  const { config } = loadConfig(o.site, o.config), state = stateFor(config.site);
  const held = lock(state);
  if (!held.ok) return { code: 1, error: HELD(held.holder) + ". Try again when it ends." };
  try { return await underLock(o, config, state, say); } finally { held.release(); }
}

async function underLock(o, config, state, say, failed = false) {
  const now = new Date().toISOString(), run = newRunId(now, [config.site, process.pid, process.hrtime.bigint().toString()]);
  const inventories = deployments(config, o.site);
  const sources = await gather({ config, site: o.site, now, run, offline: o.offline, say });
  const history = readHistory(state);
  const snapshot = JSON.parse(stable({ schema: SCHEMA, policy: POLICY, run, site: config.site, clock: new Date().toISOString(), config, sources, deployments: inventories, prior: priorFor(state, history, sources) }));
  const report = analyze(snapshot);
  saveRun(state, { ...snapshot, reportDigest: digest(report) });
  const code = failed ? 1 : exitCode(report, config, o.strict);
  const next = advance(history, snapshot, report);
  if (code === 0) next.jobs = { ...history.jobs, ...Object.fromEntries((o.jobs ?? []).map((id) => [id, now])) };
  writeHistory(state, next);
  const gone = prune(state, config.retention.runs, next);
  if (gone.length) say(`removed ${gone.length} runs past the retention limit`);
  return { code, report };
}

function openAudit(config, site, now) {
  const dir = resolve(site, config.answers.dir), today = pacificDate(now);
  const last = existsSync(dir) ? readdirSync(dir).filter((n) => /^answers-\d{4}-\d\d-\d\d/.test(n) && existsSync(join(dir, n, "audit.json"))).sort().at(-1)?.slice(8) : null;
  if (!last || (Date.parse(today) - Date.parse(last.slice(0, 10))) / 86400000 >= 28) return today;
  return last;
}

export async function refreshScorecard(o, say) {
  const { config } = loadConfig(o.site, o.config), state = stateFor(config.site);
  const held = lock(state);
  if (!held.ok) return { code: 1, error: HELD(held.holder) + ". Try again when it ends." };
  try {
    const notes = [];
    let failed = false;
    if (config.answers) {
      const audit = o.audit ?? openAudit(config, o.site, new Date().toISOString());
      try {
        const got = await refreshAnswers({ config, base: o.site, state, audit, offline: o.offline, say });
        notes.push(`Audit ${audit}: ${got.captured} answers recorded, ${got.missing} missing, $${got.committed.toFixed(2)} committed.`, ...got.packs.map((p) => `Paste pack to fill in: ${p}`));
      } catch (error) {
        if (!(error instanceof InvalidData)) throw error;
        failed = true;
        notes.push(`Audit ${audit} was not refreshed: ${error.message}`);
      }
    }
    const out = await underLock(o, config, state, say, failed);
    if (out.report.links) {
      const path = join(o.site, "seo/scorecard/link-review.json");
      const queue = out.report.links.providers.flatMap((p) => p.queue.map((q) => ({ provider: p.provider, why: q.why, targets: q.targets, hosts: q.hosts, sources: q.sources, rating: { scope: { domain: q.domain }, rating: "", placement: "unknown", reason: "", evidenceUrl: "", reviewer: "", date: "", fingerprint: q.fingerprint } })));
      writeJson(path, { version: 1, run: out.report.run, queue });
      notes.push(`Link review queue: ${queue.length} domains in ${path}`);
    }
    return { ...out, notes };
  } finally { held.release(); }
}

function stored(o) {
  if (!o.run) throw new UsageError("name a run with --run. The last line of every report shows its id");
  const { config } = loadConfig(o.site, o.config), state = stateFor(config.site), snapshot = loadRun(state, o.run === "latest" ? listRuns(state).at(-1) ?? "" : o.run);
  const { reportDigest, ...inputs } = snapshot, report = analyze(inputs);
  if (digest(report) !== reportDigest) throw new InvalidData(`run ${snapshot.run} does not give the same report with this version of the skill. Use the version that made it, or start a new run`);
  return { report, config: snapshot.config };
}
export const replayScorecard = (o) => { const { report, config } = stored(o); return { code: exitCode(report, config, o.strict), report }; };
export const detailScorecard = (o) => ({ code: 0, report: stored(o).report, detail: true });

export async function scheduleScorecard(o, script, say) {
  const { config, path } = loadConfig(o.site, o.config), state = stateFor(config.site), now = new Date().toISOString();
  const history = readHistory(state);
  const links = Object.values(history.links ?? {}).map((p) => p.observedAt).sort().at(-1) ?? null;
  const jobs = due(history.jobs, now, links), plan = jobs.map((j) => `${j.due ? "due now " : "not due "} ${j.id.padEnd(16)} every ${j.every} days, last ${j.last ?? "never"}: ${j.what}`);
  if (!o.tick) {
    const d = definitions({ site: config.site, folder: resolve(o.site), script, config: path, state });
    if (!o.install) return { code: 0, text: [...plan, "", "Nothing was installed or run. Paid calls allowed by the config: " + (config.budgets.prompts > 0 && config.budgets.usd > 0 ? `${config.budgets.prompts} prompts and $${config.budgets.usd} in any ${WINDOW} days` : "none"), "", `launchd (${d.path}):`, d.plist, "cron:", d.cron, ""].join("\n") };
    writeWhole(d.path, d.plist, 0o644);
    return { code: 0, text: `Wrote ${d.path}. Start it with: launchctl bootstrap gui/$(id -u) ${d.path}\n` };
  }
  if (o["dry-run"]) return { code: 0, text: plan.join("\n") + "\n" };
  const remind = () => {
    const held = lock(state);
    if (!held.ok) return;
    try { const h = readHistory(state); writeHistory(state, { ...h, jobs: { ...h.jobs, "link-export": now } }); } finally { held.release(); }
  };
  const wanted = new Set(jobs.filter((j) => j.due).map((j) => j.id)), done = [];
  if (wanted.has("link-export")) { done.push(`Reminder: ${jobs.find((j) => j.id === "link-export").what}`); remind(); }
  const command = wanted.has("monthly-refresh") ? refreshScorecard : wanted.has("weekly-run") ? runScorecard : null;
  if (!command) return { code: 0, text: [...done, "Nothing else is due."].join("\n") + "\n" };
  const out = await command({ ...o, jobs: command === refreshScorecard ? ["weekly-run", "monthly-refresh"] : ["weekly-run"] }, say);
  if (out.error) return { code: 0, text: [...done, `Skipped: ${out.error}`].join("\n") + "\n" };
  return { ...out, notes: [...done, ...(out.notes ?? [])] };
}
