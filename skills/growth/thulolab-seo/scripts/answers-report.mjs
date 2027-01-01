import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lostBuyers, openIn, planFor, readPlan, unansweredIn, waitingIn } from "./answers-plan.mjs";
import { ownsUrl } from "./scorecard/config.mjs";
import { MEASURES } from "./scorecard/answers.mjs";
import { stateFor } from "./scorecard/store.mjs";
import { InvalidData, readJson, UsageError } from "./scorecard/util.mjs";

const SETTINGS = ["surface", "locale", "signedIn", "context", "method"];
const BY_HAND = ["paste", "capture"];
const flat = (text) => text.normalize("NFC").replace(/\s+/g, " ").trim();
const byCode = (a, b) => (a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1);
const pick = (from, keys) => Object.fromEntries(keys.map((key) => [key, from?.[key]]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const rowOf = (audit, labels, config) => (capture) => {
  const owned = (urls) => urls.some((url) => ownsUrl(config, url)), label = labels[capture.id];
  return {
    engine: capture.engine, prompt: capture.prompt, capture: capture.id,
    retrieved: owned(capture.trace.urls) ? "yes" : capture.trace.complete ? "no" : "unknown",
    cited: !capture.links ? "unknown" : owned(capture.links) ? "yes" : "no",
    named: label.named, recommended: label.recommended,
  };
};

const counting = (report) => report.engines.flatMap(({ engine }) => ["unbranded", "branded"].flatMap((panel) => {
  const asked = report.prompts.filter(({ id }) => id.startsWith("b") === (panel === "branded"));
  const rows = new Map(report.rows.filter((row) => row.engine === engine).map((row) => [row.prompt, row]));
  return MEASURES.map((measure) => {
    const count = (value) => asked.filter(({ id }) => (rows.get(id)?.[measure] ?? "unknown") === value).length;
    return { engine, panel, measure, yes: count("yes"), no: count("no"), unknown: count("unknown") };
  });
}));

const refusal = (now, then, cohort) => {
  if (!same(now.prompts, then.prompts) || now.wrapper !== then.wrapper) return "prompts";
  const before = then.engines.find(({ engine }) => engine === cohort.engine);
  if (!before) return "engine";
  if (!same(before.settings, cohort.settings)) return "settings";
  return same(before.models, cohort.models) ? null : "model";
};

const changes = (now, then) => now.engines.map((cohort) => {
  const { engine } = cohort, refused = refusal(now, then, cohort);
  if (refused) return { engine, refused, moves: [] };
  const valueIn = (rows) => { const found = new Map(rows.filter((row) => row.engine === engine).map((row) => [row.prompt, row])); return (id, measure) => found.get(id)?.[measure] ?? "unknown"; };
  const before = valueIn(then.rows), after = valueIn(now.rows), plain = now.prompts.filter(({ id }) => id.startsWith("p"));
  return { engine, refused, moves: MEASURES.map((measure) => {
    const count = (a, b) => plain.filter(({ id }) => before(id, measure) === a && after(id, measure) === b).length;
    const gained = count("no", "yes"), lost = count("yes", "no"), kept = count("yes", "yes");
    return { measure, joint: kept + gained + lost + count("no", "no"), before: kept + lost, after: kept + gained, gained, lost };
  }) };
});

export const spentIn = (ledger) => Object.values(ledger?.calls ?? {}).flatMap(({ attempts }) => attempts).filter(({ free }) => !free).reduce((sum, { charge }) => sum + (charge ?? 0), 0);

export const answerReport = ({ audit, prompts, labels, config, plan, facts, ledger, since, earlier, folder }) => {
  const settingsOf = (capture) => audit.engines[capture.engine], fresh = audit.captures.filter((capture) => (capture.context || settingsOf(capture).context) === "fresh"), days = audit.captures.map(({ capturedAt }) => capturedAt.slice(0, 10)).sort();
  const report = {
    version: 1, audit: audit.audit, since: since ?? null,
    terms: { buyers: config.answers.buyers, repeats: config.answers.repeats, panel: pick(config.answers.panel, ["unbranded", "branded"]), owned: config.owned },
    wrapper: audit.wrapper, first: days[0], last: days.at(-1),
    prompts: [...prompts.values()].map(({ id, prompt }) => ({ id, prompt: flat(prompt) })),
    engines: Object.entries(audit.engines).map(([engine, settings]) => ({ engine, settings: pick(settings, SETTINGS), models: [...new Set(audit.captures.filter((capture) => capture.engine === engine).map((capture) => capture.model || settings.model || null))].sort(byCode) })),
    rows: fresh.filter(({ sample }) => sample === 1).map(rowOf(audit, labels, config)),
  };
  report.totals = counting(report);
  report.lost = lostBuyers(report.rows, config.answers.buyers).map(({ engine, prompt, capture }) => ({ engine, prompt, capture, fix: planFor(plan, { engine, prompt })?.fix ?? null }));
  report.unanswered = unansweredIn(report.rows, Object.keys(audit.engines), [...prompts.keys()]);
  report.open = openIn(report.rows, fresh, labels, config.answers.buyers);
  report.claims = facts.assertions.length;
  report.due = waitingIn(folder, plan.fixes, audit).map(({ fix, day }) => ({ fix, day }));
  report.spent = spentIn(ledger);
  report.changes = earlier ? changes(report, earlier) : [];
  return report;
};

const ledgerOf = (audit, config, given) => {
  const paid = Object.entries(audit.engines).filter(([, { method }]) => !BY_HAND.includes(method)).map(([engine]) => engine);
  const path = given ?? (paid.length ? join(stateFor(config.site), "audits", `${audit.audit}.json`) : null);
  if (path && !existsSync(path)) throw new UsageError(`${paid.join(", ")} was paid for and ${path} is missing. Pass the ledger of this audit with --ledger`);
  return path;
};

export const certifyAnswers = ({ folder, promptsFile, audit, prompts, labels, config, site, ledgerPath, since }) => {
  const paidPath = ledgerOf(audit, config, ledgerPath), ledger = paidPath && readJson(paidPath), before = since && join(folder, "..", since, "answer-audit.json");
  if (since && !existsSync(before)) throw new InvalidData(`${since}/answer-audit.json is missing. Certify the earlier audit first`);
  const factsFile = join(folder, "facts.json"), facts = existsSync(factsFile) ? readJson(factsFile, "facts.json") : null;
  if (!Array.isArray(facts?.assertions)) throw new InvalidData(`facts.json ${facts ? "has no list of assertions" : "is missing"}. Write the claims you checked. When you checked none, write {"version":1,"assertions":[]}, and the certificate says so`);
  const report = answerReport({ audit, prompts, labels, config, folder, plan: readPlan(folder), facts, ledger, since, earlier: since ? readJson(before) : null });
  copyFileSync(promptsFile, join(folder, "prompts.md"));
  if (ledger) copyFileSync(paidPath, join(folder, "asks.json"));
  writeFileSync(join(folder, "answer-audit.json"), JSON.stringify(report, null, 2) + "\n");
  const issued = spawnSync(process.execPath, [join(import.meta.dirname, "certify.mjs"), "issue", "--kind", "answer-audit", "--bundle", folder, "--site", site, "--run", audit.audit], { stdio: "inherit" });
  return { report, code: issued.status ?? 6 };
};
