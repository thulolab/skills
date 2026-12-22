#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readChecklist } from "./lib/seo/checklist.ts";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { Context } from "./lib/content-context.ts";
import { checklistItems, coverageProblems } from "./lib/content-coverage.ts";
import { loadDocs } from "./lib/content-doc.ts";
import * as editorial from "./lib/content-editorial.ts";
import * as pages from "./lib/content-pages.ts";
import * as siteRules from "./lib/content-site.ts";
import * as source from "./lib/content-source.ts";
import { baselineGrowth, judge, manualFindings, pruneBaseline, readJson, writeBaseline, type Baseline } from "./lib/content-state.ts";
import { ROOT, loadSources, stagedTexts, todayIso } from "./lib/content-text.ts";
import type { Ctx, Pair } from "./lib/content-types.ts";
import { CONFIG, ruleOff, siteEnv } from "../site/lib/site-config.ts";
import { heldUrls } from "../site/lib/release.ts";

const REPO = resolve(ROOT, "..");
const SEO = resolve(ROOT, "seo");

export const BASELINE_FILE = "content-baseline.json";
export const SOURCE_RULES = [...source.SOURCE_RULES, ...editorial.EDITORIAL_RULES].filter((r) => !ruleOff(r.id));
export const PAGE_RULES = pages.PAGE_RULES.filter((r) => !ruleOff(r.id));
export const SITE_RULES = siteRules.SITE_RULES.filter((r) => !ruleOff(r.id));
export const RULE_IDS = [...SOURCE_RULES, ...PAGE_RULES, ...SITE_RULES].map((r) => r.id);

export interface ContentOptions {
  staged?: boolean;
  sourceOnly?: boolean;
  rules?: string[];
  noBaseline?: boolean;
  writeBaseline?: boolean;
  pruneBaseline?: boolean;
  baselineVs?: string;
  coverage?: boolean;
  listRules?: boolean;
  stats?: boolean;
  verbose?: boolean;
  skipManual?: boolean;
  manual?: boolean;
  builtRoot?: string;
  root?: string;
}

export function runSourceRules(ctx: Ctx, only?: Set<string> | null): [string, string, string][] {
  const found: [string, string, string][] = [];
  for (const rule of SOURCE_RULES) {
    if (only && !only.has(rule.id)) continue;
    for (const src of ctx.sources) {
      for (const [where, message] of rule.check(src, ctx)) found.push([rule.id, where, message]);
    }
  }
  return found;
}

export function runPageRules(ctx: Ctx, only?: Set<string> | null): [string, string, string][] {
  const found: [string, string, string][] = [];
  for (const rule of [...PAGE_RULES, ...SITE_RULES]) {
    if (only && !only.has(rule.id)) continue;
    if (PAGE_RULES.includes(rule as any)) {
      for (const doc of Object.values(ctx.docs) as any[]) {
        if (doc.meta.robots !== "noindex" && doc.url !== "/404.html") {
          for (const [where, message] of rule.check(doc, ctx)) found.push([rule.id, where, message]);
        }
      }
    } else {
      for (const [where, message] of rule.check(ctx)) found.push([rule.id, where, message]);
    }
  }
  return found;
}

function stagedScope(repo: string): { content: Set<string>; tooling: boolean } {
  const names = execFileSync("git", ["diff", "--cached", "--name-only", "-z"], { cwd: repo, encoding: "utf8" }).split("\0");
  const scoped = names.filter((n) => n.startsWith("website/")).map((n) => n.slice("website/".length));
  const content = new Set(scoped.filter((n) => n.startsWith(CONFIG.paths.content + "/") && n.endsWith(".md")));
  const tooling = scoped.some((n) => /^(scripts|site|seo|tests|tools|integrations|src|public)\//.test(n) || /^(astro\.config\.mjs|package\.json|bun\.lock)$/.test(n));
  return { content, tooling };
}

function printStats(found: [string, string, string][], ctx: Ctx): void {
  const perPage = new Map<string, number>(), perRule = new Map<string, number>();
  for (const [rule, where] of found) {
    perRule.set(rule, (perRule.get(rule) ?? 0) + 1);
    perPage.set(where, (perPage.get(where) ?? 0) + 1);
  }
  console.log("violations by rule:");
  for (const [rule, n] of [...perRule.entries()].sort((a, b) => b[1] - a[1])) console.log("  " + String(n).padStart(4) + "  " + rule);
  console.log("worst ten pages:");
  for (const [where, n] of [...perPage.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log("  " + String(n).padStart(4) + "  " + where);
  console.log([...perPage.values()].reduce((a, b) => a + b, 0) + " violations on " + perPage.size + " pages");
}

function coverageReport(): number {
  const text = readChecklist(resolve(SEO, "checklist"));
  const problems = coverageProblems(text, new Set(RULE_IDS));
  for (const problem of problems) console.log("error: " + problem);
  console.log(problems.length ? "FAIL: checklist coverage" : "PASS: all " + Object.keys(checklistItems(text)).length + " checklist items map to a rule, a tool or a dated manual task");
  return problems.length ? 1 : 0;
}

function parseOptions(argv: string[], base: ContentOptions = {}): ContentOptions {
  const opts: ContentOptions = { ...base };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--staged") opts.staged = true;
    else if (arg === "--source-only") opts.sourceOnly = true;
    else if (arg === "--rule") opts.rules = [...(opts.rules ?? []), argv[++i]];
    else if (arg === "--no-baseline") opts.noBaseline = true;
    else if (arg === "--write-baseline") opts.writeBaseline = true;
    else if (arg === "--prune-baseline") opts.pruneBaseline = true;
    else if (arg === "--baseline-vs") opts.baselineVs = argv[++i];
    else if (arg === "--coverage") opts.coverage = true;
    else if (arg === "--list-rules") opts.listRules = true;
    else if (arg === "--stats") opts.stats = true;
    else if (arg === "--verbose") opts.verbose = true;
    else if (arg === "--skip-manual") opts.skipManual = true;
    else if (arg === "--manual") opts.manual = true;
  }
  return opts;
}

export function checkContent(argv: string[] = process.argv.slice(2), base: ContentOptions = {}): number {
  const opts = parseOptions(argv, base);
  if (opts.listRules) {
    for (const rule of [...SOURCE_RULES, ...PAGE_RULES, ...SITE_RULES]) console.log(rule.id + ": " + rule.summary);
    return 0;
  }
  if (opts.coverage) return coverageReport();
  const baselineFile = resolve(SEO, BASELINE_FILE);
  const baseline: Baseline = opts.noBaseline ? {} : readJson<Baseline>(baselineFile, {});
  if (opts.baselineVs) {
    const grown = baselineGrowth(REPO, opts.baselineVs, readJson<Baseline>(baselineFile, {}), "website/seo/" + BASELINE_FILE);
    for (const line of grown) console.log("error: baseline gained " + line);
    console.log(grown.length ? "FAIL: seo/" + BASELINE_FILE + " gained " + grown.length + " entries against " + opts.baselineVs + ". Fix the failure instead of recording it." : "PASS: seo/" + BASELINE_FILE + " gained nothing against " + opts.baselineVs + ".");
    return grown.length ? 1 : 0;
  }
  let scope: Set<string> | null = null;
  let texts: Record<string, string> | null = null;
  if (opts.staged) {
    const { content, tooling } = stagedScope(REPO);
    if (!content.size && !tooling) return 0;
    texts = stagedTexts(REPO);
    scope = tooling ? null : content;
  }
  const root = opts.root ?? ROOT;
  const sources = loadSources(root, texts ?? {});
  if (!sources.length) {
    console.log("FAIL: no article in " + CONFIG.paths.content + ", so nothing was checked. Set paths.content in site.config.json.");
    return 1;
  }
  const ctx = new Context(sources, { root, today: todayIso() });
  const only = opts.rules?.length ? new Set(opts.rules) : null;
  const found = runSourceRules(ctx, only);
  const ran = new Set(SOURCE_RULES.filter((r) => !only || only.has(r.id)).map((r) => r.id));
  const builtRoot = opts.builtRoot ?? siteEnv("BUILT") ?? resolve(root, CONFIG.paths.built);
  const checkPages = !opts.sourceOnly && !opts.staged;
  if (checkPages && !existsSync(resolve(builtRoot, "index.html"))) {
    console.log("FAIL: " + CONFIG.paths.built + " is not built, so the page and site rules cannot run. Run bun run build:site, or pass --source-only.");
    return 1;
  }
  if (checkPages) {
    ctx.docs = loadDocs(builtRoot);
    found.push(...runPageRules(ctx, only));
    for (const r of [...PAGE_RULES, ...SITE_RULES]) if (!only || only.has(r.id)) ran.add(r.id);
  }
  const held = heldUrls(root, ctx.today);
  const full = scope === null && !opts.staged && !opts.sourceOnly && !only && checkPages;
  if (opts.stats) {
    printStats(found, ctx);
    return 0;
  }
  if (opts.writeBaseline || opts.pruneBaseline) {
    if (!full) {
      console.log("FAIL: --write-baseline and --prune-baseline need a full run with a built site.");
      return 1;
    }
    const elsewhere = Object.fromEntries(Object.entries(baseline).filter(([rule]) => !RULE_IDS.includes(rule)));
    if (opts.writeBaseline) {
      const n = writeBaseline(baselineFile, found, elsewhere);
      console.log("wrote seo/" + BASELINE_FILE + ": " + n + " violations recorded");
    } else {
      const n = pruneBaseline(baselineFile, baseline, found, elsewhere, held);
      console.log("pruned seo/" + BASELINE_FILE + ": " + n + " violations removed");
    }
    return 0;
  }
  const { errors, stale, tolerated } = judge(found, baseline, ran, scope, held);
  const warnings: [string, string, string][] = [];

  if (opts.manual && !opts.staged && !only && !opts.skipManual) {
    const attestations = readJson<Record<string, any>>(resolve(SEO, "attestations.json"), {});
    for (const [severity, message] of manualFindings(attestations, ctx.today)) {
      if (severity === "warn") warnings.push(["manual", "seo/attestations.json", message]);
      else errors.push(["manual", "seo/attestations.json", message]);
    }
  }
  if (opts.verbose) {
    const failing = new Set(errors.map((e) => e[0]));
    for (const rule of [...ran].sort()) console.log((failing.has(rule) ? "FAIL " : "PASS ") + rule);
  }
  for (const [rule, , message] of [...errors, ...stale]) console.log("error: [" + rule + "] " + message);
  for (const [, , message] of warnings) console.log("warn: " + message);
  const total = errors.length + stale.length;
  console.log("content check: " + sources.length + " pages, " + Object.keys(ctx.docs).length + " built pages, " + found.length + " findings, " + tolerated + " in the baseline, " + total + " errors");
  return total ? 1 : 0;
}

if (import.meta.main) process.exitCode = checkContent();