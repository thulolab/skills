import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { GROUPS_FILE, LEDGER_FILE } from "./page-groups-record.ts";
import { lostRecords } from "./page-groups-verdict.ts";

export function lostSince(then: (file: string) => string | null, web: string): string[] {
  const now = (file: string) => (existsSync(resolve(web, file)) ? readFileSync(resolve(web, file), "utf8") : null);
  const [ledger, groups] = [then(LEDGER_FILE), then(GROUPS_FILE)];
  if (ledger === null || groups === null) return [];
  const [ledgerNow, groupsNow] = [now(LEDGER_FILE), now(GROUPS_FILE)];
  if (ledgerNow === null || groupsNow === null) return [`${ledgerNow === null ? LEDGER_FILE : GROUPS_FILE} is gone`];
  try { return lostRecords({ ledger, groups }, { ledger: ledgerNow, groups: groupsNow }); } catch (error) { return [`${GROUPS_FILE} cannot be read: ${(error as Error).message}`]; }
}
