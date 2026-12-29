import { byText } from "./util.mjs";

export function hops(edges, entries) {
  const next = new Map();
  for (const [from, to] of edges) if (from !== to) next.set(from, [...(next.get(from) ?? []), to]);
  const depth = new Map(entries.map((e) => [e, 0])), queue = [...entries];
  for (let i = 0; i < queue.length; i++) for (const to of next.get(queue[i]) ?? []) if (!depth.has(to)) { depth.set(to, depth.get(queue[i]) + 1); queue.push(to); }
  return depth;
}

export function navigation(gate, entries) {
  const built = new Set(gate.routes.map((r) => r.route)), starts = entries.filter((e) => built.has(e));
  const depth = hops(gate.graph.edges, starts);
  const linked = new Map();
  for (const [from, to] of gate.graph.edges) linked.set(to, [...(linked.get(to) ?? []), from]);
  const cut = gate.routes.filter((r) => !r.noindex && !depth.has(r.route)).map((r) => r.route);
  const depths = {};
  for (const [route, n] of depth) if (built.has(route)) depths[n] = (depths[n] ?? 0) + 1;
  return {
    entries: starts, missingEntries: entries.filter((e) => !built.has(e)), depths,
    orphans: cut.filter((r) => !linked.has(r)).sort(byText), islands: cut.filter((r) => linked.has(r)).sort(byText),
    broken: gate.graph.broken.length, brokenTargets: new Set(gate.graph.broken.map((e) => e.target)).size, redirects: gate.graph.redirects, fragments: gate.graph.fragments,
    referrers: Object.fromEntries([...linked].map(([to, from]) => [to, new Set(from).size]).sort((a, b) => byText(a[0], b[0]))),
  };
}

export function publication(gate, config) {
  const p = gate.publication, built = new Set(gate.routes.map((r) => r.route));
  const intended = new Set([...config.routes.intended, ...p.known.filter((r) => !r.includes("*")), ...p.sources.filter((s) => !s.held).map((s) => s.route)]);
  const served = new Set(p.known.filter((r) => !p.unserved.includes(r)));
  const settled = (r) => built.has(r) || served.has(r) || p.retired[r];
  return {
    intended: intended.size,
    missing: [...intended].filter((r) => !settled(r)).sort(byText),
    unknown: [...built].filter((r) => !intended.has(r) && !p.noindex[r]).sort(byText),
    historical: p.historical.filter((r) => !settled(r) && !intended.has(r) && !r.endsWith(".pdf")).sort(byText),
  };
}
