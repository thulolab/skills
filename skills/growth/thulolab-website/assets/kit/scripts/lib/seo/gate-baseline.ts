import { foundIn, isCrash, isOlder, spread, tolerated, without, WRITE, type Debt, type Run, type Versions } from "../baseline.ts";
import { adoptBook, pruneBook } from "../baseline-files.ts";
import { heldUrls } from "../../../site/lib/release.ts";
import { SEO, web } from "./gate-files.ts";
import { GROUP_RULE } from "./rules-site-groups.ts";
import { PUBLIC_RULE } from "./rules-site-public.ts";
import type { Finding } from "./types.ts";
import { registry, type Unit } from "./units.ts";

export const SEO_BASELINE = "seo/baseline.json";

export function ruleVersions(units: Unit[] = registry()): Versions {
  const out: Versions = {};
  for (const u of units) if (u.exclusion !== "manual" && ![GROUP_RULE, PUBLIC_RULE].includes(u.rule)) out[u.rule] = Math.max(u.version, out[u.rule] ?? 0);
  return out;
}

export function knownGaps(debt: Debt, versions: Versions, findings: Finding[]): Set<Finding> {
  const out = new Set<Finding>();
  const left = new Map<string, string[]>();
  for (const { rule, page, value } of spread(foundIn(findings.filter((f) => !isCrash(f.message))))) left.set(rule + "\t" + page, tolerated(debt, versions, rule, page, value));
  for (const f of findings.filter((x) => !isCrash(x.message))) {
    const [{ rule, page, value }] = spread(foundIn([f]));
    const known = left.get(rule + "\t" + page)!, i = known.indexOf(value[0]);
    if (i === -1) continue;
    known.splice(i, 1);
    out.add(f);
  }
  return out;
}

export function runOf(findings: Finding[], complete: boolean): Run {
  return { complete, crashed: findings.some((f) => isCrash(f.message)), found: foundIn(findings.filter((f) => !isCrash(f.message))), held: [...heldUrls(web)] };
}

const note = (rule: string, message: string): Finding => ({ rule, severity: "error", where: SEO_BASELINE, message });

export function baselineNotes(debt: Debt, versions: Versions, rules: Set<string> | null): Finding[] {
  if (isOlder(debt)) return [note("baseline", `${SEO_BASELINE} holds the older form, which lets a new page in under an old gap, so it allows nothing. Commit it, then run node scripts/check-seo.ts ${WRITE}.`)];
  return Object.entries(debt.adopted).filter(([rule, version]) => Object.hasOwn(versions, rule) && versions[rule] !== version && debt.places[rule] && (!rules || rules.has(rule)))
    .map(([rule, version]) => note(rule, `was recorded for version ${version} of ${rule} and the kit has version ${versions[rule]}, so its known gaps count again. Fix them, or run node scripts/check-seo.ts ${WRITE}.`));
}

export function staleGaps(debt: Debt, versions: Versions, run: Run): Finding[] {
  const held = new Set(run.held), fix = "Delete it (node scripts/check-seo.ts --prune-baseline).";
  return spread(debt.places).flatMap(({ rule, page, value }) => {
    if (!Object.hasOwn(versions, rule)) return [note(rule, `${page}: no rule ${rule} can be recorded. ${fix}`)];
    if (held.has(page)) return [];
    const found = run.found[rule]?.[page] ?? [];
    if (typeof value === "number") return found.length < value ? [note(rule, `${page} fails ${rule} ${found.length} times and the baseline allows ${value}. ${fix}`)] : [];
    return without(value, found).map((fault) => note(rule, `${page} no longer fails "${fault}". ${fix}`));
  });
}

export function changeBaseline(findings: Finding[], versions: Versions, by: string | undefined, write: boolean): number {
  const change = { path: SEO("baseline.json"), file: SEO_BASELINE, versions, run: runOf(findings, true), by, owns: (rule: string) => Object.hasOwn(versions, rule) };
  if (write) return adoptBook(change);
  const { code, removed } = pruneBook(change);
  if (!code) console.log(`pruned ${SEO_BASELINE}: ${removed} entries removed`);
  return code;
}
