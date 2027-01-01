import { gain } from "./score.mjs";
import { memberOf as indexMember, urlIn } from "./index-watch.mjs";
import { routeOf } from "./search.mjs";
import { byText, digest, plural, sum } from "./util.mjs";

const SHARED = ["nav", "header", "footer"];
const PAGE = /^\/(?:[^.]*|.*\/)$/;
const taskId = (...parts) => "T" + digest(parts, 8);
const unique = (list) => [...new Set(list)];
const memberOf = (f) => `${f.unit}|${f.route ?? f.where}|${digest(f.kind, 6)}`;
const edgeKey = (e) => `link|${e.source}|${e.target}`;

function blockers(gate, date) {
  const byPage = new Map();
  for (const f of gate.findings.filter((f) => f.blocker)) byPage.set(f.route ?? f.where, [...(byPage.get(f.route ?? f.where) ?? []), f]);
  return [...byPage].map(([page, list]) => ({
    id: taskId("block", page), tier: 0, kind: "blocker", unit: list[0].unit, title: page, what: /noindex/.test(list[0].message) ? "Unexpected noindex" : "Blocked from search", fix: "Remove, rebuild and verify live.",
    members: unique(list.map(memberOf)), routes: list[0].route ? [page] : [], findings: list.map((f) => f.id), known: list.filter((f) => f.tolerated).length, edits: null, owner: "site owner", examples: [list[0].message], evidenceDate: date, rerun: ["node scripts/check-seo.ts --rule " + list[0].rule, "node scripts/verify-live.mjs"],
  }));
}

const missingPages = (pub, date) => pub.missing.map((route) => ({
  id: taskId("missing", route), tier: 0, kind: "availability", unit: "publication", title: route, what: "Intended page is not in the build", fix: "Check whether it answers live, then restore it, record it as retired, or take it out of the config.",
  members: [`publication|${route}`], routes: [route], findings: [], known: 0, edits: null, owner: "site owner", examples: [], evidenceDate: date, rerun: ["node scripts/build.mjs", "make scorecard"],
}));

const lostAddresses = (pub, date) => pub.historical.map((route) => ({
  id: taskId("gone", route), tier: 1, kind: "lost-address", unit: "publication", title: route, what: "Published address is gone", fix: "Restore it, or redirect it in seo/retired-urls.json.",
  members: [`publication|${route}`], routes: [route], findings: [], known: 0, edits: 1, editsBasis: "one redirect or one page", owner: "site owner", examples: ["listed in seo/published-urls.txt"], evidenceDate: date, rerun: ["make scorecard"],
}));

function brokenLinks(gate, date) {
  const byTarget = new Map();
  for (const e of gate.graph.broken) byTarget.set(e.target, [...(byTarget.get(e.target) ?? []), e]);
  const loops = gate.graph.redirects.filter((r) => r.loop);
  for (const e of loops) byTarget.set(e.target, [...(byTarget.get(e.target) ?? []), e]);
  return [...byTarget].map(([target, edges]) => {
    const sources = unique(edges.map((e) => e.source)).sort(byText);
    const shared = sources.length > 1 && SHARED.includes(edges[0].region) && edges.every((e) => e.region === edges[0].region && e.element === edges[0].element);
    return {
      id: taskId("link", target), tier: 1, kind: "broken-link", unit: "graph.broken", title: target, what: `Broken from ${plural(sources.length, "page")}`, fix: shared ? `Update 1 ${edges[0].region === "nav" ? "navigation" : edges[0].region} target and recheck all ${sources.length}.` : `Update the link on ${plural(sources.length, "page")} and recheck.`,
      members: unique(edges.map(edgeKey)), routes: sources, findings: [], known: 0, edits: shared ? 1 : sources.length, editsBasis: shared ? `the same element in ${edges[0].region} on every page` : "one edit for each page that links", owner: shared ? "site template" : "page editor", examples: edges.slice(0, 3).map((e) => `${e.source} ${e.element}`), evidenceDate: date, rerun: ["node scripts/check-site.ts"],
    };
  });
}

const redirectChains = (gate, date) => gate.graph.redirects.filter((r) => !r.loop && !r.countedBy && r.hops > 1).map((r) => ({
  id: taskId("chain", r.source, r.target), tier: 2, kind: "redirect-chain", unit: "graph.redirects", title: r.target, what: `Takes ${r.hops} redirects`, fix: `Link to ${r.to} directly.`,
  members: [edgeKey(r)], routes: [r.source], findings: [], known: 0, edits: 1, editsBasis: "one link", owner: "page editor", examples: [`${r.source} ${r.element}`], evidenceDate: date, rerun: ["make scorecard"],
}));

function batches(gate, units, date) {
  const known = new Map(gate.units.map((u) => [u.id, u])), scored = new Map(units.map((u) => [u.id, u]));
  const groups = new Map();
  for (const f of gate.findings.filter((f) => f.severity === "error" && !f.blocker)) { const key = `${f.unit}\t${f.kind}`; groups.set(key, [...(groups.get(key) ?? []), f]); }
  return [...groups].map(([key, list]) => {
    const [id, kind] = key.split("\t"), unit = known.get(id), own = scored.get(id);
    const routes = unique(list.map((f) => f.route).filter(Boolean)).sort(byText), places = unique(list.map((f) => f.route ?? f.where));
    const tolerated = places.filter((p) => list.filter((f) => (f.route ?? f.where) === p).every((f) => f.tolerated)).length;
    const sources = unique(list.map((f) => f.source));
    const single = sources.length === 1 && sources[0];
    return {
      id: taskId("batch", id, kind), tier: unit?.tier || 2, kind: "batch", unit: id, title: id, what: own ? `${places.length}/${own.eligible.size} fail` : `${plural(places.length, "place")} fail${places.length === 1 ? "s" : ""}`, condition: unit?.condition ?? "the baseline matches what still fails", fix: kind,
      members: unique(list.map(memberOf)), routes, findings: list.map((f) => f.id), known: tolerated, edits: single ? 1 : null, editsBasis: single ? `every finding is in ${single}` : "no shared source is proved", owner: unit?.owner ?? "site owner", examples: list.slice(0, 3).map((f) => (f.message.startsWith(f.where) ? f.message : `${f.where}: ${f.message}`)), evidenceDate: date, rerun: [unit?.verify ?? "node scripts/check-seo.ts --prune-baseline"],
    };
  });
}

const externals = (gate, date) => gate.external.filter((x) => x.outcome === "violations").map((x) => ({
  id: taskId("external", x.name), tier: 2, kind: "external", unit: "external." + x.name, title: x.name, what: "Reports violations", fix: "Read its output and fix what it names.",
  members: [`external|${x.name}`], routes: [], findings: [], known: 0, edits: null, owner: "site owner", examples: x.tail.split("\n").filter(Boolean).slice(-3), evidenceDate: date, rerun: ["node scripts/check-seo.ts --with-ext"],
}));

const wrongFacts = (answers, date) => (answers?.facts ?? []).filter((f) => ["wrong", "outdated"].includes(f.truth.status)).map((f) => ({
  id: taskId("fact", f.span, f.truth.evidenceUrl), tier: 1, kind: "wrong-fact", unit: "answers.facts", title: JSON.stringify(f.span.slice(0, 60)), what: `An assistant states ${f.truth.status === "wrong" ? "a wrong" : "an outdated"} fact`, fix: f.correction,
  members: [`fact|${f.id}|${f.capture}`], routes: [], findings: [], known: 0, edits: null, owner: f.owner, examples: [f.capture, ...f.citations.map((c) => `${c.url} ${c.support}`)], evidenceDate: f.truth.date ?? date, rerun: ["Ask the same prompt again after the correction is live."],
}));

function lostPages({ shown, open, unread, unknown }, config, date) {
  const { verdict, signals } = shown.answer, alarm = verdict === "investigate-site", urls = open.length ? open : unread;
  if (!alarm && !urls.length) return [];
  const falling = Object.entries(signals).filter(([, signal]) => signal.status === "falling").map(([name]) => name);
  const what = open.length ? `${plural(open.length, "page")} left the index` : alarm ? `Falling past the limit: ${falling.join(", ")}` : `UNKNOWN, ${plural(unread.length, "followed page")} not read`;
  return [{
    id: taskId("index"), tier: 1, kind: "index-loss", unit: "search.index", title: "Google index", what, fix: alarm || open.length ? "Look for the cause in the order of INDEX-LOSS.md. Do not wait." : "Inspect them again with Search Console access. Raise search.inspect if the limit left them out.",
    members: open.map(indexMember), routes: unique(urls.map((url) => routeOf(url, config.origins)).filter(Boolean)), findings: [], known: 0, edits: null, owner: "site owner", examples: urls.slice(0, 3).map((url) => `${url} ${shown.read?.[url] ?? "not-read"}`), evidenceDate: date, rerun: ["make scorecard"], verdict, unknown,
  }];
}

export function exposureOf(routes, pages) {
  if (!pages?.rows || !routes.length) return null;
  const rows = unique(routes).map((r) => pages.rows[r]);
  const total = (p) => (pages.listed.includes(p) ? sum(rows.map((r) => r?.[p]?.clicks ?? 0)) : null);
  const current = total("current"), previous = total("previous");
  if (current === null && previous === null) return null;
  const seen = rows.filter((r) => r?.current || r?.previous).length;
  if (!seen) return null;
  return { clicks: Math.max(current ?? 0, previous ?? 0), current, previous, whole: seen === rows.length, coverage: `${pages.listed.join(" and ")} window, ${seen} of ${rows.length} pages have data` };
}

export function rank(tasks) {
  const ordered = [];
  for (const tier of [0, 1, 2]) {
    const own = tasks.filter((t) => t.tier === tier);
    const even = own.every((t) => t.exposure?.whole);
    own.sort((a, b) => Number(b.critical) - Number(a.critical) || (even ? (b.exposure?.clicks ?? 0) - (a.exposure?.clicks ?? 0) : 0) || b.routes.length - a.routes.length || byText(a.id, b.id));
    ordered.push(...own.map((t) => ({ ...t, exposureRanked: even && t.exposure !== null })));
  }
  return ordered;
}

export function buildTasks({ gate, units, pub, pages, answers, config, today, date, watch }) {
  const live = config.exceptions.filter((e) => e.expires >= today);
  const excepted = [], held = new Set(), allowed = (unit, route) => live.some((e) => e.unit === unit && e.route === route);
  const view = gate && { ...gate, findings: gate.findings.filter((f) => { const out = allowed(f.unit, f.route ?? f.where); if (out) { excepted.push(f.id); held.add(memberOf(f)); } return !out; }) };
  const all = [...(view ? [...blockers(view, date), ...missingPages(pub, date), ...lostAddresses(pub, date), ...brokenLinks(view, date), ...redirectChains(view, date), ...batches(view, units, date), ...externals(view, date)] : []), ...wrongFacts(answers, date), ...(watch ? lostPages(watch, config, date) : [])];
  const tasks = all.map((t) => ({ ...t, critical: t.routes.some((r) => config.routes.priority.includes(r)), exposure: exposureOf(t.routes, pages), gain: gate && t.findings.length ? gain(units, t.findings) : null }));
  return { tasks: rank(tasks), excepted, held, expired: config.exceptions.filter((e) => e.expires < today) };
}

export function settle(tasks, ledger, { gate, units, answers, today, held, watch }) {
  const open = new Set(tasks.flatMap((t) => t.members)), out = { closed: [], superseded: [], carried: [], excepted: [], ledger: {} };
  for (const t of tasks) {
    const old = ledger?.[t.id];
    out.ledger[t.id] = { title: `${t.title} ${t.what}`, tier: t.tier, openedAt: old?.openedAt ?? today, members: Object.fromEntries(t.members.map((m) => [m, old?.members[m] ?? today])) };
  }
  const built = new Set(gate?.routes.map((r) => r.route) ?? []), byId = new Map((gate?.units ?? []).map((u) => [u.id, u])), sound = new Map(units.map((u) => [u.id, u]));
  const verdict = (member) => {
    const [unit, a] = member.split("|");
    if (held.has(member)) return "excepted";
    if (urlIn(member)) return watch?.fateOf(urlIn(member)) ?? "carried";
    if (unit === "fact") return answers ? "superseded" : "carried";
    if (!gate) return "carried";
    if (unit === "link") return !built.has(a) ? "superseded" : "closed";
    if (unit === "publication") return built.has(a) || gate.publication.retired[a] ? "closed" : "superseded";
    if (unit === "external") return gate.external.find((x) => x.name === a)?.outcome === "pass" ? "closed" : "carried";
    if (unit === "baseline.stale") return "closed";
    const u = byId.get(unit);
    if (!u) return "superseded";
    if (u.crashes.length || sound.get(unit)?.reasons.length) return "carried";
    if (PAGE.test(a) && !built.has(a)) return "superseded";
    if (!a.startsWith("/") || u.predicate === null) return u.checked > 0 ? "closed" : "carried";
    return u.evaluated.some((i) => gate.routes[i].route === a) ? "closed" : "superseded";
  };
  for (const [id, old] of Object.entries(ledger ?? {})) for (const [member, since] of Object.entries(old.members)) {
    if (open.has(member)) continue;
    const to = verdict(member);
    out[to].push({ task: id, title: old.title, member, since });
    if (!["carried", "excepted"].includes(to)) continue;
    out.ledger[id] ??= { ...old, members: {} };
    out.ledger[id].members[member] = since;
  }
  return out;
}
