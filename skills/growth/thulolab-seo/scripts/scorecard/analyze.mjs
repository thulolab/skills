import { analyzeAnswers } from "./answers.mjs";
import { configured, typeOf } from "./config.mjs";
import { aged, metric, POLICY, SCHEMA, SUPPORTED_POLICIES, validateEnvelope } from "./contract.mjs";
import { watchIndex } from "./index-watch.mjs";
import { analyzeLinks, nextLinkHistory } from "./links.mjs";
import { navigation, publication } from "./navigation.mjs";
import { byType, CATEGORIES, category, comparable, gain, matched, restrict, stableTypes, unitsOf } from "./score.mjs";
import { analyzeAi, analyzeBrand, analyzeSearch } from "./search.mjs";
import { buildTasks, settle } from "./triage.mjs";
import { InvalidData, plural } from "./util.mjs";

const usable = (e) => !!e && ["complete", "partial"].includes(e.status);
const shown = (e) => usable(e) || e?.status === "stale";
export const TOP = 3;

function scores(gate, prior, config, lost) {
  const units = unitsOf(gate), before = prior ? unitsOf(prior.rows) : null, refusal = prior || !lost ? comparable(prior?.rows, gate) : lost;
  const typeNow = (r) => typeOf(config, r), typeThen = (r) => typeOf({ types: prior?.types ?? {} }, r);
  const was = new Set(prior?.rows.routes.map((r) => r.route)), is = new Set(gate.routes.map((r) => r.route));
  const pages = { added: prior ? [...is].filter((r) => !was.has(r)) : [], removed: [...was].filter((r) => !is.has(r)) };
  return {
    units, pages, categories: Object.fromEntries(CATEGORIES.map((name) => {
      const now = category(units, name);
      const change = before && !refusal ? matched(before, units, name) : { raw: null, matched: null, reason: refusal };
      let types = byType(units, name, typeNow).map((t) => ({ type: t.type, value: t.value, status: t.status, checks: t.checks, affected: t.affected.length }));
      let reclassified = [];
      if (before && !refusal) {
        const { moved, keep } = stableTypes(units, before, typeNow, typeThen);
        reclassified = moved;
        types = types.map((t) => { const only = (list) => restrict(list, (r) => keep(r) && typeNow(r) === t.type); const m = matched(only(before), only(units), name); return { ...t, matched: m.matched, reason: m.reason }; });
      }
      const ids = now.units.flatMap((u) => u.evidence);
      return [name, { ...now, types, reclassified, change, metric: metric({ unit: "percent", value: now.value, counts: { checks: now.checks, affected: now.affected.length }, denominator: now.checks, coverage: now.checks && now.value !== null ? 1 : null, evidence: ids, comparison: { value: change.matched, raw: change.raw, reason: change.reason }, reason: now.value === null ? now.reasons[0] : null }) }];
    })),
  };
}

function drops(search, index) {
  if (!search?.pages) return [];
  const seen = new Map((index ?? []).map((i) => [i.url, i]));
  const found = [...search.pages.losses.map((l) => ({ ...l, lost: -l.change, basis: "both counts are known" })), ...search.pages.unproved.filter((l) => l.previous && l.current === null).map((l) => ({ ...l, lost: l.previous, basis: "no row now, which proves neither zero nor removal from the index" }))];
  return found.sort((a, b) => b.lost - a.lost || (a.page < b.page ? -1 : 1)).map((l) => ({ ...l, inspection: [...seen].find(([url]) => { try { return decodeURI(new URL(url).pathname) === l.page; } catch { return false; } })?.[1] ?? null }));
}

function misses(answers) {
  const groups = new Map();
  for (const l of answers?.lostBuyers ?? []) {
    const key = l.fix ? `fix ${l.fix.id}` : l.reason ? "left on purpose" : "no fix yet";
    const at = groups.get(key) ?? { plan: key, fix: l.fix, prompts: new Set(), losses: [] };
    at.prompts.add(l.prompt);
    at.losses.push({ engine: l.engine, prompt: l.prompt, loss: l.loss, capture: l.capture, reason: l.reason });
    groups.set(key, at);
  }
  return [...groups.values()].map((g) => ({ ...g, prompts: [...g.prompts].sort() })).sort((a, b) => b.prompts.length - a.prompts.length || (a.plan < b.plan ? -1 : 1));
}

export function analyze(snapshot) {
  if (snapshot.schema !== SCHEMA) throw new InvalidData(`the run has schema ${snapshot.schema}, this version reads ${SCHEMA}`);
  if (!SUPPORTED_POLICIES.has(snapshot.policy.version)) throw new InvalidData(`the run was scored with policy ${snapshot.policy.version}, this version supports ${[...SUPPORTED_POLICIES].join(", ")}`);
  const { config, clock, prior } = snapshot, today = clock.slice(0, 10);
  const legacy = snapshot.policy.search === 1;
  if (!legacy && snapshot.policy.search !== POLICY.search) throw new InvalidData(`unsupported search policy ${snapshot.policy.search}`);
  const wanted = configured(config);
  const limit = { search: config.freshness.search, ai: config.freshness.search, brand: config.freshness.search, index: config.freshness.search, links: config.freshness.links, answers: config.freshness.answers };
  const sources = Object.fromEntries(snapshot.sources.map((e) => [e.source, limit[e.source] ? aged(validateEnvelope(e), limit[e.source], clock) : validateEnvelope(e)]));
  for (const e of Object.values(sources)) if (e.site !== config.site) throw new InvalidData(`source ${e.source} belongs to ${e.site}, not ${config.site}`);
  const gate = usable(sources.gate) ? sources.gate.rows : null;
  const scored = gate ? scores(gate, prior.gate, config, prior.lost?.gate) : { units: [], pages: null, categories: Object.fromEntries(CATEGORIES.map((name) => [name, { category: name, value: null, status: "unavailable", checks: 0, units: [], affected: [], types: [], reasons: [sources.gate.reasons[0].text], change: { matched: null, raw: null, reason: "this build was not tested" }, metric: metric({ unit: "percent", value: null, reason: sources.gate.reasons[0].text }) }])) };
  const context = { config, inventories: snapshot.deployments ?? [], gate };
  const search = shown(sources.search) ? analyzeSearch(sources.search.rows, context) : null;
  const ai = shown(sources.ai) ? analyzeAi(sources.ai.rows, shown(sources.search) ? sources.search.rows : null, context) : null;
  const brand = shown(sources.brand) && shown(sources.search) ? analyzeBrand(sources.brand.rows, sources.search.rows, config, snapshot.policy.search) : null;
  const links = shown(sources.links) ? analyzeLinks(sources.links.rows, { config, now: clock, prior: prior.links }) : null;
  const answers = shown(sources.answers) ? analyzeAnswers(sources.answers.rows, prior.answers, snapshot.policy.answers) : null;
  const pub = gate ? publication(gate, config) : null;
  const fresh = usable(sources.answers) ? answers : null;
  const watch = watchIndex(snapshot, gate);
  const { tasks, excepted, held, expired } = buildTasks({ gate, units: scored.units, pub, pages: usable(sources.search) ? search.pages : null, answers: fresh, config, today, date: sources.gate?.observedAt ?? clock, watch });
  const settled = settle(tasks, prior.ledger, { gate, units: scored.units, answers: fresh, today, held, watch });
  if (!legacy) {
    const flag = (name, status, problem) => {
      const source = sources[name];
      sources[name] = { ...source, status: status === "invalid" || source.status === "complete" ? status : source.status, reasons: [...source.reasons, problem] };
    };
    if (ai?.withheld) flag("ai", "invalid", { code: "reconcile", text: `Google AI figures are withheld: ${ai.withheld}`, recovery: "Compare both totals in Search Console for the same dates, then collect again." });
    for (const period of ["current", "previous"]) for (const key of ["clicks", "impressions"]) {
      const split = brand?.[key][period];
      if (split?.reason && split.unknown === null) flag("brand", split.reason.code === "negative-residual" ? "invalid" : "partial", { ...split.reason, text: `${period} ${key}: ${split.reason.text}` });
    }
  }
  const gaps = wanted.filter((s) => sources[s]?.status !== "complete").concat(sources.index && sources.index.status !== "complete" ? ["index"] : []).map((s) => ({ source: s, status: sources[s]?.status ?? "unavailable", reasons: sources[s]?.reasons ?? [{ code: "not-collected", text: "nothing was collected", recovery: "Run make scorecard." }] }));
  if (legacy) {
    if (ai?.withheld) gaps.push({ source: "ai", status: "invalid", reasons: [{ code: "reconcile", text: `Google AI figures are withheld: ${ai.withheld}`, recovery: "Compare both totals in Search Console for the same dates, then collect again." }] });
    for (const [key, s] of [["clicks", brand?.clicks.current], ["impressions", brand?.impressions.current]]) if (s?.reason && s.unknown === null) gaps.push({ source: "brand", status: "invalid", reasons: [{ ...s.reason, text: `${key}: ${s.reason.text}` }] });
  }
  const unplanned = snapshot.policy.answers > 1 ? [...new Set((fresh?.lostBuyers ?? []).filter((l) => !l.fix && !l.reason).map((l) => l.prompt))].sort() : [];
  if (unplanned.length) {
    const open = { code: "no-fix", text: `${plural(unplanned.length, "lost buyer prompt")} without a fix or a reason: ${unplanned.join(", ")}`, recovery: "Add a fix, or an entry under reasons, to fixes.json for each and run again." }, at = gaps.find((g) => g.source === "answers");
    if (at) at.reasons = [...at.reasons, open]; else gaps.push({ source: "answers", status: "partial", reasons: [open] });
  }
  const whole = { schema: SCHEMA, policy: snapshot.policy, run: snapshot.run, site: config.site, origin: config.origins[0], clock, status: gaps.length ? "partial" : "complete" };
  return {
    ...whole, sources: snapshot.sources.map((e) => { const s = sources[e.source]; return { source: s.source, provider: s.provider, scope: s.scope, window: s.window, observedAt: s.observedAt, collectedAt: s.collectedAt, method: s.method, inputDigest: s.inputDigest, status: s.status }; }),
    gate: gate ? { verdict: gate.verdict, status: sources.gate.status, build: gate.build, pages: gate.routes.length, totals: gate.totals, external: gate.external.map(({ name, outcome }) => ({ name, outcome })), completed: gate.units.filter((u) => !u.crashes.length && u.checked > 0).length, crashed: gate.units.filter((u) => u.crashes.length).map((u) => u.id), others: gate.units.filter((u) => !u.category).map((u) => ({ unit: u.id, exclusion: u.exclusion, condition: u.condition, checked: u.checked, crashed: u.crashes.length > 0, failed: gate.findings.filter((f) => f.unit === u.id && f.severity === "error").length, ...(u.idle ? { idle: u.idle } : {}), ...(u.exclusion === "manual" && u.checked && gate.findings.some((f) => f.unit === u.id && f.severity === "warn") ? { warned: true } : {}) })), warnings: gate.findings.filter((f) => f.severity === "warn").length } : { verdict: null, status: sources.gate.status, reason: sources.gate.reasons[0].text },
    categories: scored.categories, pageChanges: scored.pages, publication: pub, navigation: gate ? navigation(gate, config.routes.entries) : null, search, ai, brand, links, answers, ...(watch ? { watch: watch.shown } : {}),
    tasks, batch: gate ? { top: gain(scored.units, tasks.slice(0, TOP).flatMap((t) => t.findings)), all: gain(scored.units, tasks.flatMap((t) => t.findings)) } : null,
    exceptions: { used: excepted.length, open: settled.excepted, expired }, closed: settled.closed, superseded: settled.superseded, carried: settled.carried,
    drops: usable(sources.search) ? drops(search, sources.index?.rows) : [], misses: misses(fresh), gaps,
    next: { ledger: settled.ledger, links: links && usable(sources.links) ? nextLinkHistory(links, prior.links) : prior.links ?? null, ...(watch ? { index: watch.next, seen: watch.seen } : {}) },
  };
}
