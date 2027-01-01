import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { filesAt } from "../baseline-files.ts";
import { checklistItems, coverage, MANUAL_GROUPS } from "./coverage.ts";
import { PAGE_RULES } from "./rules-page.ts";
import { SITE_RULES } from "./rules-site.ts";
import { SOURCE_RULES } from "./rules-source.ts";
import { RULE_IDS as CONTENT_RULE_IDS } from "../../check-content.ts";
import type { Finding } from "./types.ts";
import { PDF_RULES } from "./rules-pdf.ts";
import { SEO } from "./gate-files.ts";
import { readTasks, TASKS_FILE } from "../manual-tasks.ts";
import { todayIso } from "../content-text.ts";
import { CONFIG } from "../../../site/lib/site-config.ts";

const EXTERNAL = ["check-schema", "check-site", "check-content", ...CONFIG.gate.external.map(([name]) => name)];
const RULE_IDS = [...PAGE_RULES, ...SITE_RULES, ...PDF_RULES, ...SOURCE_RULES].map((r) => r.id);
const PSEUDO = ["tool.report"];

const IDS = "seo/checklist-ids.txt";
const KEEP = "An id stays with its item, because coverage.ts and older reports name it";

function idProblems(items: { id: string; text: string }[], text: string): { known: Map<string, string>; problems: string[] } {
  const lines = text.split("\n").filter(Boolean).map((l) => l.split("\t") as [string, string]);
  const known = new Map(lines), now = new Map(items.map((i) => [i.id, i.text])), problems: string[] = [];
  const twice = (ids: string[]) => new Set(ids.filter((id, at) => ids.indexOf(id) !== at));
  for (const id of twice(lines.map(([id]) => id))) problems.push(`${id} is twice in ${IDS}. Restore the file from git.`);
  for (const id of twice(items.map((i) => i.id))) problems.push(`${id} names two items of the checklist, because a section number is there twice.`);
  for (const [id, was] of known) {
    if (!now.has(id)) problems.push(`${id} "${was}" is no longer in the checklist. ${KEEP}: put it back, and map it to na:<reason> when it no longer applies.`);
    else if (now.get(id) !== was) problems.push(`${id} is "${now.get(id)}", and it was given to "${was}". ${KEEP}: put the old item back in its place and add a new one at the end of its section. For new wording of the same item, change its line in ${IDS} by hand.`);
  }
  return { known, problems };
}

export function writeIds(): number {
  const items = checklistItems(), path = SEO("checklist-ids.txt");
  const { known, problems } = idProblems(items, existsSync(path) ? readFileSync(path, "utf8") : filesAt("HEAD")(IDS) ?? "");
  for (const p of problems) console.log("error:", p);
  if (problems.length) { console.log(`FAIL: ${IDS} was not written. It only takes new items.`); return 1; }
  writeFileSync(path, items.map((i) => `${i.id}\t${i.text}`).join("\n") + "\n");
  console.log(`wrote ${IDS} (${items.length} items, ${items.filter((i) => !known.has(i.id)).length} new)`);
  return 0;
}

export function coverageProblems(): string[] {
  const out: string[] = [];
  const items = checklistItems(), cov = coverage();
  const used = new Set<string>();
  if (!existsSync(SEO("checklist-ids.txt"))) out.push(IDS + " is missing. Run node scripts/check-seo.ts --write-ids.");
  else {
    const { known, problems } = idProblems(items, readFileSync(SEO("checklist-ids.txt"), "utf8"));
    out.push(...problems);
    for (const it of items) if (!known.has(it.id)) out.push(`${it.id} "${it.text}" is new: map it in coverage.ts, then run node scripts/check-seo.ts --write-ids.`);
  }
  for (const id of cov.keys()) if (!items.some((i) => i.id === id)) out.push(`coverage.ts maps ${id}, which is not an item of the checklist.`);
  for (const it of items) {
    const refs = cov.get(it.id);
    if (!refs?.length) { out.push(`${it.id} "${it.text}" has no mapping in scripts/lib/seo/coverage.ts.`); continue; }
    for (const ref of refs) {
      const [kind, ...rest] = ref.split(":");
      const name = rest.join(":");
      used.add(ref);
      if (kind === "rule" && !RULE_IDS.includes(name) && !PSEUDO.includes(name)) out.push(`${it.id} maps to rule ${name}, which does not exist.`);
      else if (kind === "content" && !CONTENT_RULE_IDS.includes(name)) out.push(`${it.id} maps to content rule ${name}, which scripts/check-content.ts does not have.${Object.hasOwn(CONFIG.rulesOff, name) ? " rulesOff turned it off: name what holds the item in seo/coverage-overrides.json." : ""}`);
      else if (kind === "ext" && !EXTERNAL.includes(name)) out.push(`${it.id} maps to ${ref}, which is not a known tool.`);
      else if (kind === "manual" && !MANUAL_GROUPS[name]) out.push(`${it.id} maps to manual group ${name}, which is not in MANUAL_GROUPS.`);
      else if (kind === "na" && name.trim().length < 20) out.push(`${it.id} is marked n/a without a real reason.`);
      else if (!["rule", "content", "ext", "manual", "na"].includes(kind)) out.push(`${it.id} has an unreadable mapping ${ref}.`);
    }
  }
  for (const [id, reason] of Object.entries(CONFIG.rulesOff)) if (reason.trim().length < 20) out.push(`rulesOff.${id} in site.config.json has no real reason. Say what holds its checklist items instead.`);
  for (const id of RULE_IDS) if (!used.has("rule:" + id)) out.push(`rule ${id} enforces no checklist item; map it in coverage.ts or delete it.`);
  for (const id of CONTENT_RULE_IDS) if (!used.has("content:" + id)) out.push(`content rule ${id} enforces no checklist item; map it in coverage.ts or delete it.`);
  for (const g of Object.keys(MANUAL_GROUPS)) if (!used.has("manual:" + g)) out.push(`manual group ${g} covers no checklist item.`);
  return out;
}

export const manualFindings = (): Finding[] => readTasks(todayIso()).map(({ group, severity, message }) => ({ rule: "manual." + group, where: TASKS_FILE, severity, message }));
