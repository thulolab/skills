import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { listRuns, sealRun } from "./runs.mjs";
import { ledgers } from "./budget.mjs";
import { InvalidData, writeJson, writeWhole } from "./util.mjs";

const CERTIFY = join(import.meta.dirname, "../certify.mjs");
const localDay = (moment) => { const at = new Date(moment); return [at.getFullYear(), at.getMonth() + 1, at.getDate()].map((part) => String(part).padStart(2, "0")).join("-"); };
const ask = (...args) => { const r = spawnSync(process.execPath, [CERTIFY, ...args], { encoding: "utf8" }); return { ok: r.status === 0, text: (r.stderr || r.error?.message || `certify.mjs ended with ${r.status ?? r.signal}`).trim() }; };

export const certify = (bundle, kind, { site, run, clock }) => ask("issue", "--kind", kind, "--bundle", bundle, "--site", site, "--run", run, "--as-of", localDay(clock));

function bundleOf(folder, snapshot, report) {
  writeWhole(join(folder, "run.json.gz"), sealRun(snapshot));
  writeWhole(join(folder, "report.json"), JSON.stringify(report) + "\n");
  return certify(folder, "scorecard", { site: report.site, run: report.run, clock: report.clock });
}

export function storeReport(state, snapshot, report) {
  const folder = join(state, "reports", report.run), got = bundleOf(folder, snapshot, report);
  if (!got.ok) throw new InvalidData(`the report of run ${report.run} was refused, so it is not shown or stored. Its files are in ${folder}\n${got.text}`);
  return folder;
}

export function checkReport(snapshot, report) {
  const folder = mkdtempSync(join(tmpdir(), "scorecard-"));
  try {
    const got = bundleOf(folder, snapshot, report);
    if (!got.ok) throw new InvalidData(`the report of run ${report.run} was refused, so it is not shown\n${got.text}`);
  } finally { rmSync(folder, { recursive: true }); }
}

export function dropReports(state) {
  const folder = join(state, "reports"), stored = new Set(listRuns(state));
  if (existsSync(folder)) for (const run of readdirSync(folder)) if (!stored.has(run)) rmSync(join(folder, run), { recursive: true });
}

export const certifyHistory = (state, { store }, now) => (store?.latest ? certify(state, "history", { site: store.site, run: store.latest, clock: now }) : { ok: true });

export function checkHistory(state, { store }) {
  if (!store?.latest) return { ok: true, none: true };
  const got = ask("check", "--kind", "history", "--bundle", state, "--site", store.site, "--run", store.latest);
  const [, changed] = /after the certificate was issued: (.+)\./.exec(got.text) ?? [], upgraded = changed && !/\b(inputs|output)\b/.test(changed);
  return upgraded ? certifyHistory(state, { store }, new Date().toISOString()) : got;
}

export function certifySpending(state, statement) {
  const folder = join(state, "spending"), all = ledgers(join(state, "audits"));
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  writeJson(join(folder, "ledgers.json"), all);
  writeJson(join(folder, "spending.json"), statement);
  return certify(folder, "spending", { site: statement.site, run: statement.clock, clock: statement.clock });
}
