import { readJsonOr, writeJson } from "./util.mjs";

export function budget(path, { prompts, usd, usdPerCall, retries }, clock = () => new Date().toISOString()) {
  const ledger = readJsonOr(path, { version: 1, calls: {} });
  const save = () => writeJson(path, ledger);
  const tries = 1 + retries;
  const costOf = (call) => {
    const open = call.attempts.some((a) => a.finishedAt === null);
    const spent = call.attempts.reduce((n, a) => n + (a.usd ?? usdPerCall), 0);
    return call.settled && !open ? spent : Math.max(call.reserved, spent);
  };
  const committed = () => Object.values(ledger.calls).reduce((n, call) => n + costOf(call), 0);
  return {
    allowed: prompts > 0 && usd > 0 && usdPerCall > 0,
    committed,
    calls: ledger.calls,
    begin(key) {
      const call = ledger.calls[key];
      if (call?.settled) return { ok: false, code: "settled", text: "already collected or given up" };
      if (call && call.attempts.length >= tries) return { ok: false, code: "tries", text: `failed ${call.attempts.length} times` };
      if (!call) {
        if (Object.keys(ledger.calls).length >= prompts) return { ok: false, code: "prompts", text: `the cap of ${prompts} prompts is reached` };
        if (committed() + usdPerCall * tries > usd + 1e-9) return { ok: false, code: "usd", text: `the cap of $${usd} leaves no room for another call` };
        ledger.calls[key] = { reserved: usdPerCall * tries, settled: false, attempts: [] };
      }
      ledger.calls[key].attempts.push({ startedAt: clock(), finishedAt: null, usd: null, outcome: "started" });
      save();
      return { ok: true };
    },
    finish(key, { usd: cost, ok, outcome }) {
      const call = ledger.calls[key];
      Object.assign(call.attempts.at(-1), { finishedAt: clock(), usd: cost, outcome });
      call.settled = ok || call.attempts.length >= tries;
      save();
    },
  };
}
