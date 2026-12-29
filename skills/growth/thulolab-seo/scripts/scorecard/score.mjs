import { byText, sum } from "./util.mjs";

export const CATEGORIES = ["technical", "content"];

export function unitsOf(gate) {
  const route = (i) => gate.routes[i].route;
  const found = new Map();
  for (const f of gate.findings) if (f.route) found.set(f.unit, [...(found.get(f.unit) ?? []), f]);
  return gate.units.filter((u) => u.category).map((u) => {
    const eligible = new Set(u.eligible.map(route));
    const evaluated = new Set(u.evaluated.map(route));
    const reasons = u.crashes.map((c) => `${c.route}: ${c.error}`);
    for (const r of eligible) if (!evaluated.has(r) && !u.crashes.some((c) => c.route === r)) reasons.push(`${r}: applies and was not evaluated`);
    const failed = new Map(), warned = new Map();
    for (const f of found.get(u.id) ?? []) {
      const into = f.severity === "error" ? failed : warned;
      if (into === failed && !eligible.has(f.route)) reasons.push(`${f.route}: failed and is not eligible`);
      const at = into.get(f.route) ?? { ids: [], known: false, fresh: false };
      at.ids.push(f.id);
      if (f.tolerated) at.known = true; else at.fresh = true;
      into.set(f.route, at);
    }
    return { id: u.id, version: u.version, rule: u.rule, condition: u.condition, category: u.category, tier: u.tier, owner: u.owner, verify: u.verify, eligible, failed, warned, reasons };
  });
}

const rate = (unit) => 1 - unit.failed.size / unit.eligible.size;

export function restrict(units, keep) {
  return units.map((u) => ({ ...u, eligible: new Set([...u.eligible].filter((r) => keep(r, u))), failed: new Map([...u.failed].filter(([r]) => keep(r, u))), warned: new Map([...u.warned].filter(([r]) => keep(r, u))) }));
}

export function category(units, name) {
  const all = units.filter((u) => u.category === name);
  const broken = all.filter((u) => u.reasons.length);
  const active = all.filter((u) => u.eligible.size);
  const detail = active.map((u) => {
    const groups = [...u.failed.values()];
    return {
      unit: u.id, condition: u.condition, eligible: u.eligible.size, failed: u.failed.size, passed: u.eligible.size - u.failed.size,
      known: groups.filter((g) => g.known && !g.fresh).length, fresh: groups.filter((g) => g.fresh && !g.known).length, mixed: groups.filter((g) => g.fresh && g.known).length,
      warned: u.warned.size, value: u.reasons.length ? null : 100 * rate(u), evidence: groups.flatMap((g) => g.ids),
    };
  });
  const base = { category: name, checks: active.length, inapplicable: all.length - active.length, units: detail, affected: [...new Set(active.flatMap((u) => [...u.failed.keys()]))].sort(byText) };
  if (broken.length) return { ...base, value: null, status: "incomplete", reasons: broken.flatMap((u) => u.reasons.map((r) => `${u.id} ${r}`)) };
  if (!active.length) return { ...base, value: null, status: "not-applicable", reasons: ["no check applies to any page"] };
  return { ...base, value: (100 * sum(active.map(rate))) / active.length, status: "complete", reasons: [] };
}

export function gain(units, ids) {
  const cleared = new Set(ids);
  return Object.fromEntries(CATEGORIES.map((name) => {
    const all = units.filter((u) => u.category === name);
    const active = all.filter((u) => u.eligible.size);
    if (!active.length || all.some((u) => u.reasons.length)) return [name, null];
    const parts = active.map((u) => [...u.failed.values()].filter((f) => f.ids.every((id) => cleared.has(id))).length / u.eligible.size);
    return [name, (100 / active.length) * sum(parts)];
  }));
}

export function byType(units, name, typeOfRoute) {
  const types = [...new Set(units.flatMap((u) => [...u.eligible].map(typeOfRoute)))].sort(byText);
  return types.map((type) => ({ type, ...category(restrict(units, (r) => typeOfRoute(r) === type), name) }));
}

const changesOf = (before, after) => {
  const was = new Map(before.map((u) => [u.id, u]));
  const entrants = new Set(), departures = new Set(), eligibility = [];
  for (const u of after) {
    const old = was.get(u.id);
    if (!old) continue;
    const gained = [...u.eligible].filter((r) => !old.eligible.has(r)), lost = [...old.eligible].filter((r) => !u.eligible.has(r));
    if (gained.length || lost.length) eligibility.push({ unit: u.id, gained, lost });
    gained.forEach((r) => entrants.add(r));
    lost.forEach((r) => departures.add(r));
  }
  return { entrants: [...entrants].sort(byText), departures: [...departures].sort(byText), eligibility };
};

export function matched(before, after, name) {
  const now = category(after, name), then = category(before, name);
  const changes = changesOf(before.filter((u) => u.category === name), after.filter((u) => u.category === name));
  const refuse = (why) => ({ raw: now.value !== null && then.value !== null ? now.value - then.value : null, matched: null, residual: null, repairs: null, regressions: null, ...changes, reason: why });
  if (now.status !== "complete" || then.status !== "complete") return refuse("one of the two builds has an incomplete or empty category");
  const old = new Map(before.map((u) => [u.id, u]));
  const pairs = after.filter((u) => u.category === name && old.has(u.id)).map((u) => {
    const was = old.get(u.id);
    const both = [...u.eligible].filter((r) => was.eligible.has(r));
    return { unit: u.id, size: both.length, repaired: both.filter((r) => was.failed.has(r) && !u.failed.has(r)), regressed: both.filter((r) => !was.failed.has(r) && u.failed.has(r)) };
  }).filter((p) => p.size);
  if (!pairs.length) return refuse("no page is eligible for the same check in both builds");
  const share = (key) => (100 / pairs.length) * sum(pairs.map((p) => p[key].length / p.size));
  const repairs = share("repaired"), regressions = -share("regressed"), raw = now.value - then.value;
  return {
    raw, matched: repairs + regressions, residual: raw - (repairs + regressions), repairs, regressions, checks: pairs.length,
    units: pairs.filter((p) => p.repaired.length || p.regressed.length), ...changes, reason: null,
  };
}

export function comparable(before, after) {
  if (!before) return "no earlier complete build is stored";
  if (before.registry.digest !== after.registry.digest) return "the checks changed between the two builds";
  return null;
}

export const stableTypes = (units, before, typeNow, typeThen) => {
  const moved = [...new Set([...units, ...before].flatMap((u) => [...u.eligible]))].filter((r) => typeNow(r) !== typeThen(r)).sort(byText);
  const out = new Set(moved);
  return { moved, keep: (r) => !out.has(r) };
};
