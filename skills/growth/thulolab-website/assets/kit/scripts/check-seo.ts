#!/usr/bin/env node

import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { websiteRoot } from "./lib/data-files.ts";
import { checklistFiles } from "./lib/seo/checklist.ts";
import { checklistItems, coverage } from "./lib/seo/coverage.ts";
import { PAGE_RULES } from "./lib/seo/rules-page.ts";
import { SITE_RULES } from "./lib/seo/rules-site.ts";
import { SOURCE_RULES } from "./lib/seo/rules-source.ts";
import { PAGE_RULES as CONTENT_PAGE_RULES, SITE_RULES as CONTENT_SITE_RULES, SOURCE_RULES as CONTENT_SOURCE_RULES } from "./check-content.ts";
import { builtRoot } from "./lib/site-checks.ts";
import { files as listFiles } from "./lib/html-reader.ts";
import { codeFingerprint, contentFiles, readCached, statFiles, writeCached } from "./lib/check-cache.ts";
import { baselineGrowth } from "./lib/content-state.ts";
import { PDF_RULES } from "./lib/seo/rules-pdf.ts";
import { web, SEO, type Baseline, readJson, entries, isLegacyBaseline, git } from "./lib/seo/gate-files.ts";
import { coverageProblems } from "./lib/seo/gate-coverage.ts";
import { options } from "./lib/seo/gate-options.ts";
import { CONFIG } from "../site/lib/site-config.ts";
import { runChecks } from "./lib/seo/gate-run.ts";
import { GROUPS_FILE, LEDGER_FILE } from "./lib/seo/page-groups-record.ts";
import { lostRecords } from "./lib/seo/page-groups-verdict.ts";

const CONTENT_BASELINE = "content-baseline.json";

let stdinText: string | null = null;

function seoCacheKey(o: Record<string, any>): string {
  const site = websiteRoot();
  const h = createHash("sha256").update("check-seo-v1\0").update(new Date().toISOString().slice(0, 10));
  h.update("\0").update(JSON.stringify(o));
  if (stdinText !== null) h.update("\0stdin\0").update(stdinText);
  codeFingerprint(h, site, ["scripts/check-seo.ts", "scripts/lib/html-reader.ts", "scripts/lib/site-checks.ts", "scripts/lib/check-cache.ts", "scripts/lib/data-files.ts", "scripts/lib/content-text.ts", ...listFiles(resolve(site, "scripts/lib/seo"), ".ts").map((f) => f.slice(site.length + 1))]);
  if (o.coverage) {
    contentFiles(h, site, [...checklistFiles(), resolve(site, "seo/checklist-ids.txt")]);
    contentFiles(h, site, ["site.config.json", "seo/coverage-overrides.json"].map((f) => resolve(site, f)));
    return h.digest("hex");
  }
  contentFiles(h, site, [resolve(site, "site.config.json")]);
  const root = builtRoot();
  const rootFiles = listFiles(root, "");
  for (const f of rootFiles) h.update(f.slice(root.length)).update("\0");
  const only = o.rule?.length ? new Set<string>(o.rule) : null;
  const want = (id: string) => !only || only.has(id);
  const wanted = [...PAGE_RULES, ...SITE_RULES, ...PDF_RULES, ...SOURCE_RULES].filter((r) => want(r.id)).map((r) => r.id);
  const fast = new Set(["html.structure", "meta.canonical", "site.robots", "site.sitemap"]);
  const scoped = !!(o.staged || o.base || o["files-from-stdin"]);
  if (wanted.length && wanted.every((id) => fast.has(id))) {
    statFiles(h, root, rootFiles.filter((f) => f.endsWith(".html") || f.endsWith(".xml") || f.endsWith("robots.txt")));
  } else if (wanted.length && wanted.every((id) => id.startsWith("md."))) {
    statFiles(h, site, listFiles(resolve(site, "content"), ".md"));
    if (scoped) statFiles(h, site, listFiles(resolve(site, "tools/data"), ""));
  } else {
    statFiles(h, root, rootFiles);
    contentFiles(h, site, ["astro.config.mjs", "src/index.js", ...CONFIG.wrangler].map((f) => resolve(site, f)));
    statFiles(h, site, listFiles(resolve(site, "site"), ""));
    statFiles(h, site, listFiles(resolve(site, "content"), ".md"));
    statFiles(h, site, listFiles(resolve(site, "src"), ""));
    statFiles(h, site, listFiles(resolve(site, "tools/data"), ""));
    statFiles(h, site, listFiles(resolve(site, "seo"), ""));
  }
  return h.digest("hex");
}

function lostSince(ref: string): string[] {
  const then = (file: string) => { try { return git("show", `${ref}:./${file}`); } catch { return null; } };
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
  if (o["baseline-vs"]) {
    let before: Baseline = {};
    try { before = JSON.parse(git("show", `${o["baseline-vs"]}:website/seo/baseline.json`)); } catch { /* the file is new on this branch: everything in it is an addition */ }

    const legacy = isLegacyBaseline(before);
    const old = entries(before);
    const added = legacy ? [] : [...entries(readJson<Baseline>("baseline.json", {}))].filter((e) => !old.has(e));
    for (const e of added.slice(0, 40)) console.log("error: baseline gained", e.split("\t").join(" | "));
    console.log(added.length ? `FAIL: seo/baseline.json gained ${added.length} entries against ${o["baseline-vs"]}. Fix the failure instead of recording it.` : legacy ? `PASS: seo/baseline.json replaces the older page-count format of ${o["baseline-vs"]}; the file may only shrink from here.` : `PASS: seo/baseline.json gained nothing against ${o["baseline-vs"]}.`);
    let grown: string[] = [];
    try { grown = baselineGrowth(resolve(web, ".."), o["baseline-vs"], readJson<Record<string, Record<string, number>>>(CONTENT_BASELINE, {}), "website/seo/" + (legacy ? "baseline.json" : CONTENT_BASELINE)); } catch { /* no earlier file */ }
    for (const g of grown.slice(0, 40)) console.log("error: content baseline gained", g);
    if (grown.length) console.log(`FAIL: seo/${CONTENT_BASELINE} gained ${grown.length} entries against ${o["baseline-vs"]}. Fix the failure instead of recording it.`);
    const lost = lostSince(o["baseline-vs"]);
    for (const l of lost.slice(0, 40)) console.log("error:", l);
    if (lost.length) console.log(`FAIL: the record of released pages lost ${lost.length} entries against ${o["baseline-vs"]}. It only grows: restore them from git.`);
    return added.length || grown.length || lost.length ? 1 : 0;
  }

  return runChecks(o, stdinText);
}

async function main(): Promise<number> {
  const o = options();
  if (o["files-from-stdin"]) stdinText = readFileSync(0, "utf8");
  const scoped = !!(o.staged || o.base || o["files-from-stdin"]);
  const cacheable = !o["list-rules"] && !o["write-ids"] && !o["baseline-vs"] && !o["write-baseline"] && !o["prune-baseline"] && !o["write-urls"] && !o.timing && !o.verbose && !o.json && !o.staged && !o.base;
  let key: string | null = null;
  if (cacheable) {
    key = seoCacheKey(o as Record<string, any>);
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
  } finally {
    console.log = original;
  }
  const stdout = lines.length ? lines.join("\n") + "\n" : "";
  if (cacheable && key) writeCached("seo", key, { stdout, code });
  process.stdout.write(stdout);
  return code;
}

process.exitCode = await main();
