import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { analyze } from "./analyze.mjs";
import { collectAnswers } from "./answers-read.mjs";
import { refreshAnswers } from "./answers-collect.mjs";
import { ledgers, shownPath, WINDOW } from "./budget.mjs";
import { certifyHistory, checkHistory, checkReport, dropReports, storeReport } from "./certificate.mjs";
import { configured, loadConfig } from "./config.mjs";
import { missing, POLICY, reason, SCHEMA } from "./contract.mjs";
import { collectGate } from "./gate-collect.mjs";
import { linkReview } from "./link-review.mjs";
import { collectLinks, readRatings } from "./links-import.mjs";
import { definitions, due } from "./schedule.mjs";
import { followed, remembered } from "./index-watch.mjs";
import { analyzeSearch, inspectionList } from "./search.mjs";
import { currentHistory } from "./rebuild.mjs";
import { changedRuns } from "./runs.mjs";
import { certifiedStatement } from "./spending.mjs";
import { collectSearch, inspectUrls } from "./search-collect.mjs";
import { advance, HELD, latestRun, loadRun, lock, newRunId, priorFor, readHistory, retain, saveRun, stateOf, writeHistory } from "./store.mjs";
import { digest, InvalidData, isDate, pacificDate, readJson, readJsonOr, stable, UsageError, writeJson, writeWhole } from "./util.mjs";


function deployments(config, base) {
  const file = config.routes.deployments;
  if (!file) return [];
  const { version, deployments: list } = readJson(resolve(base, file));
  if (version !== 1 || !Array.isArray(list) || list.some((d) => !isDate(d.date) || !Array.isArray(d.routes))) throw new InvalidData(`${file} must be { version: 1, deployments: [{ date, routes }] }`);
  return list;
}

const tried = async (basis, fn) => { try { return await fn(); } catch (error) { return missing(basis, "unavailable", [reason("failed", error.message, "Run again. If it repeats, report it with the run id.")]); } };

async function gather({ config, site, now, run, offline, say, history }) {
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
      const urls = inspectionList(analyzeSearch(search.rows, { config, gate: out[0].rows }), config, { follow: followed(history, now.slice(0, 10)), rest: remembered(history), retired: out[0].rows?.publication.retired });
      const index = await tried(basis("index"), () => inspectUrls({ config, now, urls }));
      if (index) out.push(index);
    }
  }
  if (wanted.includes("links")) out.push(await tried(basis("links"), () => collectLinks({ config, base: site, now })));
  if (wanted.includes("answers")) out.push(await tried(basis("answers"), () => collectAnswers({ config, base: site, now })));
  return out;
}

const VERDICT = { complete: 0, partial: 0, stale: 1, unavailable: 1, invalid: 1 };
export function exitCode(report, config, strict) {
  const of = (source) => report.sources.find((s) => s.source === source)?.status ?? "unavailable";
  if (report.sources.some((s) => s.status === "invalid")) return 1;
  if (config.required.some((s) => VERDICT[of(s)])) return 1;
  return strict && (report.gaps.length || configured(config).some((s) => of(s) !== "complete")) ? 1 : 0;
}

export async function runScorecard(o, say) {
  const { config } = loadConfig(o.site, o.config), state = stateOf(config);
  const held = lock(state);
  if (!held.ok) return { code: 1, error: HELD(held.holder) + ". Try again when it ends." };
  try { return await underLock(o, config, state, say); } finally { held.release(); }
}

async function underLock(o, config, state, say, failed = false) {
  const now = new Date().toISOString(), run = newRunId(now, [config.site, process.pid, process.hrtime.bigint().toString()]);
  const inventories = deployments(config, o.site);
  const history = currentHistory(config, say);
  const sources = await gather({ config, site: o.site, now, run, offline: o.offline, say, history });
  const snapshot = JSON.parse(stable({ schema: SCHEMA, policy: POLICY, run, site: config.site, clock: new Date().toISOString(), config, sources, deployments: inventories, prior: priorFor(state, history, sources) }));
  const report = analyze(snapshot), sealed = { ...snapshot, reportDigest: digest(report) };
  say(`certified report: ${storeReport(state, sealed, report)}`);
  saveRun(state, sealed, history.store?.top);
  const code = failed || changedRuns(state, history.store?.digests).length ? 1 : exitCode(report, config, o.strict);
  const next = advance(history, snapshot, report);
  if (code === 0) for (const id of o.jobs ?? []) { next.jobs = { ...next.jobs, [id]: now }; next.done = { ...next.done, [id]: { run, at: now, code } }; }
  const { gone, history: kept } = retain(state, config.retention.runs, next);
  dropReports(state);
  if (gone.length) say(`removed ${gone.length} runs past the retention limit`);
  if (kept.store.missing.length) say(`missing from ${join(state, "runs")}, and nobody recorded why: ${kept.store.missing.join(", ")}`);
  const got = certifyHistory(state, kept, now);
  if (!got.ok) say(`The run history was refused:\n${got.text}`);
  return { code: got.ok ? code : 1, report, listed: got.ok };
}

function openAudit(config, site, now) {
  const dir = resolve(site, config.answers.dir), today = pacificDate(now);
  const last = existsSync(dir) ? readdirSync(dir).filter((n) => /^answers-\d{4}-\d\d-\d\d/.test(n) && existsSync(join(dir, n, "audit.json"))).sort().at(-1)?.slice(8) : null;
  if (!last || (Date.parse(today) - Date.parse(last.slice(0, 10))) / 86400000 >= 28) return today;
  return last;
}

export async function refreshScorecard(o, say) {
  const { config } = loadConfig(o.site, o.config), state = stateOf(config);
  const held = lock(state);
  if (!held.ok) return { code: 1, error: HELD(held.holder) + ". Try again when it ends." };
  try {
    readHistory(stateOf(config));
    const notes = [];
    let failed = false;
    if (config.answers) {
      const audit = o.audit ?? openAudit(config, o.site, new Date().toISOString());
      try {
        const got = await refreshAnswers({ config, base: o.site, state, audit, offline: o.offline, say });
        if (config.answers.engines.includes("claude") && config.budgets.usd > 0 && config.budgets.prompts > 0 && !config.budgets.acceptOverrun) notes.push("No paid asks: claude checks its own limit while it works and can pass it by one request. Set budgets.acceptOverrun to true to allow that.");
        notes.push(`Audit ${audit}: ${got.captured} answers recorded, ${got.missing} missing, $${got.committed.toFixed(2)} committed.`, ...got.packs.map((p) => `Paste pack to fill in: ${p}`));
      } catch (error) {
        if (!(error instanceof InvalidData)) throw error;
        failed = true;
        notes.push(`Audit ${audit} was not refreshed: ${error.message}`);
      }
    }
    notes.splice(0).forEach(say);
    const out = await underLock(o, config, state, say, failed);
    if (out.report.links) {
      const path = join(o.site, "seo/scorecard/link-review.json");
      try {
        const review = linkReview(out.report, readJsonOr(path, null), readRatings(join(o.site, config.links.ratings), out.report.clock));
        writeJson(path, review);
        notes.push(`Link review queue: ${review.queue.length} domains in ${path}${review.kept ? `. ${review.kept.length} typed ratings whose domain left the queue are under kept` : ""}`);
      } catch (error) {
        if (!(error instanceof InvalidData)) throw error;
        out.code = 1;
        notes.push(`The link review queue was not renewed and ${path} was left as it is: ${error.message}`);
      }
    }
    if (existsSync(shownPath(state)) || Object.keys(ledgers(join(state, "audits"))).length) certifiedStatement(config, state);
    return { ...out, notes };
  } finally { held.release(); }
}

function stored(o) {
  if (!o.run) throw new UsageError("name a run with --run. The last line of every report shows its id");
  const { config } = loadConfig(o.site, o.config), state = stateOf(config), snapshot = o.run === "latest" ? latestRun(state) : loadRun(state, o.run);
  const { reportDigest, ...inputs } = snapshot, report = analyze(inputs);
  if (digest(report) !== reportDigest) throw new InvalidData(`run ${snapshot.run} does not give the same report with this version of the skill. Use the version that made it, or start a new run`);
  checkReport(snapshot, report);
  return { report, config: snapshot.config };
}
export const replayScorecard = (o) => { const { report, config } = stored(o); return { code: exitCode(report, config, o.strict), report }; };
export const detailScorecard = (o) => ({ code: 0, report: stored(o).report, detail: true });

function soundHistory(state) {
  const held = lock(state);
  if (!held.ok) return { ok: false, busy: true, text: `The run history was not checked: ${HELD(held.holder)}.` };
  try {
    const history = readHistory(state), got = checkHistory(state, history);
    return { ...got, history, text: got.none ? "The run history has no certificate yet. The next run makes one." : got.ok ? null : `The run history does not hold, so a due date here can be wrong:\n${got.text}` };
  } finally { held.release(); }
}

export async function scheduleScorecard(o, script, say) {
  const { config, path } = loadConfig(o.site, o.config), state = stateOf(config), now = new Date().toISOString();
  const sound = soundHistory(state), history = sound.history ?? readHistory(state), shown = sound.text ? [sound.text] : [], code = sound.ok ? 0 : 1;
  const links = Object.values(history.links ?? {}).map((p) => p.observedAt).sort().at(-1) ?? null;
  const jobs = due(history.jobs, now, links), plan = jobs.map((j) => `${j.due ? "due now " : "not due "} ${j.id.padEnd(16)} every ${j.every} days, last ${j.last ?? "never"}: ${j.what}`);
  if (!o.tick) {
    const d = definitions({ site: config.site, folder: resolve(o.site), script, config: path, state });
    if (!o.install) return { code, text: [...plan, ...shown, "", "Nothing was installed or run. Paid calls allowed by the config: " + (config.budgets.prompts > 0 && config.budgets.usd > 0 ? `${config.budgets.prompts} prompts and $${config.budgets.usd} in any ${WINDOW} days` : "none"), "", `launchd (${d.path}):`, d.plist, "cron:", d.cron, ""].join("\n") };
    writeWhole(d.path, d.plist, 0o644);
    return { code: 0, text: `Wrote ${d.path}. Start it with: launchctl bootstrap gui/$(id -u) ${d.path}\n` };
  }
  if (o["dry-run"]) return { code, text: [...plan, ...shown].join("\n") + "\n" };
  if (!sound.ok && !sound.busy) {
    say(sound.text);
    const out = await runScorecard({ ...o, jobs: ["weekly-run"] }, say);
    return { ...out, code: 1, notes: out.listed ? ["This run listed the stored runs again. The next tick goes by the new history."] : [] };
  }
  const remind = () => {
    const held = lock(state);
    if (!held.ok) return;
    try {
      const next = { ...readHistory(state), jobs: { ...readHistory(state).jobs, "link-export": now } };
      writeHistory(state, next);
      const got = certifyHistory(state, next, now);
      if (!got.ok) throw new InvalidData(`the run history was refused\n${got.text}`);
    } finally { held.release(); }
  };
  const wanted = new Set(jobs.filter((j) => j.due).map((j) => j.id)), done = [];
  if (wanted.has("link-export")) { done.push(`Reminder: ${jobs.find((j) => j.id === "link-export").what}`); remind(); }
  const command = wanted.has("monthly-refresh") ? refreshScorecard : wanted.has("weekly-run") ? runScorecard : null;
  if (!command) return { code: 0, text: [...done, "Nothing else is due."].join("\n") + "\n" };
  const out = await command({ ...o, jobs: command === refreshScorecard ? ["weekly-run", "monthly-refresh"] : ["weekly-run"] }, say);
  if (out.error) return { code: 1, text: [...done, `Skipped, and still due: ${out.error}`].join("\n") + "\n" };
  return { ...out, notes: [...done, ...(out.notes ?? [])] };
}
