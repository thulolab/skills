import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { doomedRuns, loadRun, removeRun, storedRuns } from "./runs.mjs";
import { digest, InvalidData, readJsonOr, UsageError, writeJson } from "./util.mjs";

export { HELD, lock } from "./lock.mjs";
export { latestRun, listRuns, loadRun, newRunId, readRunFile, saveRun } from "./runs.mjs";

const HISTORY = { version: 1, gate: [], answers: [], links: null, ledger: null, index: null, jobs: {}, done: {}, store: null };

export const statePath = (site, env = process.env) => join(env.SCORECARD_HOME || join(env.XDG_STATE_HOME || join(homedir(), ".local/state"), "thulolab-scorecard"), site);
export function stateFor(site, env = process.env) {
  const path = statePath(site, env);
  mkdirSync(join(path, "runs"), { recursive: true, mode: 0o700 });
  return path;
}

export const readHistory = (state) => ({ ...HISTORY, ...readJsonOr(join(state, "history.json"), {}) });
export const writeHistory = (state, history) => writeJson(join(state, "history.json"), history);

const observed = (e) => (e.source === "gate" && e.rows ? digest([e.rows.build.output, e.rows.build.inputs, e.rows.registry.digest, e.rows.findings.map((f) => [f.id, f.tolerated])]) : digest(e.rows));
const earlier = (entries, e) => entries.filter((x) => (!e || x.digest !== observed(e)) && (!e?.observedAt || x.observedAt < e.observedAt)).at(-1) ?? null;
export function priorFor(state, history, sources) {
  const lost = {};
  const of = (name) => sources.find((s) => s.source === name);
  const load = (name) => {
    const entry = earlier(history[name], of(name));
    if (!entry) return null;
    let run;
    try { run = loadRun(state, entry.run); } catch (error) {
      if (!(error instanceof InvalidData) && !(error instanceof UsageError)) throw error;
      lost[name] = `the earlier run ${entry.run} is missing or damaged`;
      return null;
    }
    return { rows: run.sources.find((s) => s.source === name).rows, types: run.config.types, run: entry.run };
  };
  const gate = load("gate"), answers = load("answers");
  const { graph: _graph, external: _external, publication: _publication, ...slim } = gate?.rows ?? {};
  return { gate: gate && { rows: slim, types: gate.types, run: gate.run }, answers: answers?.rows ?? null, links: history.links, ledger: history.ledger, index: history.index, ...(Object.keys(lost).length ? { lost } : {}) };
}

export function advance(history, snapshot, report) {
  const next = { ...history };
  for (const name of ["gate", "answers"]) {
    const e = snapshot.sources.find((s) => s.source === name), last = history[name].at(-1);
    if (e?.status !== "complete" || report.sources.find((s) => s.source === name).status !== "complete") continue;
    if (last && (last.digest === observed(e) || last.observedAt > e.observedAt)) continue;
    next[name] = [...history[name].slice(0, last?.observedAt === e.observedAt ? -1 : undefined), { run: snapshot.run, observedAt: e.observedAt, digest: observed(e) }];
  }
  next.links = report.next.links;
  next.ledger = report.next.ledger;
  if (report.next.index) next.index = report.next.index;
  next.store = { ...history.store, site: snapshot.site, since: history.store?.since ?? snapshot.clock };
  return next;
}

export function retain(state, keep, history, remove = (run) => removeRun(state, run)) {
  const before = storedRuns(state), here = new Set(before.map((e) => e.run)), found = (e) => here.has(e.run);
  const needed = new Set([...history.gate.filter(found).slice(-2), ...history.answers.filter(found).slice(-2)].map((e) => e.run));
  const gone = doomedRuns(before, keep, needed).map((e) => e.run), stays = (e) => found(e) && !gone.includes(e.run);
  const latest = before.findLast(stays)?.run ?? null;
  const kept = { ...history, gate: history.gate.filter(stays), answers: history.answers.filter(stays), store: { ...history.store, keep, before: before.map((e) => e.file), removed: gone, latest } };
  writeHistory(state, kept);
  gone.forEach(remove);
  return { history: kept, gone };
}
