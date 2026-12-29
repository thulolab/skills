import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { ageInDays, readJson, readJsonOr, sum, writeJson } from "./util.mjs";

export const WINDOW = 28;
const spentOn = (call) => sum(call.attempts.map((a) => a.usd ?? a.hold));
const costOf = (call) => (call.settled ? spentOn(call) : Math.max(call.reserved, spentOn(call)));

function elsewhere(path, now) {
  const folder = dirname(path);
  if (!existsSync(folder)) return [];
  return readdirSync(folder).filter((name) => name.endsWith(".json") && join(folder, name) !== path)
    .flatMap((name) => Object.values(readJson(join(folder, name)).calls)).filter((call) => call.attempts.some((a) => ageInDays(a.startedAt, now) < WINDOW));
}

export function budget(path, { prompts, usd, usdPerCall, retries }, clock = () => new Date().toISOString()) {
  const ledger = readJsonOr(path, { version: 1, calls: {} });
  const save = () => writeJson(path, ledger);
  const tries = 1 + retries, others = elsewhere(path, clock());
  const committed = () => sum(Object.values(ledger.calls).map(costOf));
  return {
    allowed: prompts > 0 && usd > 0 && usdPerCall > 0,
    committed,
    calls: ledger.calls,
    begin(key) {
      const call = ledger.calls[key];
      if (call?.settled) return { ok: false, code: "settled", text: "already collected or given up" };
      if (call && call.attempts.length >= tries) return { ok: false, code: "tries", text: `failed ${call.attempts.length} times` };
      if (!call && Object.keys(ledger.calls).length + others.length >= prompts) return { ok: false, code: "prompts", text: `the cap of ${prompts} prompts in ${WINDOW} days is reached` };
      const need = call ? spentOn(call) + usdPerCall : usdPerCall * tries;
      if (committed() - (call ? costOf(call) : 0) + sum(others.map(costOf)) + need > usd + 1e-9) return { ok: false, code: "usd", text: `the cap of $${usd} in ${WINDOW} days leaves no room for another call` };
      ledger.calls[key] ??= { reserved: 0, settled: false, attempts: [] };
      ledger.calls[key].reserved = Math.max(ledger.calls[key].reserved, need);
      ledger.calls[key].attempts.push({ startedAt: clock(), finishedAt: null, usd: null, hold: usdPerCall, outcome: "started" });
      save();
      return { ok: true };
    },
    finish(key, { usd: cost, ok, outcome }) {
      const call = ledger.calls[key];
      Object.assign(call.attempts.at(-1), { finishedAt: clock(), usd: cost, outcome });
      call.settled = ok || call.attempts.length >= tries;
      save();
    },
    undo(key) {
      ledger.calls[key].attempts.pop();
      if (!ledger.calls[key].attempts.length) delete ledger.calls[key];
      save();
    },
  };
}
