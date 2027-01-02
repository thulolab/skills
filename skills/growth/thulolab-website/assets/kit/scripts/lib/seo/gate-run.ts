import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MANUAL_GROUPS } from "./coverage.ts";
import { loadContext, type SiteCtx } from "./context.ts";
import { PAGE_RULES } from "./rules-page.ts";
import { SITE_RULES } from "./rules-site.ts";
import { loadSources, SOURCE_RULES } from "./rules-source.ts";
import { scopeOf } from "./scope.ts";
import type { Finding, Severity } from "./types.ts";
import { PDF_RULES } from "./rules-pdf.ts";
import { empty } from "../baseline.ts";
import { readBook } from "../baseline-files.ts";
import { web, SEO, git, readJson } from "./gate-files.ts";
import { baselineNotes, changeBaseline, knownGaps, ruleVersions, runOf, SEO_BASELINE, staleGaps } from "./gate-baseline.ts";
import { manualFindings } from "./gate-coverage.ts";
import { options } from "./gate-options.ts";
import { Evidence, writeWhole } from "./gate-evidence.ts";
import { buildIdentity } from "./build-identity.ts";
import { EXTERNAL_SECONDS, runExternal, type ExternalResult } from "./gate-external.ts";
import { recordArticles } from "./article-days.ts";
import { pageKey, recordRelease, replaceFile } from "./page-groups-record.ts";
import { judge } from "./page-groups-verdict.ts";
import { CONFIG } from "../../../site/lib/site-config.ts";

const RULE_IDS = [...PAGE_RULES, ...SITE_RULES, ...PDF_RULES, ...SOURCE_RULES].map((r) => r.id);

const EXTERNAL_RUNS: [name: string, script: string, args: string[]][] = [
  ["check-schema", "check-schema.ts", []],
  ["check-site", "check-site.ts", []],
  ["check-content", "check-content.ts", ["--skip-manual"]],
  ...CONFIG.gate.external,
];

const SITE_FILE = /^(content|site|src|tools|scripts|seo|public|integrations)\//;

function changedFiles(opts: { base?: string; stdin?: boolean }, stdinText: string | null): string[] {
  if (opts.stdin) {
    const folder = git("rev-parse", "--show-prefix").trim();
    return (stdinText ?? readFileSync(0, "utf8")).split("\0").filter(Boolean)
      .filter((name) => name.startsWith(folder) || SITE_FILE.test(name)).map((name) => (name.startsWith(folder) ? name.slice(folder.length) : name));
  }
  const args = ["diff", ...(opts.base ? [`${opts.base}...HEAD`] : ["--cached"]), "--name-only", "-z", "--no-renames", "--relative"];
  return git(...args).split("\0").filter(Boolean);
}

export async function runChecks(o: ReturnType<typeof options>, stdinText: string | null): Promise<number> {
  const scoped = !!(o.staged || o.base || o["files-from-stdin"]);
  const only = o.rule?.length ? new Set(o.rule) : null;
  const unknown = [...(only ?? [])].filter((id) => !RULE_IDS.includes(id));
  if (unknown.length) { console.log(`FAIL: no rule is called ${unknown.join(", ")}, so nothing was checked. --list-rules prints them. An editorial rule runs with node scripts/check-content.ts --rule ${unknown[0].replace(/^content:/, "")}.`); return 1; }
  if ((o["write-baseline"] || o["prune-baseline"] || o["write-urls"]) && (scoped || only)) { console.error("FAIL: --write-baseline, --prune-baseline and --write-urls need a full run (no --rule, --staged, --base or --files-from-stdin)."); return 1; }
  const changed = scoped ? changedFiles({ base: o.base, stdin: o["files-from-stdin"] }, stdinText) : [];
  if (scoped && !changed.length) { console.log("seo: nothing changed."); return 0; }

  const startedAt = new Date().toISOString();
  const build = o.json ? buildIdentity() : null;
  const loadStart = performance.now();
  const ctx: SiteCtx = loadContext();
  const loadSeconds = (performance.now() - loadStart) / 1000;
  if (!ctx.docs.size) { console.error("FAIL: no built pages. Run make build first."); return 1; }
  const debt = o["no-baseline"] ? empty() : readBook(SEO("baseline.json"), SEO_BASELINE).debt;
  const versions = ruleVersions();
  const want = (id: string) => !only || only.has(id);
  const sources = scoped || SOURCE_RULES.some((r) => want(r.id)) ? loadSources(web) : [];
  const scope = scoped ? scopeOf(changed, sources, ctx) : null;

  const evidence = new Evidence();
  const findings: Finding[] = [];
  const push = (rule: string, severity: Severity, where: string, message: string) => findings.push({ rule, severity, where, message });
  const ran = new Map<string, number>();
  const spent = new Map<string, number>();
  const clock = async <T,>(id: string, fn: () => T | Promise<T>): Promise<T> => { const t = performance.now(); try { return await fn(); } finally { spent.set(id, (spent.get(id) ?? 0) + performance.now() - t); } };
  const bump = (id: string, n = 1) => ran.set(id, (ran.get(id) ?? 0) + n);

  for (const rule of PAGE_RULES.filter((r) => want(r.id))) {
    ran.set(rule.id, 0);
    for (const [url, d] of ctx.docs) {
      if (scope && !scope.pages.has(url)) continue;
      let msgs: string[], crash: string | null = null;
      try { msgs = await clock(rule.id, () => rule.run(d, ctx)); } catch (e) { crash = "rule crashed: " + (e as Error).message; msgs = [crash]; }
      if (evidence.page(rule.id, d, ctx, msgs, crash)) bump(rule.id);
      for (const m of msgs) push(rule.id, rule.severity, url, m);
    }
  }
  for (const rule of SITE_RULES.filter((r) => want(r.id))) {
    bump(rule.id);
    for (const [where, m] of await clock(rule.id, () => rule.run(ctx))) push(rule.id, rule.severity, where, m);
  }
  const pdfCtx: SiteCtx = scope ? { ...ctx, pdfs: ctx.pdfs.filter((f) => scope.pdfs.has(f.slice(ctx.root.length))) } : ctx;
  for (const rule of PDF_RULES.filter((r) => want(r.id))) {
    ran.set(rule.id, pdfCtx.pdfs.length);
    if (pdfCtx.pdfs.length) for (const [where, m] of await clock(rule.id, () => rule.run(pdfCtx))) push(rule.id, rule.severity, where, m);
  }
  for (const rule of SOURCE_RULES.filter((r) => want(r.id))) {
    ran.set(rule.id, 0);
    for (const s of sources) {
      if (scope && !scope.sources.has(s.path)) continue;
      bump(rule.id);
      for (const m of await clock(rule.id, () => rule.run(s, sources, ctx))) push(rule.id, rule.severity, s.path, m);
    }
  }
  for (const [id, n] of ran) if (!PAGE_RULES.some((r) => r.id === id)) evidence.native(id, n);
  const part = scope && !scope.all;
  const nothing = (id: string) => (PAGE_RULES.some((r) => r.id === id) ? (part ? "no changed page" : "no page") : PDF_RULES.some((r) => r.id === id) ? (part ? "no PDF changed" : "the build has no PDF") : part ? "no markdown file changed" : "the content folder has no markdown file");
  const idle = new Map([...ran.keys()].map((id) => [id, evidence.rest(id, nothing(id))]));
  const tasks = !scope && !only && !o["skip-manual"];
  const manual = tasks ? manualFindings() : [];
  if (tasks) for (const group of Object.keys(MANUAL_GROUPS)) evidence.native("manual." + group, 1);
  findings.push(...manual);

  if (o["write-urls"]) {
    const urls = [...ctx.indexable, ...ctx.pdfs.map((f) => f.slice(ctx.root.length))];
    const known = existsSync(SEO("published-urls.txt")) ? readFileSync(SEO("published-urls.txt"), "utf8").split("\n").filter(Boolean) : [];
    const { hits, loaded, request } = judge(ctx, true);
    const articles = loaded.record.kind === "present" ? recordArticles(web, new Set([...ctx.indexable].map(pageKey)), readJson("retired-urls.json", {})) : null;
    for (const [where, message] of [...hits, ...(articles?.hits ?? [])]) console.error(`FAIL: ${where}: ${message}`);
    if (hits.length || !articles || articles.hits.length || loaded.record.kind !== "present") return 1;
    recordRelease(ctx, loaded.record.state, request, articles.days);
    const all = [...new Set([...known.filter((url) => !articles.dropped.has(pageKey(url))), ...urls])].sort();
    replaceFile(SEO("published-urls.txt"), all.join("\n") + "\n");
    console.log(`wrote seo/published-urls.txt (${all.length} URLs) and seo/released-pages.txt`);
    return 0;
  }

  if (o["write-baseline"] || o["prune-baseline"]) return changeBaseline(findings, versions, o.by, !!o["write-baseline"]);

  const known = knownGaps(debt, versions, findings);
  const tolerated = (f: Finding) => known.has(f);
  const notes = baselineNotes(debt, versions, only);
  const stale = [...notes, ...(!scope && !only && !notes.length ? staleGaps(debt, versions, runOf(findings, true)) : [])];
  const failing = [...findings.filter((f) => !tolerated(f) && f.severity === "error"), ...stale];
  const warns = findings.filter((f) => !tolerated(f) && f.severity === "warn");
  const gaps = findings.filter(tolerated);

  const ids = [...ran.keys()].sort();
  const width = Math.max(...ids.map((i) => i.length), 10);
  console.log(`SEO checklist ${scope ? (scope.all ? "(diff: a shared file changed, so every page, PDF and markdown file)" : `(diff: ${scope.pages.size} pages, ${scope.pdfs.size} PDFs, ${scope.sources.size} markdown files, plus the site rules)`) : "(every page, PDF and markdown file)"}`);
  const wordOf = (id: string, bad: number, old: number) => (bad ? "FAIL" : old ? "DEBT" : idle.get(id) ? "IDLE" : "PASS");
  for (const id of ids) {
    const bad = failing.filter((f) => f.rule === id).length, old = gaps.filter((f) => f.rule === id).length;
    console.log(`  ${wordOf(id, bad, old)}  ${id.padEnd(width)}  ${String(ran.get(id)).padStart(4)} checked  ${bad ? bad + " new" : ""}${bad && old ? ", " : ""}${old ? old + " known" : ""}${wordOf(id, bad, old) === "IDLE" ? idle.get(id) : ""}`.trimEnd());
  }
  if (tasks) for (const g of Object.keys(MANUAL_GROUPS)) console.log(`  ${manual.some((f) => f.rule === "manual." + g && f.severity === "error") ? "FAIL" : manual.some((f) => f.rule === "manual." + g) ? "WARN" : "PASS"}  manual.${g}`);
  const max = o.verbose ? Infinity : 12;
  for (const rule of [...new Set(failing.map((f) => f.rule))].sort()) {
    const group = failing.filter((f) => f.rule === rule);
    console.log(`\n${rule} (${group.length} to fix)`);
    for (const f of group.slice(0, max)) console.log(`  error: ${f.message.startsWith(f.where) ? f.message : f.where + ": " + f.message}`);
    if (group.length > max) console.log(`  ... and ${group.length - max} more (--verbose lists all)`);
  }
  for (const f of warns.slice(0, 20)) console.log(`warning: [${f.rule}] ${f.where}: ${f.message}`);
  if (scope && gaps.length) console.log(`\nnote: ${gaps.length} known gaps in what you changed (seo/baseline.json). Fix one and delete its entry when you touch it.`);
  const resting = ids.filter((id) => idle.get(id));
  const limits = [scope && "changed files only", only && `${only.size} of ${RULE_IDS.length} rules`, (scope || only || o["skip-manual"]) && "no manual tasks", only && resting.length && `nothing to check for ${resting.join(" and ")}`].filter(Boolean);
  console.log(`\n${failing.length ? "FAIL" : "PASS"}${limits.length ? ` (partial: ${limits.join(", ")})` : ""}: ${failing.length} errors, ${gaps.length} known gaps, ${warns.length} warnings${resting.length ? `, ${resting.length} ${resting.length === 1 ? "rule" : "rules"} idle` : ""}.`);
  if (o.timing) console.log(`timing: load ${loadSeconds.toFixed(1)} s; slowest rules: ` + [...spent].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, ms]) => `${id} ${(ms / 1000).toFixed(1)} s`).join(", "));
  let status = failing.length ? 1 : 0;
  let external: ExternalResult[] = [];
  if (o["with-ext"]) {
    const seconds = Number(o["ext-timeout"] ?? EXTERNAL_SECONDS);
    external = await Promise.all(EXTERNAL_RUNS.map(([name, script, args]) => runExternal(name, process.execPath, [resolve(web, "scripts", script), ...args], web, seconds)));
    for (const { name, code, out } of external) {
      process.stdout.write(`\n== ${name}\n${out}`);
      console.log(`${code ? "FAIL" : "PASS"}  ext:${name}`);
      if (code) status = 1;
    }
  }
  if (o.json && build) {
    const mode = { scoped, rules: o.rule ?? [], skipManual: !!o["skip-manual"], noBaseline: !!o["no-baseline"], withExt: !!o["with-ext"] };
    const report = evidence.report({ runId: o["run-id"] ?? "", mode, ctx, sources: loadSources(web), findings, stale, tolerated, build, buildAfter: buildIdentity(), startedAt, external });
    writeWhole(o.json, { failing, debt: gaps, warns, evidence: report });
  }
  return status;
}
