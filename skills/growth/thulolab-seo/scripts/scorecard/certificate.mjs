import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { changedRuns, listRuns, sealRun } from "./runs.mjs";
import { storeLedgers } from "./budget.mjs";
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

function damage(state, store) {
  const changed = changedRuns(state, store?.digests);
  return changed.length ? { ok: false, text: `${changed.join(", ")} changed after it was stored, or cannot be read, so the history in ${state} is not certified. Put the file back from a backup and run the scorecard again, or run: scorecard.mjs rebuild --site <folder>. That moves it to ${join(state, "damaged")} and names it as missing from then on` } : null;
}

export const certifyHistory = (state, { store }, now) => damage(state, store) ?? (store?.latest ? certify(state, "history", { site: store.site, run: store.latest, clock: now }) : { ok: true });

export function checkHistory(state, { store }) {
  const broken = damage(state, store);
  if (broken) return broken;
  if (!store?.latest) return { ok: true, none: true };
  const got = ask("check", "--kind", "history", "--bundle", state, "--site", store.site, "--run", store.latest);
  const [, changed] = /after the certificate was issued: (.+)\./.exec(got.text) ?? [], upgraded = changed && !/\b(inputs|output)\b/.test(changed);
  return upgraded ? certifyHistory(state, { store }, new Date().toISOString()) : got;
}

export function certifySpending(state, statement) {
  const folder = join(state, "spending");
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  storeLedgers(state);
  writeJson(join(folder, "spending.json"), statement);
  return certify(folder, "spending", { site: statement.site, run: statement.clock, clock: statement.clock });
}
