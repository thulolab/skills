import { existsSync, readFileSync } from "node:fs";
import { checklistItems, coverage, MANUAL_GROUPS } from "./coverage.ts";
import { PAGE_RULES } from "./rules-page.ts";
import { SITE_RULES } from "./rules-site.ts";
import { SOURCE_RULES } from "./rules-source.ts";
import { RULE_IDS as CONTENT_RULE_IDS } from "../../check-content.ts";
import type { Finding, Severity } from "./types.ts";
import { PDF_RULES } from "./rules-pdf.ts";
import { SEO, readJson } from "./gate-files.ts";
import { CONFIG } from "../../../site/lib/site-config.ts";

const EXTERNAL = ["check-schema", "check-site", "check-content", ...CONFIG.gate.external.map(([name]) => name)];
const RULE_IDS = [...PAGE_RULES, ...SITE_RULES, ...PDF_RULES, ...SOURCE_RULES].map((r) => r.id);
const PSEUDO = ["tool.report"];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function coverageProblems(): string[] {
  const out: string[] = [];
  const items = checklistItems(), cov = coverage();
  const used = new Set<string>();
  const snapshot = existsSync(SEO("checklist-ids.txt")) ? new Map(readFileSync(SEO("checklist-ids.txt"), "utf8").split("\n").filter(Boolean).map((l) => l.split("\t") as [string, string])) : null;
  if (!snapshot) out.push("seo/checklist-ids.txt is missing. Run node scripts/check-seo.ts --write-ids.");
  else {
    for (const it of items) if (snapshot.get(it.id) !== it.text) out.push(`${it.id} is "${it.text}" but the snapshot says "${snapshot.get(it.id) ?? "(none)"}". Ids follow position: review the mappings of the section in coverage.ts, then run --write-ids.`);
    for (const id of snapshot.keys()) if (!items.some((i) => i.id === id)) out.push(`${id} is in the snapshot but no longer in the checklist; review coverage.ts, then run --write-ids.`);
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

export function manualFindings(): Finding[] {
  const raw = readJson<Record<string, any>>("attestations.json", {});

  const grace = typeof raw._graceUntil === "string" && ISO.test(raw._graceUntil) ? Date.parse(raw._graceUntil) + 86400000 : 0;
  const att = Object.fromEntries(Object.entries(raw).filter(([k]) => !k.startsWith("_"))) as Record<string, { checked?: string; by?: string; note?: string } | null>;
  const out: Finding[] = [];
  const now = Date.now();
  const fail = (g: string, message: string, severity: Severity = "error") => out.push({ rule: "manual." + g, where: "seo/attestations.json", severity, message });
  if (raw._graceUntil !== undefined && !grace) fail("grace", `_graceUntil "${raw._graceUntil}" is not YYYY-MM-DD.`);
  for (const g of Object.keys(att)) if (!MANUAL_GROUPS[g]) fail(g, `"${g}" is not a manual group (scripts/lib/seo/coverage.ts).`);
  for (const [g, { days, what }] of Object.entries(MANUAL_GROUPS)) {
    const a = att[g];
    const how = `Do it (${what}), then record "${g}": {"checked": "YYYY-MM-DD", "by": "name", "note": "where the result is"}.`;
    if (!a?.checked) { fail(g, `never recorded${grace > now ? ` (allowed until ${raw._graceUntil})` : ""}. ${how}`, grace > now ? "warn" : "error"); continue; }
    const t = Date.parse(a.checked);
    if (!ISO.test(a.checked) || Number.isNaN(t)) fail(g, `checked "${a.checked}" is not YYYY-MM-DD.`);
    else if (t > now + 86400000) fail(g, `checked ${a.checked} is in the future.`);
    else if (!a.by?.trim()) fail(g, `has a date but no "by": who did it?`);
    else if (Math.floor((now - t) / 86400000) > days) fail(g, `last done ${a.checked}, ${Math.floor((now - t) / 86400000)} days ago; it repeats every ${days} days. ${how}`);
  }
  return out;
}
