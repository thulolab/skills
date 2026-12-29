import { chmodSync, existsSync, linkSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir, hostname } from "node:os";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { digest, InvalidData, readJsonOr, stable, UsageError, writeJson, writeWhole } from "./util.mjs";

const HISTORY = { version: 1, gate: [], answers: [], links: null, ledger: null, jobs: {} };
const RUN = /^\d{8}T\d{6}Z-[0-9a-f]{6}$/;

export function stateFor(site, env = process.env) {
  const root = env.SCORECARD_HOME || join(env.XDG_STATE_HOME || join(homedir(), ".local/state"), "thulolab-scorecard");
  const path = join(root, site);
  mkdirSync(join(path, "runs"), { recursive: true, mode: 0o700 });
  return path;
}

export const newRunId = (now, seed) => `${now.replace(/[-:]/g, "").replace(/\.\d+/, "")}-${digest(seed, 6)}`;
const runFile = (state, run) => join(state, "runs", `${run}.json.gz`);

export function saveRun(state, snapshot) {
  const path = runFile(state, snapshot.run);
  if (existsSync(path)) throw new InvalidData(`run ${snapshot.run} is already stored, and a stored run never changes`);
  writeWhole(path, gzipSync(stable({ digest: digest(snapshot), snapshot })), 0o400);
  return path;
}

export function loadRun(state, run) {
  if (!RUN.test(run)) throw new UsageError(`${JSON.stringify(run)} is not a run id. Runs here: ${listRuns(state).slice(-5).join(", ") || "none"}`);
  const path = runFile(state, run);
  if (!existsSync(path)) throw new UsageError(`no run ${run}. Runs here: ${listRuns(state).slice(-5).join(", ") || "none"}`);
  let stored;
  try { stored = JSON.parse(gunzipSync(readFileSync(path)).toString("utf8")); } catch { throw new InvalidData(`run ${run} is damaged and cannot be read`); }
  if (digest(stored.snapshot) !== stored.digest) throw new InvalidData(`run ${run} was changed after it was stored`);
  return stored.snapshot;
}
export const listRuns = (state) => readdirSync(join(state, "runs")).filter((f) => f.endsWith(".json.gz")).map((f) => f.slice(0, -8)).sort();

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
  return { gate: gate && { rows: slim, types: gate.types, run: gate.run }, answers: answers?.rows ?? null, links: history.links, ledger: history.ledger, ...(Object.keys(lost).length ? { lost } : {}) };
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
  return next;
}

export function prune(state, keep, history) {
  if (keep === null) return [];
  const needed = new Set([...history.gate.slice(-2), ...history.answers.slice(-2)].map((e) => e.run));
  const old = listRuns(state).slice(0, -keep).filter((run) => !needed.has(run));
  for (const run of old) { chmodSync(runFile(state, run), 0o600); unlinkSync(runFile(state, run)); }
  return old;
}

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
const holderOf = (path) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return null; } };
const exclusive = (from, to) => { try { linkSync(from, to); return true; } catch (e) { if (e.code === "EEXIST") return false; throw e; } };
const olderThan = (path, ms) => { try { return Date.now() - statSync(path).mtimeMs > ms; } catch { return false; } };
const drop = (path) => { try { unlinkSync(path); } catch (e) { if (e.code !== "ENOENT") throw e; } };
const isDead = (holder) => holder !== null && holder.host === hostname() && !alive(holder.pid);

export function lock(state) {
  const path = join(state, "lock"), mine = `${path}.${process.pid}`, guard = `${path}.takeover`;
  writeFileSync(mine, JSON.stringify({ pid: process.pid, host: hostname(), since: new Date().toISOString() }), { mode: 0o600 });
  try {
    if (!exclusive(mine, path)) {
      const holder = holderOf(path);
      if (!isDead(holder)) return { ok: false, holder };
      if (!exclusive(mine, guard)) {
        if (olderThan(guard, 60000)) drop(guard);
        return { ok: false, holder: null };
      }
      try {
        if (isDead(holderOf(path))) drop(path);
        if (!exclusive(mine, path)) return { ok: false, holder: holderOf(path) };
      } finally { drop(guard); }
    }
  } finally { drop(mine); }
  return { ok: true, release() { if (holderOf(path)?.pid === process.pid) drop(path); } };
}
