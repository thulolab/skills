import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import type { Source } from "../content-text.ts";
import { heldUrls } from "../../../site/lib/release.ts";
import { CONFIG } from "../../../site/lib/site-config.ts";
import { NOINDEX_OK, saysNoindex } from "./applies.ts";
import type { BuildIdentity } from "./build-identity.ts";
import { pathLang, type SiteCtx } from "./context.ts";
import type { Doc } from "./doc.ts";
import type { ExternalResult } from "./gate-external.ts";
import { SEO, web } from "./gate-files.ts";
import { kindOf } from "./kind.ts";
import { linkGraph, retiredTargets } from "./link-graph.ts";
import type { Finding } from "./types.ts";
import { LEADING_TAG, registry, registryDigest, registryProblems, unitOf, type Unit } from "./units.ts";

export const EVIDENCE_SCHEMA = 1;

type Tally = { eligible: Set<string>; evaluated: Set<string>; skipped: Map<string, string[]>; crashes: { route: string; error: string }[]; checked: number; idle: string | null };
export type RunMode = { scoped: boolean; rules: string[]; skipManual: boolean; noBaseline: boolean; withExt: boolean };

const digest = (...parts: string[]): string => createHash("sha256").update(parts.join("\0")).digest("hex").slice(0, 16);
const leading = (message: string): string => LEADING_TAG.exec(message)?.[0].trimEnd() ?? "";
const targetOf = (element: string): string | null => /\b(?:href|src)="([^"]*)"/.exec(element)?.[1] ?? null;

export class Evidence {
  readonly units: Unit[];
  private byRule = new Map<string, Unit[]>();
  private tallies = new Map<string, Tally>();
  private problems: string[];

  constructor(units: Unit[] = registry()) {
    this.units = units;
    this.problems = registryProblems(units);
    for (const u of units) {
      this.byRule.set(u.rule, [...(this.byRule.get(u.rule) ?? []), u]);
      this.tallies.set(u.id, { eligible: new Set(), evaluated: new Set(), skipped: new Map(), crashes: [], checked: 0, idle: null });
    }
  }

  page(rule: string, d: Doc, c: SiteCtx, messages: string[], crash: string | null): boolean {
    const units = this.byRule.get(rule) ?? [];
    let applied = false;
    for (const u of units) {
      const tally = this.tallies.get(u.id)!;
      let applies: boolean;
      try { applies = u.applies!.test(d, c); } catch (e) { tally.crashes.push({ route: d.url, error: "predicate crashed: " + (e as Error).message }); applied = true; continue; }
      if (!applies) {
        const reason = "not one of: " + u.applies!.name + (saysNoindex(d) && !NOINDEX_OK[d.url] ? " (the page is noindex and not on the allow-list)" : "");
        tally.skipped.set(reason, [...(tally.skipped.get(reason) ?? []), d.url]);
        continue;
      }
      applied = true;
      tally.eligible.add(d.url);
      if (crash) tally.crashes.push({ route: d.url, error: crash });
      else tally.evaluated.add(d.url);
    }
    if (crash && !applied) for (const u of units) this.tallies.get(u.id)!.crashes.push({ route: d.url, error: crash });
    for (const message of crash ? [] : messages) {
      const u = unitOf(units, message);
      if (!u) for (const each of units) this.tallies.get(each.id)!.crashes.push({ route: d.url, error: "no single unit claims the message: " + message });
      else if (!this.tallies.get(u.id)!.eligible.has(d.url)) this.tallies.get(u.id)!.crashes.push({ route: d.url, error: "the rule found a fault on a page its predicate leaves out: " + message });
    }
    return applied;
  }

  native(rule: string, checked: number): void {
    for (const u of this.byRule.get(rule) ?? []) this.tallies.get(u.id)!.checked += checked;
  }

  rest(rule: string, nothing: string): string | null {
    const units = this.byRule.get(rule) ?? [];
    for (const u of units) {
      const tally = this.tallies.get(u.id)!;
      if (!tally.checked && !tally.evaluated.size && !tally.crashes.length) tally.idle = nothing + (u.applies ? " is one of: " + u.applies.name : "");
    }
    const why = units.map((u) => this.tallies.get(u.id)!.idle);
    return why.length && why.every((text) => text !== null) ? [...new Set(why)].join("; ") : null;
  }

  private findings(all: Finding[], stale: Finding[], tolerated: (f: Finding) => boolean, sources: Map<string, string>, pages: Set<string>) {
    const seen = new Map<string, number>();
    return [...all, ...stale].flatMap((f) => {
      if (f.message.startsWith("rule crashed: ")) return [];
      const isStale = stale.includes(f);
      const u = isStale ? null : unitOf(this.byRule.get(f.rule) ?? [], f.message);
      const unit = isStale ? "baseline.stale" : u?.id ?? f.rule;
      const base = digest(unit, f.where, f.message);
      const ordinal = (seen.get(base) ?? 0) + 1;
      seen.set(base, ordinal);
      const element = leading(f.message);
      return [{
        id: ordinal === 1 ? base : `${base}-${ordinal}`, unit, rule: f.rule, route: pages.has(f.where) ? f.where : null, where: f.where,
        kind: kindOf(f.message), message: f.message, severity: f.severity, tolerated: !isStale && tolerated(f), blocker: !!u?.blocks?.test(f.message),
        source: sources.get(f.where) ?? null, element: element || null, target: targetOf(element),
      }];
    });
  }

  report(input: { runId: string; mode: RunMode; ctx: SiteCtx; sources: Source[]; findings: Finding[]; stale: Finding[]; tolerated: (f: Finding) => boolean; build: BuildIdentity; buildAfter: BuildIdentity; startedAt: string; external: ExternalResult[] }) {
    const { ctx, sources } = input;
    const held = heldUrls(web);
    const routes = [...ctx.docs.keys()].sort();
    const index = new Map(routes.map((route, i) => [route, i]));
    const at = (set: Iterable<string>) => [...set].map((route) => index.get(route)!).sort((a, b) => a - b);
    const byRoute = new Map(sources.map((s) => [s.url, s.path]));
    const published = SEO("published-urls.txt");
    return {
      schema: EVIDENCE_SCHEMA, run: input.runId, startedAt: input.startedAt, finishedAt: new Date().toISOString(), mode: input.mode,
      build: input.build, buildUnchanged: input.build.output === input.buildAfter.output && input.build.inputs === input.buildAfter.inputs,
      registry: { digest: registryDigest(this.units), problems: this.problems },
      routes: routes.map((route) => {
        const d = ctx.docs.get(route)!;
        const noindex = saysNoindex(d);
        return { route, source: byRoute.get(route) ?? null, title: d.all("title")[0]?.text ?? "", type: d.metaContent("property", "og:type") ?? null, lang: pathLang(route), canonical: d.links("canonical")[0]?.attrs.get("href") ?? null, noindex };
      }),
      units: this.units.map((u) => {
        const tally = this.tallies.get(u.id)!;
        return {
          id: u.id, version: u.version, rule: u.rule, condition: u.condition, severity: u.severity, category: u.category, exclusion: u.exclusion, tier: u.tier, owner: u.owner, verify: u.verify,
          predicate: u.applies?.name ?? null, checked: u.applies ? tally.evaluated.size : tally.checked, idle: tally.idle,
          eligible: at(tally.eligible), evaluated: at(tally.evaluated), skipped: Object.fromEntries([...tally.skipped].map(([reason, list]) => [reason, at(list)])), crashes: tally.crashes,
        };
      }),
      findings: this.findings(input.findings, input.stale, input.tolerated, byRoute, new Set(routes)),
      publication: {
        sources: sources.filter((s) => s.url).map((s) => ({ route: s.url, path: s.path, held: held.has(s.url) })),
        known: CONFIG.knownRoutes, unserved: CONFIG.knownRoutes.filter((r) => !r.includes("*") && !ctx.serves(r)), noindex: NOINDEX_OK, retired: retiredTargets(ctx.web),
        historical: existsSync(published) ? readFileSync(published, "utf8").split("\n").filter(Boolean) : [],
      },
      graph: linkGraph(ctx),
      external: input.external.map(({ name, code, outcome, signal, out }) => ({ name, code, outcome, signal, tail: out.trimEnd().split("\n").slice(-12).join("\n") })),
    };
  }
}

export function writeWhole(path: string, value: unknown): void {
  const partial = `${path}.partial-${process.pid}`;
  writeFileSync(partial, JSON.stringify(value, null, 1));
  renameSync(partial, path);
}
