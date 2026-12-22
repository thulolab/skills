import { CONFIG } from "../../site/lib/site-config.ts";
import { coverage, MANUAL_GROUPS } from "./seo/coverage.ts";

const ITEM = /^\* /;
const SECTION = /^## (\d+)\./;

export function checklistItems(text: string): Record<string, string> {
  const items: Record<string, string> = {};
  let section = 0, position = 0;
  for (const line of text.split(/\r?\n/)) {
    const heading = SECTION.exec(line);
    if (heading) { section = Number(heading[1]); position = 0; }
    else if (ITEM.test(line) && section) { position++; items[section + "." + position] = line.slice(2).trim(); }
  }
  return items;
}

export function coverageProblems(text: string, ruleIds: Set<string>): string[] {
  const items = checklistItems(text);
  const map = coverage();
  const problems: string[] = [];
  for (const [id, t] of Object.entries(items)) {
    if (!map.get(id)?.length) problems.push("checklist item " + id + " (" + t.slice(0, 50) + ") has no mapping in scripts/lib/seo/coverage.ts.");
  }
  for (const id of map.keys()) {
    if (!(id in items)) problems.push("scripts/lib/seo/coverage.ts maps " + id + ", which is not in seo/checklist/.");
  }
  const used = new Set<string>();
  for (const [item, refs] of map) {
    for (const ref of refs) {
      used.add(ref);
      if (ref.startsWith("content:") && !ruleIds.has(ref.slice(8))) problems.push("item " + item + " names content rule " + ref.slice(8) + ", which does not exist.");
      else if (ref.startsWith("manual:") && !(ref.slice(7) in MANUAL_GROUPS)) problems.push("item " + item + " names manual group " + ref.slice(7) + ", which does not exist.");
    }
  }
  for (const [id, reason] of Object.entries(CONFIG.rulesOff)) if (reason.trim().length < 20) problems.push("rulesOff." + id + " in site.config.json has no real reason. Say what holds its checklist items instead.");
  for (const r of ruleIds) if (!used.has("content:" + r)) problems.push("rule " + r + " checks no checklist item.");
  for (const g of Object.keys(MANUAL_GROUPS)) if (!used.has("manual:" + g)) problems.push("manual group " + g + " is used by no checklist item.");
  return problems;
}
