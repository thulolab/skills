import { metric } from "./contract.mjs";
import { ageInDays, byText, stable } from "./util.mjs";

const JUDGED = ["good", "ok", "bad"];
const newestFirst = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

const under = (url, prefix) => url === prefix || (url.startsWith(prefix) && (/[/?#]$/.test(prefix) || /[/?#]/.test(url[prefix.length])));

function covering(domain, ratings) {
  return ratings.filter((r) => (r.scope.domain ? r.scope.domain === domain.domain : r.scope.host ? domain.hosts.includes(r.scope.host) : domain.sources.some((s) => under(s, r.scope.source))));
}

function verdict(ratings, { now, expiry, fingerprint = null }) {
  const [last] = [...ratings].sort(newestFirst);
  if (ratings.some((r) => r.date === last.date && r.rating !== last.rating)) return { why: "two ratings of the same day disagree" };
  if (last.rating === "unrated") return { why: "reviewed and left unrated: " + last.reason };
  if (ageInDays(last.date, now) >= expiry) return { why: "the rating expired" };
  if (fingerprint && last.fingerprint && last.fingerprint !== fingerprint) return { why: "the evidence changed since the rating" };
  return { rating: last.rating };
}

function judge(domain, ratings, { shared, now, expiry }) {
  const own = covering(domain, ratings), onShared = shared(domain);
  const whole = own.filter((r) => r.scope.domain), tenants = own.filter((r) => !r.scope.domain);
  const usable = onShared ? [] : whole.length ? whole : domain.hosts.length === 1 ? tenants.filter((r) => r.scope.host) : [];
  const state = (status, why, rating = null) => ({ status, why, rating, last: [...usable].sort(newestFirst)[0]?.rating ?? null, tenants: tenants.map((r) => ({ scope: r.scope, rating: r.rating, date: r.date })) });
  if (usable.length) {
    const { rating, why } = verdict(usable, { now, expiry, fingerprint: domain.fingerprint });
    return rating ? state("rated", null, rating) : state("pending", why);
  }
  const settled = (url) => { const of = tenants.filter((r) => r.scope.source && under(url, r.scope.source)); return of.length > 0 && !!verdict(of, { now, expiry }).rating; };
  if (onShared && domain.sources.length && domain.sources.every(settled)) return state("tenant-rated", "every page seen on this shared host has its own rating");
  return state("pending", onShared && whole.length ? "a rating of a whole shared host counts for no tenant" : tenants.length ? "only a part of it has a rating" : "never rated");
}

export function analyzeLinks(rows, { config, now, prior }) {
  const shared = (d) => d.hosts.some((h) => config.links.sharedHosts.some((s) => h === s || (h.endsWith("." + s) && !d.domain.endsWith("." + s))));
  const providers = rows.providers.map((p) => {
    const domains = p.domains.map((d) => ({ ...d, ...judge(d, rows.ratings, { shared, now, expiry: config.freshness.ratings }), placement: placementOf(d, covering(d, rows.ratings)), owner: covering(d, rows.ratings).sort(newestFirst).find((r) => r.owner)?.owner ?? null }));
    const n = (rating) => domains.filter((d) => d.rating === rating).length;
    const reviewed = domains.filter((d) => JUDGED.includes(d.rating));
    const queue = domains.filter((d) => d.status === "pending").sort((a, b) => (b.targetCount ?? 0) - (a.targetCount ?? 0) || byText(a.domain, b.domain));
    const history = prior?.[p.provider] ?? null;
    const id = (d) => `links:${p.provider}:${d.domain}`;
    return {
      provider: p.provider, observedAt: p.observedAt, sampled: domains.length, reviewed: reviewed.length, good: n("good"), ok: n("ok"), bad: n("bad"), pending: queue.length, expired: queue.filter((d) => d.why === "the rating expired").length,
      tenantRated: domains.filter((d) => d.status === "tenant-rated").map((d) => d.domain), owners: [...new Set(domains.map((d) => d.owner).filter(Boolean))].sort(byText), owned: p.owned, unresolved: p.unresolved,
      quality: metric({ unit: "ratio", value: reviewed.length ? n("good") / reviewed.length : null, counts: { good: n("good"), ok: n("ok"), bad: n("bad") }, denominator: reviewed.length, coverage: domains.length ? reviewed.length / domains.length : null, evidence: reviewed.map(id), comparison: { value: null, reason: "a sample cannot show how the whole link profile changed" }, reason: reviewed.length ? null : "no domain has a current rating" }),
      queue: queue.map((d) => ({ domain: d.domain, targets: d.targetCount, why: d.why, last: d.last, fingerprint: d.fingerprint, hosts: d.hosts, sources: d.sources })), domains, changes: changesOf(domains, history, p.observedAt),
    };
  });
  return { providers };
}

function placementOf(domain, ratings) {
  const seen = [...new Set([...domain.placements, ...ratings.map((r) => r.placement).filter((x) => x !== "unknown")])];
  return seen.length === 0 ? "unknown" : seen.length === 1 ? seen[0] : "mixed";
}

function changesOf(domains, history, observedAt) {
  if (!history) return { firstSeen: [], returned: [], absent: [], transitions: [], reason: "this is the first sample from this provider" };
  if (history.observedAt >= observedAt) return { firstSeen: [], returned: [], absent: [], transitions: [], reason: "no newer sample since the last one" };
  const now = new Map(domains.map((d) => [d.domain, d]));
  const known = history.domains;
  return {
    firstSeen: domains.filter((d) => !known[d.domain]).map((d) => d.domain),
    returned: domains.filter((d) => known[d.domain] && !known[d.domain].present).map((d) => d.domain),
    absent: Object.keys(known).filter((d) => known[d].present && !now.has(d)).sort(byText),
    transitions: domains.filter((d) => known[d.domain] && stable(known[d.domain].rating) !== stable(d.rating)).map((d) => ({ domain: d.domain, from: known[d.domain].rating, to: d.rating, why: d.why })),
    reason: null,
  };
}

export function nextLinkHistory(result, prior) {
  const out = { ...(prior ?? {}) };
  for (const p of result.providers) {
    const old = out[p.provider];
    if (old && old.observedAt >= p.observedAt) continue;
    const domains = Object.fromEntries(Object.entries(old?.domains ?? {}).map(([k, v]) => [k, { ...v, present: false }]));
    for (const d of p.domains) domains[d.domain] = { firstSeen: domains[d.domain]?.firstSeen ?? p.observedAt, lastSeen: p.observedAt, present: true, rating: d.rating };
    out[p.provider] = { observedAt: p.observedAt, domains };
  }
  return out;
}
