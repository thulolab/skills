#!/usr/bin/env node

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { checklistItems, coverage } from "./lib/seo/coverage.ts";
import { PAGE_RULES } from "./lib/seo/rules-page.ts";
import { SITE_RULES } from "./lib/seo/rules-site.ts";
import { SOURCE_RULES } from "./lib/seo/rules-source.ts";
import { BASELINE_FILE as CONTENT_BASELINE, PAGE_RULES as CONTENT_PAGE_RULES, RULE_VERSIONS as CONTENT_VERSIONS, SITE_RULES as CONTENT_SITE_RULES, SOURCE_RULES as CONTENT_SOURCE_RULES } from "./check-content.ts";
import { readCached, writeCached } from "./lib/check-cache.ts";
import { compareBook, filesAt, Refusal } from "./lib/baseline-files.ts";
import { PDF_RULES } from "./lib/seo/rules-pdf.ts";
import { web, SEO } from "./lib/seo/gate-files.ts";
import { ruleVersions, SEO_BASELINE } from "./lib/seo/gate-baseline.ts";
import { coverageProblems } from "./lib/seo/gate-coverage.ts";
import { options } from "./lib/seo/gate-options.ts";
import { resultKey } from "./lib/seo/result-key.ts";
import { runChecks } from "./lib/seo/gate-run.ts";
import { GROUPS_FILE, LEDGER_FILE } from "./lib/seo/page-groups-record.ts";
import { lostRecords } from "./lib/seo/page-groups-verdict.ts";

let stdinText: string | null = null;

function lostSince(then: (file: string) => string | null): string[] {
  const now = (file: string) => (existsSync(resolve(web, file)) ? readFileSync(resolve(web, file), "utf8") : null);
  const [ledger, groups] = [then(LEDGER_FILE), then(GROUPS_FILE)];
  if (ledger === null || groups === null) return [];
  const [ledgerNow, groupsNow] = [now(LEDGER_FILE), now(GROUPS_FILE)];
  if (ledgerNow === null || groupsNow === null) return [`${ledgerNow === null ? LEDGER_FILE : GROUPS_FILE} is gone`];
  try { return lostRecords({ ledger, groups }, { ledger: ledgerNow, groups: groupsNow }); } catch (error) { return [`${GROUPS_FILE} cannot be read: ${(error as Error).message}`]; }
}

async function runMain(): Promise<number> {
  const o = options();
  if (o["list-rules"]) { for (const r of [...PAGE_RULES, ...SITE_RULES, ...PDF_RULES, ...SOURCE_RULES]) console.log(r.id.padEnd(24), r.summary); for (const r of [...CONTENT_SOURCE_RULES, ...CONTENT_PAGE_RULES, ...CONTENT_SITE_RULES]) console.log(("content:" + r.id).padEnd(24), r.summary); return 0; }
  if (o["write-ids"]) {
    writeFileSync(SEO("checklist-ids.txt"), checklistItems().map((i) => `${i.id}\t${i.text}`).join("\n") + "\n");
    console.log(`wrote seo/checklist-ids.txt (${checklistItems().length} items)`);
    return 0;
  }
  if (o.coverage) {
    const problems = coverageProblems();
    const items = checklistItems(), cov = coverage();
    const kinds: Record<string, number> = {};
    for (const it of items) for (const k of new Set(cov.get(it.id)?.map((r) => r.split(":")[0]))) kinds[k] = (kinds[k] ?? 0) + 1;
    console.log(`checklist: ${items.length} items; enforced by rule ${kinds.rule ?? 0}, by a content rule ${kinds.content ?? 0}, by an existing tool ${kinds.ext ?? 0}, by a dated manual task ${kinds.manual ?? 0}, not applicable ${kinds.na ?? 0} (an item can count under more than one)`);
    for (const p of problems) console.log("error:", p);
    console.log(problems.length ? `FAIL coverage: ${problems.length} problems` : "PASS coverage: every item is accounted for");
    return problems.length ? 1 : 0;
  }
  const ref = o["baseline-vs"];
  if (ref !== undefined) {
    const then = filesAt(ref);
    const kept = [compareBook(SEO_BASELINE, ref, then, ruleVersions()), compareBook("seo/" + CONTENT_BASELINE, ref, then, CONTENT_VERSIONS)];
    const lost = lostSince(then);
    for (const l of lost.slice(0, 40)) console.log("error:", l);
    if (lost.length) console.log(`FAIL: the record of released pages lost ${lost.length} entries against ${ref}. It only grows: restore them from git.`);
    return kept.includes(false) || lost.length ? 1 : 0;
  }

  return runChecks(o, stdinText);
}

async function main(): Promise<number> {
  const o = options();
  if (o["files-from-stdin"]) stdinText = readFileSync(0, "utf8");
  const cacheable = !o["list-rules"] && !o["write-ids"] && o["baseline-vs"] === undefined && !o["with-ext"] && !o["write-baseline"] && !o["prune-baseline"] && !o["write-urls"] && !o.timing && !o.verbose && !o.json && !o.staged && !o.base;
  let key: string | null = null;
  if (cacheable) {
    key = resultKey(o as Record<string, unknown>, stdinText);
    const hit = readCached("seo", key);
    if (hit) {
      process.stdout.write(hit.stdout);
      return hit.code;
    }
  }
  const original = console.log;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => lines.push(args.map((a) => typeof a === "string" ? a : String(a)).join(" "));
  let code = 0;
  try {
    code = await runMain();
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    lines.push("FAIL: " + error.message);
    code = 1;
  } finally {
    console.log = original;
  }
  const stdout = lines.length ? lines.join("\n") + "\n" : "";
  if (cacheable && key) writeCached("seo", key, { stdout, code });
  process.stdout.write(stdout);
  return code;
}

process.exitCode = await main();
