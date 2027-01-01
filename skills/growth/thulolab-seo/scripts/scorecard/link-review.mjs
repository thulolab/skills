import { InvalidData, stable } from "./util.mjs";

const blank = (domain, fingerprint) => ({ scope: { domain }, rating: "", placement: "unknown", reason: "", evidenceUrl: "", reviewer: "", date: "", fingerprint });
const typed = ({ rating }) => stable({ ...rating, fingerprint: null }) !== stable(blank(rating.scope?.domain, null));
const keyOf = ({ provider, rating }) => `${provider}\n${rating.scope?.domain}`;

export function linkReview(report, before, ratings) {
  const earlier = before === null ? [] : [before.kept ?? [], before.queue].flat();
  if (earlier.some((entry) => !entry?.rating || typeof entry.rating !== "object")) throw new InvalidData("link-review.json must hold a queue whose entries each have a rating");
  const copied = ({ rating }) => ratings.some((r) => r.scope.domain === rating.scope?.domain && r.rating === rating.rating && r.date === rating.date);
  const saved = new Map(earlier.filter((entry) => typed(entry) && !copied(entry)).map((entry) => [keyOf(entry), entry]));
  const queue = report.links.providers.flatMap((p) => p.queue.map((q) => {
    const fresh = { provider: p.provider, why: q.why, targets: q.targets, hosts: q.hosts, sources: q.sources, rating: blank(q.domain, q.fingerprint) }, old = saved.get(keyOf(fresh));
    if (!old) return fresh;
    saved.delete(keyOf(fresh));
    return { ...fresh, why: old.rating.fingerprint === q.fingerprint ? q.why : `${q.why}. The evidence changed after this rating was typed`, rating: old.rating };
  }));
  return { version: 1, run: report.run, queue, ...(saved.size ? { kept: [...saved.values()] } : {}) };
}
