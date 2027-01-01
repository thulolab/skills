import { existsSync } from "node:fs";
import { join } from "node:path";
import { budget, counts, dollars, ledgers, liability, live, overrun, toUnits, WINDOW } from "./budget.mjs";
import { certifySpending } from "./certificate.mjs";
import { loadConfig } from "./config.mjs";
import { HELD, lock, stateFor } from "./store.mjs";
import { InvalidData, sum, UsageError } from "./util.mjs";

const openAsks = (all) => Object.entries(all).flatMap(([audit, { calls }]) => Object.entries(calls).flatMap(([key, call]) => {
  const ask = call.attempts.findLast((a) => !a.confirmed && (a.charge === null || a.charge > a.hold));
  return ask ? [{ id: `${audit}/${key}`, startedAt: ask.startedAt, outcome: ask.outcome, text: ask.charge === null ? `${dollars(ask.hold)} held, the bill is unknown` : `billed ${dollars(ask.charge)} against ${dollars(ask.hold)} allowed` }] : [];
}));

export function statementOf(config, state, now = new Date().toISOString()) {
  const all = ledgers(join(state, "audits")), calls = Object.values(all).flatMap((ledger) => Object.values(ledger.calls)), asks = calls.flatMap((call) => call.attempts), open = openAsks(all);
  const cap = toUnits(config.budgets.usd), committed = sum(calls.map((call) => liability(call, now))), halted = calls.some(overrun);
  const statement = {
    site: config.site, clock: now, cap, committed, halted, live: calls.filter((call) => live(call, now)).length,
    charged: sum(asks.filter((a) => a.charge !== null && counts(a, now)).map((a) => a.charge)), held: sum(asks.filter((a) => a.charge === null).map((a) => a.hold)),
    open: open.map((ask) => ask.id), clear: !halted && committed <= cap && !open.length,
  };
  return { statement, open };
}

export function certifiedStatement(config, state) {
  const made = statementOf(config, state), got = certifySpending(state, made.statement);
  if (!got.ok) throw new InvalidData(`the spending statement was refused, so it is not shown\n${got.text}`);
  return made;
}

export function budgetScorecard(o) {
  const { config } = loadConfig(o.site, o.config), state = stateFor(config.site), folder = join(state, "audits");
  if (o.settle) {
    const [, audit, key] = o.settle.match(/^([^/]+)\/(.+)$/) ?? [];
    if (!audit || !existsSync(join(folder, `${audit}.json`))) throw new UsageError(`--settle takes an open ask as the budget command prints it, not ${o.settle}`);
    const held = lock(state);
    if (!held.ok) return { code: 1, error: `Nothing was settled, because ${HELD(held.holder)} and may still wait for that answer. Try again when it ends.` };
    try { budget(join(folder, `${audit}.json`), config.budgets).settle(key, { usd: o.usd === undefined ? null : Number(o.usd), note: o.note }); } finally { held.release(); }
  } else if (o.usd !== undefined || o.note !== undefined) throw new UsageError("--usd and --note go with --settle");
  const { statement: s, open } = certifiedStatement(config, state);
  const lines = [
    `In the last ${WINDOW} days: ${dollars(s.charged)} charged, ${dollars(s.held)} held for asks with an unknown bill, ${dollars(s.committed)} committed of ${dollars(s.cap)}.`,
    `${s.live} of ${config.budgets.prompts} prompts used.`,
    s.halted ? "Paid asks are stopped: one cost more than it was allowed to." : s.committed > s.cap ? "Paid asks are stopped: the cap is already passed." : config.budgets.acceptOverrun ? "Paid asks may go on inside the cap. The last request of an ask can pass its own limit." : "Paid asks are off: budgets.acceptOverrun is not true.",
    ...open.map((ask) => `open: ${ask.id}, ${ask.text}, ${ask.outcome}, ${ask.startedAt}`),
    ...(open.length ? ["Read the amount on the provider's billing page, then run: scorecard.mjs budget --settle <open ask> --usd <amount> --note <where you read it>"] : []),
  ];
  return { code: s.clear ? 0 : 1, text: lines.join("\n") + "\n" };
}
