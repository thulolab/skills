import { existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { changedRuns, doomedRuns, freshDigests, keptDigests, latestRun as newestHere, loadRun, partsOf, removeRun, startFrom, stillExpected, storedRuns, tiedNewest, topOf } from "./runs.mjs";
import { digest, InvalidData, readJson, UsageError, writeJson } from "./util.mjs";

export { HELD, lock } from "./lock.mjs";
export { listRuns, loadRun, newRunId, readRunFile, saveRun } from "./runs.mjs";

export const HISTORY = { version: 1, gate: [], answers: [], links: null, ledger: null, index: null, seen: null, jobs: {}, done: {}, store: null };

export const statePath = (site, env = process.env) => join(env.SCORECARD_HOME || join(env.XDG_STATE_HOME || join(homedir(), ".local/state"), "thulolab-scorecard"), site);
export function stateFor(site, env = process.env) {
  const path = statePath(site, env);
  mkdirSync(join(path, "runs"), { recursive: true, mode: 0o700 });
  return path;
}

const hostOf = (origin) => new URL(origin).hostname.replace(/^www\./, "");
export const addressOf = (config) => hostOf(config.origins[0]);
export function belongs(state, address, config) {
  if (!address || config.origins.map(hostOf).includes(address)) return;
  throw new InvalidData(`the id ${config.site} belongs to ${address}, whose runs are in ${state}. Give ${addressOf(config)} an id of its own: "site" in seo/scorecard.config.json. If ${address} moved to this address, keep the old one in "origins" after the new one`);
}
export function stateOf(config, env) {
  const state = stateFor(config.site, env);
  belongs(state, heldIn(join(state, "history.json")).held?.store?.address, config);
  return state;
}

function heldIn(path) {
  if (!existsSync(path)) return { found: "Absent", why: "is missing" };
  let value;
  try { value = readJson(path); } catch (error) { if (!(error instanceof InvalidData)) throw error; return { found: "Unreadable", why: error.message.replace(`${path} `, "") }; }
  const { seal, ...held } = Object(value);
  if (seal !== undefined && seal === digest(held)) return { found: "Sealed", held };
  return { found: seal === undefined && !held.store && held.version === 1 ? "Older" : "Edited", held, why: "was edited by hand" };
}

export function findHistory(state) {
  const path = join(state, "history.json"), list = storedRuns(state), { found, held, why } = heldIn(path);
  const start = startFrom(found, { stored: list.length, placed: list.some((e) => e.sequence !== null), tied: tiedNewest(list).length > 1 });
  const fault = {
    Rebuild: `${path} ${why ?? "does not belong to the stored runs"}, so a run would forget the open work and the earlier builds. Bring it back from the ${list.length} stored runs with: scorecard.mjs rebuild --site <folder>`,
    Migrate: `${path} was written by an older version of the skill. Look with: certify.mjs doctor --site <folder>, then bring it over with: certify.mjs migrate --site <folder>`,
  }[start];
  return { start, fault, history: { ...HISTORY, ...held } };
}
export function readHistory(state) {
  const { fault, history } = findHistory(state);
  if (fault) throw new InvalidData(fault);
  return history;
}
export function writeHistory(state, history) {
  const held = JSON.parse(JSON.stringify(history));
  writeJson(join(state, "history.json"), { ...held, seal: digest(held) });
}

export function latestRun(state, read) {
  for (let want = null; ; ) {
    const list = storedRuns(state), found = list.length ? newestHere(state, read) : null, place = list.find((e) => e.run === found?.run)?.sequence ?? 0;
    const there = (store) => !store?.latest || found?.run === store.latest || place > store.top;
    if (want && !there(want)) throw new InvalidData(`the newest run ${want.latest} is not in ${join(state, "runs")}, so no run here is the latest. Put it back from a backup, or start a new run, which records it as missing`);
    want = readHistory(state).store;
    if (there(want)) return found ?? newestHere(state, read);
  }
}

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
  return { gate: gate && { rows: slim, types: gate.types, run: gate.run }, answers: answers?.rows ?? null, links: history.links, ledger: history.ledger, index: history.index, seen: history.seen, ...(Object.keys(lost).length ? { lost } : {}) };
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
  if (report.next.index) Object.assign(next, { index: report.next.index, seen: report.next.seen });
  next.store = { ...history.store, site: snapshot.site, address: history.store?.address ?? addressOf(snapshot.config), since: history.store?.since ?? snapshot.clock };
  return next;
}

export function retain(state, keep, history, remove = (run) => removeRun(state, run)) {
  const known = history.store?.digests ?? {}, limit = changedRuns(state, known).length ? null : keep;
  const before = storedRuns(state), here = new Set(before.map((e) => e.run)), found = (e) => here.has(e.run);
  const needed = new Set([...history.gate.filter(found).slice(-2), ...history.answers.filter(found).slice(-2)].map((e) => e.run));
  const gone = doomedRuns(before, limit, needed).map((e) => e.run), stays = (e) => found(e) && !gone.includes(e.run);
  const latest = before.findLast(stays)?.run ?? null, was = { before: [], removed: [], expected: [], missing: [], floor: 0, ...history.store };
  const expected = stillExpected(was), missing = expected.filter((file) => !here.has(partsOf(file).run));
  const digests = keptDigests(known, freshDigests(state, before, known), [...before.map((e) => e.file), ...missing]);
  const kept = { ...history, gate: history.gate.filter(stays), answers: history.answers.filter(stays), store: { ...history.store, keep: limit, before: before.map((e) => e.file), removed: gone, latest, expected, missing, digests, floor: was.floor, top: topOf(was.floor, [...before, ...expected.map(partsOf)]) } };
  writeHistory(state, kept);
  gone.forEach(remove);
  return { history: kept, gone };
}
