#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readChecklist } from "./lib/seo/checklist.ts";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { Context } from "./lib/content-context.ts";
import { checklistItems, coverageProblems } from "./lib/content-coverage.ts";
import { indexable, loadDocs } from "./lib/content-doc.ts";
import * as editorial from "./lib/content-editorial.ts";
import * as pages from "./lib/content-pages.ts";
import * as siteRules from "./lib/content-site.ts";
import * as source from "./lib/content-source.ts";
import { empty, livePlaces, type Run, type Versions } from "./lib/baseline.ts";
import { adoptBook, compareBook, filesAt, onDisk, pruneBook, readBook, Refusal, staged } from "./lib/baseline-files.ts";
import { judge, tableOf, type Finding } from "./lib/content-state.ts";
import { DASH_RULE, dashFindings } from "./lib/site-copy.ts";
import { readTasks, TASKS_FILE } from "./lib/manual-tasks.ts";
import { ROOT, loadSources, stagedTexts, todayIso } from "./lib/content-text.ts";
import type { Ctx, Pair } from "./lib/content-types.ts";
import { CONFIG, ruleOff, siteEnv } from "../site/lib/site-config.ts";
import { heldUrls } from "../site/lib/release.ts";

const SEO = resolve(ROOT, "seo");

export const BASELINE_FILE = "content-baseline.json";
export const SOURCE_RULES = [...source.SOURCE_RULES, ...editorial.EDITORIAL_RULES].filter((r) => !ruleOff(r.id));
export const PAGE_RULES = pages.PAGE_RULES.filter((r) => !ruleOff(r.id));
export const SITE_RULES = siteRules.SITE_RULES.filter((r) => !ruleOff(r.id));
export const RULE_IDS = [...SOURCE_RULES, ...PAGE_RULES, ...SITE_RULES].map((r) => r.id);
export const RULE_VERSIONS: Versions = Object.fromEntries(RULE_IDS.map((id) => [id, 1]));

export const BOOK_VERSIONS: Versions = { ...RULE_VERSIONS, [DASH_RULE]: 1 };

export interface ContentOptions {
  staged?: boolean;
  sourceOnly?: boolean;
  rules?: string[];
  noBaseline?: boolean;
  writeBaseline?: boolean;
  by?: string;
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
        if (indexable(doc)) {
          for (const [where, message] of rule.check(doc, ctx)) found.push([rule.id, where, message]);
        }
      }
    } else {
      for (const [where, message] of rule.check(ctx)) found.push([rule.id, where, message]);
    }
  }
  return found;
}

function stagedScope(): { content: Set<string>; tooling: boolean } {
  const scoped = execFileSync("git", ["diff", "--cached", "--name-only", "--relative", "-z"], { cwd: ROOT, encoding: "utf8" }).split("\0");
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

const FLAGS = {
  staged: { type: "boolean" }, "source-only": { type: "boolean" }, rule: { type: "string", multiple: true }, "no-baseline": { type: "boolean" }, "write-baseline": { type: "boolean" }, by: { type: "string" },
  "prune-baseline": { type: "boolean" }, "baseline-vs": { type: "string" }, coverage: { type: "boolean" }, "list-rules": { type: "boolean" }, stats: { type: "boolean" }, verbose: { type: "boolean" }, "skip-manual": { type: "boolean" }, manual: { type: "boolean" },
} as const;

function parseOptions(args: string[], base: ContentOptions = {}): ContentOptions {
  let found;
  try { found = parseArgs({ args, options: FLAGS }).values; } catch (error) { throw new Refusal((error as Error).message); }
  const { rule, ...rest } = found;
  const named = Object.fromEntries(Object.entries(rest).map(([name, value]) => [name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()), value]));
  const opts: ContentOptions = { ...base, ...named, ...(rule ? { rules: [...(base.rules ?? []), ...rule] } : {}) };
  const unknown = (opts.rules ?? []).filter((id) => !RULE_IDS.includes(id));
  if (unknown.length) throw new Refusal("no rule is called " + unknown.join(", ") + ", so nothing was checked. --list-rules prints them.");
  return opts;
}

export function checkContent(argv: string[] = process.argv.slice(2), base: ContentOptions = {}): number {
  try {
    return check(argv, base);
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    console.log("FAIL: " + error.message);
    return 1;
  }
}

function check(argv: string[], base: ContentOptions): number {
  const opts = parseOptions(argv, base);
  if (opts.listRules) {
    for (const rule of [...SOURCE_RULES, ...PAGE_RULES, ...SITE_RULES]) console.log(rule.id + ": " + rule.summary);
    return 0;
  }
  if (opts.coverage) return coverageReport();
  const baselineFile = resolve(SEO, BASELINE_FILE);
  const file = "seo/" + BASELINE_FILE;
  if (opts.baselineVs !== undefined) return compareBook(file, opts.baselineVs, filesAt(opts.baselineVs), BOOK_VERSIONS, opts.staged ? staged : onDisk) ? 0 : 1;
  const { debt } = opts.noBaseline ? { debt: empty() } : readBook(baselineFile, file);
  let scope: Set<string> | null = null;
  let texts: Record<string, string> | null = null;
  if (opts.staged) {
    const { content, tooling } = stagedScope();
    if (!content.size && !tooling) return 0;
    texts = stagedTexts();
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
    const run = (all: Finding[]): Run => ({ complete: full, crashed: false, found: tableOf(all), held: [...held] });
    const change = { path: baselineFile, file, versions: RULE_VERSIONS, run: run(found), by: opts.by };
    if (opts.writeBaseline) return adoptBook({ ...change, versions: BOOK_VERSIONS, run: run([...found, ...dashFindings(ctx.docs, builtRoot)]) });
    const { code, removed } = pruneBook(change);
    if (!code) console.log("pruned " + file + ": " + removed + " violations removed");
    return code;
  }
  const { errors, stale, tolerated } = judge(found, livePlaces(debt, RULE_VERSIONS), ran, scope, held);
  const warnings: [string, string, string][] = [];

  if (opts.manual && !opts.staged && !only && !opts.skipManual) {
    for (const { severity, message } of readTasks(ctx.today)) (severity === "warn" ? warnings : errors).push(["manual", TASKS_FILE, message]);
  }
  if (opts.verbose) {
    const failing = new Set(errors.map((e) => e[0]));
    for (const rule of [...ran].sort()) console.log((failing.has(rule) ? "FAIL " : "PASS ") + rule);
  }
  for (const [rule, , message] of [...errors, ...stale]) console.log("error: [" + rule + "] " + message);
  for (const [, , message] of warnings) console.log("warn: " + message);
  const total = errors.length + stale.length;
  const partial = [opts.staged && "staged files only", only && only.size + " of " + RULE_IDS.length + " rules", !checkPages && "no built pages"].filter(Boolean);
  console.log("content check: " + sources.length + " pages, " + Object.keys(ctx.docs).length + " built pages, " + found.length + " findings, " + tolerated + " in the baseline, " + total + " errors" + (partial.length ? " (partial: " + partial.join(", ") + ")" : ""));
  return total ? 1 : 0;
}

if (import.meta.main) process.exitCode = checkContent();