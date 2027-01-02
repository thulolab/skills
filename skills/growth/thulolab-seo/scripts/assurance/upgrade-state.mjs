import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { isExact, ledgers } from "../scorecard/budget.mjs";
import { changedRuns, loadRun, nextPlace, storedRuns } from "../scorecard/runs.mjs";
import { addressOf, belongs, findHistory, retain } from "../scorecard/store.mjs";
import { byText, InvalidData, readJson, stable, writeJson } from "../scorecard/util.mjs";

const UNIT = 1000000;
const paidIn = (state) => { const folder = join(state, "audits"); return existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(".json")).map((name) => join(folder, name)) : []; };
export const holdsAsks = (state) => paidIn(state).length > 0;
export const neverUpgraded = (state, folders) => {
  const { value, fault } = readable(() => ({ runs: existsSync(join(state, "runs")) ? storedRuns(state) : [], books: paidIn(state).map((path) => readJson(path)), past: existsSync(join(state, "history.json")) ? readJson(join(state, "history.json")) : {} }));
  return !fault && !existsSync(join(state, "assurance")) && Boolean(value.past) && !folders.some((dir) => existsSync(join(dir, "certificate.json"))) && !value.past.store && value.runs.every(({ sequence }) => sequence === null) && value.books.every((book) => book?.version === 1) && value.runs.length + value.books.length > 0;
};
const neverRemoved = (run) => { throw new Error(`the upgrade tried to remove the stored run ${run}`); };
const secondOf = (run) => run.slice(0, 15);

function readable(read) {
  try {
    return { value: read() };
  } catch (error) {
    if (!(error instanceof InvalidData)) throw error;
    return { fault: error.message };
  }
}

export function orderOf(state, list) {
  const clocks = new Map(), damaged = [];
  for (const { run } of list) {
    const { value, fault } = readable(() => loadRun(state, run));
    if (fault) damaged.push(run);
    clocks.set(run, value?.clock ?? null);
  }
  const groups = Object.values(Object.groupBy(list.map(({ run }) => run), secondOf));
  const settled = (group) => group.length === 1 || (group.every((run) => clocks.get(run)) && new Set(group.map((run) => clocks.get(run))).size === group.length);
  return {
    order: groups.map((group) => (settled(group) ? [...group].sort((a, b) => byText(clocks.get(a) ?? "", clocks.get(b) ?? "")) : [...group].sort())).flat(),
    unknown: groups.filter((group) => !settled(group)), damaged,
  };
}

function runs(job) {
  const { state } = job, { value: list, fault } = readable(() => (existsSync(join(state, "runs")) ? storedRuns(state) : []));
  if (fault) { job.say("open", join(state, "runs"), fault); return null; }
  const older = list.filter(({ sequence }) => sequence === null), held = job.records.state?.runs;
  const found = held ?? { ...orderOf(state, older), next: nextPlace(list) };
  const listed = held && older.length ? Object.keys(Object(readable(() => findHistory(state)).value?.history.store?.digests)) : [];
  const later = (inTheList) => (held ? older : []).filter(({ run, file }) => !held.order.includes(run) && listed.includes(file) === inTheList).map(({ run }) => run).join(", ");
  if (!held && older.length) job.say("ready", join(state, "runs"), `${older.length} runs from before the store kept places. Their files and ids stay, and the next run gets place ${found.next}`);
  for (const group of found.unknown) job.say("unknown", join(state, "runs"), `nobody can tell which of these was stored first: ${group.join(", ")}. Name one with --run`);
  for (const run of found.damaged) job.say("unknown", join(state, "runs"), `${run} cannot be read. It stays where it is`);
  if (later(false)) job.say("open", join(state, "runs"), `an older copy of the skill stored ${later(false)} after the upgrade. Update that copy`);
  if (later(true)) job.say("unknown", join(state, "runs"), `an older copy of the skill stored ${later(true)} after the upgrade, and the list of runs holds them now. Update that copy when it is still in use`);
  job.notes.state.runs = found;
  return list;
}

function history(job, list) {
  const { state, name, now } = job, path = join(state, "history.json");
  if (!list.length) return;
  const { start, fault, history: held } = findHistory(state);
  const { value: last } = readable(() => loadRun(state, list.at(-1).run)), address = held.store?.address ?? addressOf(last?.config ?? job.config.config);
  const { fault: taken } = readable(() => job.config && belongs(state, address, job.config.config));
  if (taken) { job.say("open", path, taken); return; }
  const changed = changedRuns(state, held.store?.digests);
  if (changed.length) { job.say("open", path, `${changed.join(", ")} changed after it was stored, or cannot be read. Put the file back from a backup, or run: scorecard.mjs rebuild --site <folder>, which moves it out and names it as missing`); return; }
  if (start === "Go") return;
  if (start === "Rebuild") { job.say("open", path, fault); return; }
  if (start === "Settle") { job.say("open", path, "the newest runs share one second, so no latest run can be named. Run the scorecard once, which settles it"); return; }
  const copy = job.staged(state);
  job.copyIn(join(state, "runs"));
  const { history: next } = retain(copy, null, { ...held, store: { site: name, address, since: now } }, neverRemoved);
  const issued = job.certify("issue", "--kind", "history", "--bundle", copy, "--site", name, "--run", next.store.latest);
  if (issued.code) { job.say("open", path, `the list of runs was refused. Run the scorecard once. ${issued.why}`); return; }
  job.change(path, join(state, "certificate.json"));
  job.say("ready", path, "the list of runs gets its certificate");
}

const amounts = (calls) => Object.entries(calls).flatMap(([key, call]) => [[key, call.reserved], ...call.attempts.flatMap((ask) => [[key, ask.hold], ...(ask.usd === null ? [] : [[key, ask.usd]])])]);
const unitsOf = (calls) => Object.entries(calls).flatMap(([key, call]) => [[key, call.reserved], ...call.attempts.flatMap((ask) => [[key, ask.hold], ...(ask.charge === null ? [] : [[key, ask.charge]])])]);
const faithful = (older, newer) => older.length === newer.length && older.every(([key, usd], at) => newer[at][0] === key && newer[at][1] >= usd * UNIT - 1e-4 && newer[at][1] < usd * UNIT + 1 + 1e-4);

function unsettled(job, path, calls, bill) {
  const open = Object.entries(calls).filter(([, { attempts }]) => attempts.some((ask) => ask[bill] === null)).map(([key]) => key);
  if (open.length) job.say("unknown", path, `the bill of ${open.join(", ")} is unknown and stays held in full. Settle it with scorecard.mjs budget --settle`);
  return open;
}

function ledger(job, path) {
  const { value: held, fault } = readable(() => readJson(path));
  if (fault) { job.say("open", path, `${fault}. Paid asks stay stopped`); return; }
  if (held === null) { job.say("open", path, "it holds nothing. Put it back from a backup. Paid asks stay stopped"); return; }
  if (held.version === 2) { job.say("current", path, "amounts are whole millionths of a dollar"); unsettled(job, path, held.calls, "charge"); return; }
  if (held.version !== 1) { job.say("unsupported", path, `ledger version ${held.version}`); return; }
  const target = job.staged(path), folder = join(target, "..");
  const alone = join(job.stage, "ledger", basename(path, ".json"));
  job.copyTo(path, join(alone, basename(path)));
  const { value: read, fault: broken } = readable(() => ledgers(alone)[basename(path, ".json")]);
  if (broken) { job.say("open", path, "holds an amount nobody can read, so it was left alone and paid asks stay stopped. Read the amount on the provider's billing page"); return; }
  mkdirSync(folder, { recursive: true });
  writeJson(target, read);
  const again = readJson(target), older = amounts(held.calls);
  if (stable(again) !== stable(read) || !faithful(older, unitsOf(again.calls))) { job.say("open", path, "the amounts did not come out the same, so the ledger was left alone. Report it"); return; }
  const rounded = [...new Set(older.filter(([, usd]) => !isExact(usd)).map(([key]) => key))];
  job.change(path);
  job.notes.state.ledgers = [...(job.notes.state.ledgers ?? []), { file: basename(path), rounded, unknownBills: unsettled(job, path, held.calls, "usd") }];
  job.say("ready", path, `${older.length} amounts become whole millionths of a dollar${rounded.length ? `, rounded up for ${rounded.join(", ")}` : ""}`);
}

export function surveyState(job) {
  const list = runs(job);
  if (list) history(job, list);
  const folder = join(job.state, "audits");
  for (const name of existsSync(folder) ? readdirSync(folder).filter((file) => file.endsWith(".json")).sort() : []) ledger(job, join(folder, name));
}
