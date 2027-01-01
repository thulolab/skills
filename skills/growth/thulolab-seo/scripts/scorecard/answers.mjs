import { metric, POLICY } from "./contract.mjs";
import { stable } from "./util.mjs";

export const MEASURES = ["retrieved", "cited", "named", "recommended"];
const SETTINGS = ["surface", "locale", "signedIn", "context", "method"];
const observable = (value) => value === "yes" || value === "no";

function tally(prompts, primary, measure) {
  const seen = prompts.map((id) => primary.get(id)).filter((c) => c && observable(c[measure]));
  const yes = seen.filter((c) => c[measure] === "yes");
  return metric({ unit: "ratio", value: seen.length ? yes.length / seen.length : null, counts: { yes: yes.length, observable: seen.length, unknown: prompts.length - seen.length, planned: prompts.length }, denominator: seen.length, coverage: prompts.length ? seen.length / prompts.length : null, evidence: seen.map((c) => c.id), reason: seen.length ? null : "no primary answer could be judged" });
}
const allOf = (prompts, primary) => Object.fromEntries(MEASURES.map((m) => [m, tally(prompts, primary, m)]));

function splits(prompts, primary, byId) {
  const by = (label, of) => {
    const groups = new Map();
    for (const id of prompts) for (const value of of(byId.get(id), id)) groups.set(value, [...(groups.get(value) ?? []), id]);
    return [label, Object.fromEntries([...groups].sort().map(([value, ids]) => [value, allOf(ids, primary)]))];
  };
  const one = (key) => (p) => (p[key] ? [p[key]] : []);
  return Object.fromEntries([by("intent", one("words")), by("type", one("type")), by("language", one("lang")), by("topic", one("topic")), by("competitor", (p, id) => primary.get(id)?.competitors ?? [])]);
}

function agreement(captures, primary) {
  return Object.fromEntries(MEASURES.map((m) => {
    const pairs = captures.filter((c) => c.sample > 1).map((c) => [c, primary.get(c.prompt)]).filter(([c, p]) => p && observable(c[m]) && observable(p[m]));
    return [m, { agree: pairs.filter(([c, p]) => c[m] === p[m]).length, pairs: pairs.length }];
  }));
}

const settingsOf = (rows, engine, policy) => Object.fromEntries([...SETTINGS, ...(policy > 2 ? [] : ["model"])].map((k) => [k, rows.engines[engine]?.[k] ?? null]));
const primaries = (rows, engine) => new Map(rows.captures.filter((c) => c.engine === engine && c.sample === 1 && c.context === "fresh").map((c) => [c.prompt, c]));

const modelsOf = (captures) => [...new Set(captures.map((c) => c.model || null))].sort();
const shownBy = (rows, engine) => modelsOf(rows.captures.filter((c) => c.engine === engine));
const spoken = (models) => models.map((model) => model ?? "one nobody recorded").join(" and ");
const nameOf = (models) => (models.length && models.every(Boolean) ? models.join(" and ") : null);

export function compareAudits(now, then, engine, policy = POLICY.answers) {
  const refuse = (why) => ({ reason: why });
  if (!then) return refuse("no earlier audit is stored");
  if (then.audit === now.audit) return refuse("this is the audit already stored");
  if (now.panel !== then.panel) return refuse("the prompts or the wrapper changed");
  if (!then.engines[engine]) return refuse("the engine was not in the earlier audit");
  if (stable(settingsOf(now, engine, policy)) !== stable(settingsOf(then, engine, policy))) return refuse("the collection settings changed");
  const a = primaries(then, engine), b = primaries(now, engine), before = policy > 2 ? shownBy(then, engine) : modelsOf([...a.values()]), after = policy > 2 ? shownBy(now, engine) : modelsOf([...b.values()]), was = nameOf(before), is = nameOf(after);
  if (policy > 2 && stable(before) !== stable(after)) return refuse(`the model changed from ${spoken(before)} to ${spoken(after)}`);
  if (policy > 1 && was && is && was !== is) return refuse(`the model changed from ${was} to ${is}`);
  const ids = now.prompts.map((p) => p.id).filter((id) => id.startsWith("p"));
  return {
    reason: null, since: then.audit, ...(policy > 1 ? { model: was && is ? is : null } : {}), measures: Object.fromEntries(MEASURES.map((m) => {
      const joint = ids.filter((id) => observable(a.get(id)?.[m]) && observable(b.get(id)?.[m]));
      const moved = (from, to) => joint.filter((id) => a.get(id)[m] === from && b.get(id)[m] === to);
      const gained = moved("no", "yes"), lost = moved("yes", "no");
      return [m, { joint: joint.length, planned: ids.length, earlier: joint.filter((id) => a.get(id)[m] === "yes").length, later: joint.filter((id) => b.get(id)[m] === "yes").length, gained, lost, unchanged: joint.length - gained.length - lost.length, change: joint.length ? (100 * (gained.length - lost.length)) / joint.length : null, coverage: ids.length ? joint.length / ids.length : null }];
    })),
  };
}

export function analyzeAnswers(rows, prior, policy = POLICY.answers) {
  const byId = new Map(rows.prompts.map((p) => [p.id, p]));
  const ids = [...byId.keys()], plain = ids.filter((id) => id.startsWith("p")), branded = ids.filter((id) => id.startsWith("b"));
  const lostBuyers = [];
  const engines = Object.keys(rows.engines).map((engine) => {
    const own = rows.captures.filter((c) => c.engine === engine), primary = primaries(rows, engine);
    for (const prompt of rows.buyers) {
      const c = primary.get(prompt);
      if (c?.recommended !== "no") continue;
      const fits = (x) => (x.prompts ?? [x.prompt]).includes(prompt) && (!x.engine || x.engine === engine);
      const fix = rows.fixes.find(fits), excuse = rows.excuses.find(fits);
      lostBuyers.push({ engine, prompt, text: byId.get(prompt).prompt, loss: c.loss, capture: c.id, fix: fix ? { id: fix.id, type: fix.type, action: fix.action, owner: fix.owner, ship: fix.ship, recheck: fix.recheck, evidence: fix.evidence, confirmed: !!fix.confirmed, route: /apps\.apple\.com|play\.google\.com/.test(fix.target ?? "") ? "thulolab-aso" : null } : null, reason: excuse?.reason ?? null });
    }
    return {
      engine, settings: rows.engines[engine], captured: own.length, outside: own.filter((c) => c.context !== "fresh").map((c) => ({ capture: c.id, context: c.context })), incompleteTraces: own.filter((c) => !c.traceComplete).length,
      unbranded: allOf(plain, primary), branded: allOf(branded, primary), splits: splits(plain, primary, byId), agreement: agreement(own.filter((c) => c.context === "fresh" && c.prompt.startsWith("p")), primary), comparison: compareAudits(rows, prior, engine, policy),
    };
  });
  return { audit: rows.audit, prompts: { unbranded: plain.length, branded: branded.length, buyers: rows.buyers.length }, reviewer: rows.reviewer, engines, samples: rows.captures.map(({ id, engine, prompt, sample, retrieved, cited, named, recommended, file }) => ({ id, engine, prompt, sample, retrieved, cited, named, recommended, file })), lostBuyers, facts: rows.facts, conflicts: rows.conflicts, missing: rows.missing };
}
