import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { lock } from "./lock.mjs";
import { ageInDays, InvalidData, readJson, readJsonOr, sum, UsageError, writeJson } from "./util.mjs";

export const WINDOW = 28;
const UNIT = 1000000, TURNS = 200, PAUSE = 25;
export const dollars = (units) => `$${(units / UNIT).toFixed(2)}`;

export function toUnits(usd) {
  if (typeof usd !== "number" || !Number.isFinite(usd) || usd < 0) return null;
  if (usd > 0 && usd < 1 / UNIT) return 1;
  const [whole, part = ""] = String(usd).split("."), units = Number(whole) * UNIT + Number(part.padEnd(6, "0").slice(0, 6)) + (/[1-9]/.test(part.slice(6)) ? 1 : 0);
  return Number.isSafeInteger(units) ? units : null;
}
export const readUsd = (text) => (/^\d+(\.\d{1,6})?$/.test(text ?? "") ? Number(text) : null);
export const isExact = (usd) => toUnits(usd) !== null && !/e-/.test(String(usd)) && (String(usd).split(".")[1] ?? "").length <= 6;

export const costOf = (a) => a.charge ?? a.hold;
export const counts = (a, now) => !a.free && (a.charge === null || !(ageInDays(a.finishedAt ?? a.startedAt, now) >= WINDOW));
export const live = (call, now) => call.attempts.some((a) => counts(a, now));
const spentOn = (call) => sum(call.attempts.map(costOf));
export const liability = (call, now) => (!live(call, now) ? 0 : call.settled ? spentOn(call) : Math.max(call.reserved, spentOn(call)));
export const overrun = (call) => call.attempts.some((a) => a.charge > a.hold && !a.confirmed);
const triesOf = (call) => call.attempts.filter((a) => !a.free).length;

export function admission(calls, call, { cap, prompts, perCall, tries }, now) {
  if (calls.some(overrun)) return { code: "halt" };
  if (call?.settled) return { code: "settled" };
  if (call && triesOf(call) >= tries) return { code: "tries" };
  if (call?.attempts.some((a) => a.charge === null && a.finishedAt === null)) return { code: "unknown" };
  const others = calls.filter((c) => c !== call);
  if (!(call && live(call, now)) && others.filter((c) => live(c, now)).length >= prompts) return { code: "prompts" };
  const reserved = Math.max(call?.reserved ?? 0, (call ? spentOn(call) : 0) + perCall * (call ? 1 : tries));
  if (sum(others.map((c) => liability(c, now))) + reserved > cap) return { code: "usd" };
  return { code: "ok", reserved };
}

function upgrade(ledger, path) {
  if (ledger.version === 2) return ledger;
  const broken = () => new InvalidData(`${path} holds an amount nobody can read. Correct it from the provider's billing page before any paid call`);
  const held = (usd) => toUnits(usd) ?? (() => { throw broken(); })();
  if (ledger.version !== 1 || !ledger.calls) throw broken();
  const attempt = ({ usd, hold, ...rest }) => ({ ...rest, hold: held(hold), charge: usd === null ? null : held(usd) });
  return { version: 2, unit: "one millionth of a dollar", calls: Object.fromEntries(Object.entries(ledger.calls).map(([key, call]) => [key, { ...call, reserved: held(call.reserved), attempts: call.attempts.map(attempt) }])) };
}
const EMPTY = { version: 2, unit: "one millionth of a dollar", calls: {} };
const readLedger = (path) => upgrade(readJsonOr(path, structuredClone(EMPTY)), path);

const keptAsk = (b, a) => a.hold === b.hold && (!b.confirmed || Boolean(a.confirmed)) && (b.charge === null || (a.charge !== null && Boolean(a.free) === Boolean(b.free) && (a.charge === b.charge || Boolean(a.confirmed))));
export const keptCall = (b, a) => a.attempts.length >= b.attempts.length && (!b.settled || a.settled) && a.reserved >= b.reserved && b.attempts.every((ask, i) => keptAsk(ask, a.attempts[i]));
export const shownPath = (state) => join(state, "spending/ledgers.json");

function keepsWhatWasShown(folder) {
  const path = shownPath(dirname(folder)), now = ledgers(folder);
  const before = Object.entries(readJsonOr(path, {})).map(([audit, ledger]) => [audit, upgrade(ledger, path)]);
  const gone = before.flatMap(([audit, { calls }]) => Object.entries(calls).filter(([key, call]) => !(now[audit]?.calls[key] && keptCall(call, now[audit].calls[key]))).map(([key]) => [audit, key]));
  if (!gone.length) return now;
  const files = [...new Set(gone.map(([audit]) => join(folder, `${audit}.json`)))];
  throw new InvalidData(`paid asks that the last spending statement counted are gone or were changed: ${gone.slice(0, 5).map((at) => at.join("/")).join(", ")}${gone.length > 5 ? ` and ${gone.length - 5} more` : ""}. Nothing was asked and no amount is shown, because what is left reads as too little. Put back ${files.join(", ")}. The last copy of each is in ${path}, under the name of the file without .json`);
}

export const storeLedgers = (state) => {
  const folder = join(state, "audits");
  return alone(folder, () => writeJson(shownPath(state), keepsWhatWasShown(folder)));
};

export function ledgers(folder) {
  if (!existsSync(folder)) return {};
  return Object.fromEntries(readdirSync(folder).filter((name) => name.endsWith(".json")).sort().map((name) => [name.slice(0, -5), upgrade(readJson(join(folder, name)), join(folder, name))]));
}

function alone(folder, work) {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const wait = new Int32Array(new SharedArrayBuffer(4));
  for (let turn = 0; turn < TURNS; turn += 1) {
    const held = lock(folder);
    if (held.ok) { try { return work(); } finally { held.release(); } }
    Atomics.wait(wait, 0, 0, PAUSE);
  }
  throw new InvalidData(`another process holds the spending ledger in ${folder}. Try again when it ends`);
}

const WHY = {
  halt: () => "a past ask cost more than it was allowed to. Read scorecard.mjs budget and settle it first",
  settled: () => "already collected or given up",
  tries: (call) => `failed ${triesOf(call)} times`,
  unknown: () => "an earlier ask ended without an answer and may have been charged. Settle it with scorecard.mjs budget",
  prompts: (_, terms) => `the cap of ${terms.prompts} prompts in ${WINDOW} days is reached`,
  usd: (_, terms) => `the cap of ${dollars(terms.cap)} in ${WINDOW} days leaves no room for another call`,
  bound: () => "paid asks are off until budgets.acceptOverrun is true",
};
const refuse = (code, call, terms) => ({ ok: false, code, text: WHY[code](call, terms) });

export function budget(path, { prompts, usd, usdPerCall, retries, acceptOverrun }, clock = () => new Date().toISOString()) {
  if (!isExact(usd) || !isExact(usdPerCall)) throw new InvalidData("budgets.usd and budgets.usdPerCall must be whole millionths of a dollar or more");
  const folder = dirname(path), terms = { cap: toUnits(usd), prompts, perCall: toUnits(usdPerCall), tries: 1 + retries };
  const allowed = acceptOverrun === true && prompts > 0 && terms.cap > 0 && terms.perCall > 0;
  const change = (work) => alone(folder, () => {
    const ledger = readLedger(path), result = work(ledger);
    writeJson(path, ledger);
    return result;
  });
  const open = (ledger, key, is) => ledger.calls[key]?.attempts.findLast(is) ?? (() => { throw new UsageError(`${key} has no such ask in ${path}`); })();
  const running = (a) => a.charge === null && a.finishedAt === null;
  return {
    allowed,
    committed: () => sum(Object.values(readLedger(path).calls).map((call) => liability(call, clock()))) / UNIT,
    begin(key) {
      if (!allowed) return refuse("bound");
      return change((ledger) => {
        keepsWhatWasShown(folder);
        const now = clock(), call = ledger.calls[key];
        const elsewhere = readdirSync(folder).filter((name) => name.endsWith(".json") && join(folder, name) !== path).flatMap((name) => Object.values(readLedger(join(folder, name)).calls));
        const got = admission([...Object.values(ledger.calls), ...elsewhere], call, terms, now);
        if (got.code !== "ok") return refuse(got.code, call, terms);
        ledger.calls[key] = { settled: false, attempts: [], ...call, reserved: got.reserved };
        ledger.calls[key].attempts.push({ startedAt: now, finishedAt: null, charge: null, hold: terms.perCall, outcome: "started" });
        return { ok: true };
      });
    },
    finish: (key, { usd: cost, ok, outcome }) => change((ledger) => {
      Object.assign(open(ledger, key, running), { finishedAt: clock(), charge: toUnits(cost), outcome });
      ledger.calls[key].settled = ok || triesOf(ledger.calls[key]) >= terms.tries;
    }),
    release: (key, outcome) => change((ledger) => { Object.assign(open(ledger, key, running), { finishedAt: clock(), charge: 0, free: true, outcome }); }),
    settle: (key, { usd: cost, note }) => change((ledger) => {
      if (!note?.trim()) throw new UsageError("a settled ask needs a note that says where the amount was read");
      if (toUnits(cost) === null) throw new UsageError("--usd must be the amount the provider billed, in plain digits such as 0.42");
      const ask = open(ledger, key, (a) => !a.confirmed && (a.charge === null || a.charge > a.hold));
      Object.assign(ask, { reported: ask.charge, charge: toUnits(cost), finishedAt: ask.finishedAt ?? clock(), confirmed: { at: clock(), note: note.trim() } });
      ledger.calls[key].settled ||= triesOf(ledger.calls[key]) >= terms.tries;
    }),
  };
}
