import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync } from "node:fs";
import { basename, join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { byText, digest, InvalidData, stable, UsageError, writeWhole } from "./util.mjs";

const RUN = /^\d{8}T\d{6}(?:\d{3})?Z-[0-9a-f]{6}$/;
const FILE = /^(?:(\d{9})-)?(\d{8}T\d{6}(?:\d{3})?Z-[0-9a-f]{6})\.json\.gz$/;
const LAST_PLACE = 999999999;
const AWAY = "damaged";
const secondOf = (run) => run.slice(0, 15);

export const newRunId = (now, seed) => `${now.replace(/[-:.]/g, "")}-${digest(seed, 6)}`;

export const inCommitOrder = (list) => [...list].sort((a, b) => {
  if (a.sequence === null && b.sequence === null) return byText(a.run, b.run);
  if (a.sequence === null || b.sequence === null) return a.sequence === null ? -1 : 1;
  return a.sequence - b.sequence;
});

export const highest = (list) => Math.max(0, ...list.map((e) => e.sequence ?? 0));
export const topOf = (floor, list) => Math.max(floor, highest(list));
export const nextPlace = (list, top = 0) => 1 + topOf(top, list);

export const startFrom = (found, { stored, placed, tied }) => {
  if (found === "Sealed" || (found === "Absent" && !stored)) return "Go";
  if (found !== "Older" || placed) return "Rebuild";
  return !stored || tied ? "Settle" : "Migrate";
};

export function doomedRuns(list, keep, needed) {
  if (keep === null || list.length <= keep) return [];
  const ordered = inCommitOrder(list), first = ordered[ordered.length - keep];
  const unsure = (e) => e.sequence === null && first.sequence === null && secondOf(e.run) === secondOf(first.run);
  return ordered.slice(0, -keep).filter((e) => !needed.has(e.run) && !unsure(e));
}

export function partsOf(file) {
  const [, sequence, run] = FILE.exec(file);
  return { file, run, sequence: sequence ? Number(sequence) : null };
}

export const stillExpected = ({ missing, expected, before, removed }) => [...new Set([...missing, ...[...expected, ...before].filter((file) => !removed.includes(partsOf(file).run))])];

export function recalled(store) {
  const named = (list) => Array.isArray(list) && list.every((file) => typeof file === "string" && FILE.test(file));
  if (![store?.missing, store?.expected, store?.before].every(named) || !Array.isArray(store.removed)) return null;
  const digests = Object.fromEntries(Object.entries(Object(store.digests)).filter(([file, held]) => FILE.test(file) && typeof held === "string"));
  return Number.isInteger(store.top) && store.top >= 0 && store.top <= LAST_PLACE ? { missing: stillExpected(store), floor: store.top, digests } : null;
}

export function storedRuns(state) {
  const files = readdirSync(join(state, "runs")).filter((file) => file.endsWith(".json.gz")), strange = files.find((file) => !FILE.test(file));
  if (strange) throw new InvalidData(`${strange} is not named like a stored run. A newer copy of the skill may have written it: update this one, or move the file out of ${join(state, "runs")}`);
  const list = files.map(partsOf);
  for (const key of ["run", "sequence"]) {
    const seen = new Map();
    for (const e of list) {
      if (e[key] === null) continue;
      if (seen.has(e[key])) throw new InvalidData(`${seen.get(e[key])} and ${e.file} claim the same ${key === "run" ? "run" : "place"}. Move the one that does not belong out of ${join(state, "runs")}`);
      seen.set(e[key], e.file);
    }
  }
  return inCommitOrder(list);
}
export const listRuns = (state) => storedRuns(state).map((e) => e.run);

export const readRunFile = (path) => readFileSync(path);

export const tiedNewest = (list) => list.filter((e) => e === list.at(-1) || (e.sequence === null && list.at(-1).sequence === null && secondOf(e.run) === secondOf(list.at(-1).run)));

function open(state, entry, read = readRunFile) {
  const bytes = read(join(state, "runs", entry.file));
  let stored;
  try { stored = JSON.parse(gunzipSync(bytes).toString("utf8")); } catch { throw new InvalidData(`run ${entry.run} is damaged and cannot be read`); }
  if (digest(stored.snapshot) !== stored.digest || stored.snapshot.run !== entry.run) throw new InvalidData(`run ${entry.run} was changed after it was stored`);
  return stored.snapshot;
}

const opens = (state, entry) => { try { return Boolean(open(state, entry)); } catch { return false; } };
const bytesOf = (state, { file }) => { try { return createHash("sha256").update(readFileSync(join(state, "runs", file))).digest("hex"); } catch { return null; } };

export const untouched = (recorded, found) => typeof recorded === "string" && recorded === found;
export const keptDigests = (was, fresh, files) => Object.fromEntries(files.filter((file) => was[file] ?? fresh[file]).map((file) => [file, was[file] ?? fresh[file]]));
export const freshDigests = (state, list, was) => Object.fromEntries(list.filter((e) => !was[e.file] && opens(state, e)).map((e) => [e.file, bytesOf(state, e)]));
export const openRuns = (state, list) => list.filter((e) => opens(state, e));

export function changedRuns(state, was = {}) {
  const list = storedRuns(state), recorded = { ...freshDigests(state, list, was), ...was };
  return list.filter((e) => !untouched(recorded[e.file], bytesOf(state, e))).map((e) => e.file);
}

export function setAside(state, files, stamp) {
  const folder = join(state, AWAY, stamp);
  if (files.length) mkdirSync(folder, { recursive: true, mode: 0o700 });
  for (const file of files) renameSync(join(state, "runs", file), join(folder, file));
  return folder;
}
export const runsAside = (state) => (existsSync(join(state, AWAY)) ? readdirSync(join(state, AWAY), { recursive: true }).map((path) => basename(path)).filter((file) => FILE.test(file)) : []);

export const sealRun = (snapshot) => gzipSync(stable({ digest: digest(snapshot), snapshot }));

export function saveRun(state, snapshot, top = 0) {
  const list = storedRuns(state), place = nextPlace(list, top);
  if (!RUN.test(snapshot.run)) throw new InvalidData(`${JSON.stringify(snapshot.run)} is not a run id`);
  if (list.some((e) => e.run === snapshot.run)) throw new InvalidData(`run ${snapshot.run} is already stored, and a stored run never changes`);
  if (place > LAST_PLACE) throw new InvalidData("no place is left for another run");
  const path = join(state, "runs", `${String(place).padStart(9, "0")}-${snapshot.run}.json.gz`);
  writeWhole(path, sealRun(snapshot), 0o400);
  return path;
}

export function loadRun(state, run) {
  const list = storedRuns(state), here = list.slice(-5).map((e) => e.run).join(", ") || "none";
  if (!RUN.test(run)) throw new UsageError(`${JSON.stringify(run)} is not a run id. Runs here: ${here}`);
  const entry = list.find((e) => e.run === run);
  if (!entry) throw new UsageError(`no run ${run}. Runs here: ${here}`);
  return open(state, entry);
}

function lastOf(state, list, read) {
  const last = list.at(-1);
  if (!last) throw new UsageError("no run is stored yet. Runs here: none");
  const tied = tiedNewest(list), found = tied.map((e) => open(state, e, read)).sort((a, b) => byText(b.clock, a.clock));
  if (found.length > 1 && found[0].clock === found[1].clock) throw new InvalidData(`the order of the newest runs is unknown, because an older version stored them in the same second. Name one: ${tied.map((e) => e.run).join(", ")}`);
  return found[0];
}

export function latestRun(state, read = readRunFile) {
  for (let left = 5; ; left -= 1) {
    try { return lastOf(state, storedRuns(state), read); } catch (error) { if (error.code !== "ENOENT" || !left) throw error; }
  }
}

export function removeRun(state, run) {
  const entry = storedRuns(state).find((e) => e.run === run), path = join(state, "runs", entry.file);
  chmodSync(path, 0o600);
  unlinkSync(path);
}
