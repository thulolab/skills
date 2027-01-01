import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { dayNumber, GROUPS_FILE, groupsAt, groupsOf, LEDGER_FILE, parseGroups, realDay } from "./page-groups-record.ts";
import { lostRecords, openingHits } from "./page-groups-verdict.ts";

export function lostSince(then: (file: string) => string | null, web: string): string[] {
  const now = (file: string) => (existsSync(resolve(web, file)) ? readFileSync(resolve(web, file), "utf8") : null);
  const [ledger, groups] = [then(LEDGER_FILE), then(GROUPS_FILE)];
  if (ledger === null || groups === null) return [];
  const [ledgerNow, groupsNow] = [now(LEDGER_FILE), now(GROUPS_FILE)];
  if (ledgerNow === null || groupsNow === null) return [`${ledgerNow === null ? LEDGER_FILE : GROUPS_FILE} is gone`];
  const earlier = groupsAt(then);
  try {
    const opened = openingHits(groupsOf(parseGroups(groupsNow)), dayNumber(realDay(), "today"), earlier);
    return [...lostRecords({ ledger, groups }, { ledger: ledgerNow, groups: groupsNow }), ...opened.map(([where, message]) => where + ": " + message)];
  } catch (error) { return [`${GROUPS_FILE} cannot be read: ${(error as Error).message}`]; }
}
