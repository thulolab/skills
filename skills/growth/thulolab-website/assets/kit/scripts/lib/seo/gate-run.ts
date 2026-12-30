import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { MANUAL_GROUPS } from "./coverage.ts";
import { loadContext, type SiteCtx } from "./context.ts";
import { PAGE_RULES } from "./rules-page.ts";
import { SITE_RULES } from "./rules-site.ts";
import { loadSources, SOURCE_RULES } from "./rules-source.ts";
import { scopeOf } from "./scope.ts";
import { kindOf } from "./kind.ts";
import type { Finding, Severity } from "./types.ts";
import { PDF_RULES } from "./rules-pdf.ts";
import { web, SEO, type Baseline, readJson, serialize, entries, git } from "./gate-files.ts";
import { manualFindings } from "./gate-coverage.ts";
import { options } from "./gate-options.ts";
import { Evidence, writeWhole } from "./gate-evidence.ts";
import { buildIdentity } from "./build-identity.ts";
import { EXTERNAL_SECONDS, runExternal, type ExternalResult } from "./gate-external.ts";
import { largeNewGroups } from "./page-groups.ts";
import { listArticles } from "../../../site/lib/release.ts";
import { CONFIG } from "../../../site/lib/site-config.ts";

const EXTERNAL_RUNS: [name: string, script: string, args: string[]][] = [
  ["check-schema", "check-schema.ts", []],
  ["check-site", "check-site.ts", []],
  ["check-content", "check-content.ts", ["--skip-manual"]],
  ...CONFIG.gate.external,
];

function changedFiles(opts: { base?: string; stdin?: boolean }, stdinText: string | null): string[] {
  if (opts.stdin) return (stdinText ?? readFileSync(0, "utf8")).split("\0").filter(Boolean);
  const args = opts.base ? ["diff", "--name-only", "-z", "--no-renames", `${opts.base}...HEAD`] : ["diff", "--cached", "--name-only", "-z", "--no-renames"];
  return git(...args).split("\0").filter(Boolean);
}

export async function runChecks(o: ReturnType<typeof options>, stdinText: string | null): Promise<number> {
  const scoped = !!(o.staged || o.base || o["files-from-stdin"]);
  const only = o.rule?.length ? new Set(o.rule) : null;
  if ((o["write-baseline"] || o["prune-baseline"] || o["write-urls"]) && (scoped || only)) { console.error("FAIL: --write-baseline, --prune-baseline and --write-urls need a full run (no --rule, --staged, --base or --files-from-stdin)."); return 1; }
  const changed = scoped ? changedFiles({ base: o.base, stdin: o["files-from-stdin"] }, stdinText) : [];
  if (scoped && !changed.length) { console.log("seo: nothing changed."); return 0; }

  const startedAt = new Date().toISOString();
  const build = o.json ? buildIdentity() : null;
  const loadStart = performance.now();
  const ctx: SiteCtx = loadContext();
  const loadSeconds = (performance.now() - loadStart) / 1000;
  if (!ctx.docs.size) { console.error("FAIL: no built pages. Run make build first."); return 1; }
  const baseline = o["no-baseline"] ? {} : readJson<Baseline>("baseline.json", {});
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
  const manual = !scope && !only && !o["skip-manual"] ? manualFindings() : [];
  findings.push(...manual);

  if (o["write-urls"]) {
    const urls = [...ctx.indexable, ...ctx.pdfs.map((f) => f.slice(ctx.root.length))];
    const known = existsSync(SEO("published-urls.txt")) ? readFileSync(SEO("published-urls.txt"), "utf8").split("\n").filter(Boolean) : [];
    const large = largeNewGroups(ctx.indexable, known, listArticles(web).map((a) => a.path), readJson<Record<string, string>>("page-groups.json", {}), CONFIG.editorial.newPages);
    for (const [folder, n] of large) console.error(`FAIL: ${n} new pages in ${folder}, the limit is ${CONFIG.editorial.newPages}. Publish a few, wait until Google shows them, then record the owner's yes and that evidence for ${folder} in seo/page-groups.json.`);
    if (large.length) return 1;
    const all = [...new Set([...known, ...urls])].sort();
    writeFileSync(SEO("published-urls.txt"), all.join("\n") + "\n");
    console.log(`wrote seo/published-urls.txt (${all.length} URLs)`);
    return 0;
  }

  const eligible = ctx.indexable.size;
  const population = (rule: string) => (PAGE_RULES.some((r) => r.id === rule) ? eligible : rule.startsWith("pdf.") ? ctx.pdfs.length : Infinity);
  const entryOf = (f: Finding) => baseline[f.rule]?.[kindOf(f.message)];
  const tolerated = (f: Finding) => { if (f.rule.startsWith("manual.")) return false; const e = entryOf(f); return e === "*" || (Array.isArray(e) && e.includes(f.where)); };

  if (o["write-baseline"]) {
    const next: Baseline = {};
    const by = new Map<string, Set<string>>();
    for (const f of findings.filter((x) => !x.rule.startsWith("manual."))) { const k = f.rule + "\t" + kindOf(f.message); if (!by.has(k)) by.set(k, new Set()); by.get(k)!.add(f.where); }
    for (const [key, wheres] of [...by].sort()) {
      const [rule, kind] = key.split("\t");
      (next[rule] ??= {})[kind] = wheres.size >= 0.9 * population(rule) ? "*" : [...wheres].sort();
    }
    writeFileSync(SEO("baseline.json"), serialize(next));
    console.log(`wrote seo/baseline.json: ${Object.keys(next).length} rules, ${entries(next).size} entries`);
    return 0;
  }

  const stale: Finding[] = [];
  if (!scope && !only) {
    for (const [rule, kinds] of Object.entries(baseline)) for (const [kind, v] of Object.entries(kinds)) {
      const has = findings.filter((f) => f.rule === rule && kindOf(f.message) === kind);
      const fix = "Delete it (node scripts/check-seo.ts --prune-baseline).";
      if (!has.length) stale.push({ rule, severity: "error", where: "seo/baseline.json", message: `known gap "${kind}" no longer fails anywhere. ${fix}` });
      else if (Array.isArray(v)) for (const w of v) if (!has.some((f) => f.where === w)) stale.push({ rule, severity: "error", where: "seo/baseline.json", message: `${w} no longer fails "${kind}". ${fix}` });
    }
  }
  if (o["prune-baseline"]) {
    const next: Baseline = {};
    for (const [rule, kinds] of Object.entries(baseline)) for (const [kind, v] of Object.entries(kinds)) {
      const has = findings.filter((f) => f.rule === rule && kindOf(f.message) === kind);
      if (!has.length) continue;
      const keep = v === "*" ? v : v.filter((w) => has.some((f) => f.where === w));
      if (keep === "*" || keep.length) (next[rule] ??= {})[kind] = keep;
    }
    writeFileSync(SEO("baseline.json"), serialize(next));
    console.log(`pruned seo/baseline.json: ${entries(baseline).size - entries(next).size} entries removed`);
    return 0;
  }

  const failing = [...findings.filter((f) => !tolerated(f) && f.severity === "error"), ...stale];
  const warns = findings.filter((f) => !tolerated(f) && f.severity === "warn");
  const debt = findings.filter(tolerated);

  const ids = [...ran.keys()].sort();
  const width = Math.max(...ids.map((i) => i.length), 10);
  console.log(`SEO checklist ${scope ? (scope.all ? "(diff: a shared file changed, so every page, PDF and markdown file)" : `(diff: ${scope.pages.size} pages, ${scope.pdfs.size} PDFs, ${scope.sources.size} markdown files, plus the site rules)`) : "(every page, PDF and markdown file)"}`);
  for (const id of ids) {
    const bad = failing.filter((f) => f.rule === id).length, known = debt.filter((f) => f.rule === id).length;
    console.log(`  ${bad ? "FAIL" : known ? "DEBT" : "PASS"}  ${id.padEnd(width)}  ${String(ran.get(id)).padStart(4)} checked  ${bad ? bad + " new" : ""}${bad && known ? ", " : ""}${known ? known + " known" : ""}`.trimEnd());
  }
  if (!scope && !only && !o["skip-manual"]) for (const g of Object.keys(MANUAL_GROUPS)) console.log(`  ${manual.some((f) => f.rule === "manual." + g && f.severity === "error") ? "FAIL" : manual.some((f) => f.rule === "manual." + g) ? "WARN" : "PASS"}  manual.${g}`);
  const max = o.verbose ? Infinity : 12;
  for (const rule of [...new Set(failing.map((f) => f.rule))].sort()) {
    const group = failing.filter((f) => f.rule === rule);
    console.log(`\n${rule} (${group.length} to fix)`);
    for (const f of group.slice(0, max)) console.log(`  error: ${f.message.startsWith(f.where) ? f.message : f.where + ": " + f.message}`);
    if (group.length > max) console.log(`  ... and ${group.length - max} more (--verbose lists all)`);
  }
  for (const f of warns.slice(0, 20)) console.log(`warning: [${f.rule}] ${f.where}: ${f.message}`);
  if (scope && debt.length) console.log(`\nnote: ${debt.length} known gaps in what you changed (seo/baseline.json). Fix one and delete its entry when you touch it.`);
  console.log(`\n${failing.length ? "FAIL" : "PASS"}: ${failing.length} errors, ${debt.length} known gaps, ${warns.length} warnings.`);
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
    writeWhole(o.json, { failing, debt, warns, evidence: report });
  }
  return status;
}
