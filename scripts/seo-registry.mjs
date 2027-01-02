import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

export const SKILL_SCRIPTS = "skills/growth/thulolab-seo/scripts";
const SWITCHED_OFF = /\bassume\b|\{:\s*(axiom|verify|extern|only)\b|@Axiom|@Verify|@Extern/;
export const sha = (data) => createHash("sha256").update(data).digest("hex");

export const checkingOnly = (config, rule) => {
  const at = config.search(/^(?:INVARIANTS|PROPERTIES)$/m), list = (name) => config.match(new RegExp(`^${name}\\n((?:  .+\\n?)+)`, "m"))?.[1].trim().split(/\s+/) ?? [];
  const kind = ["INVARIANTS", "PROPERTIES"].find((name) => list(name).includes(rule));
  if (!kind) throw new Error(`no model checks the rule ${rule}`);
  return `${config.slice(0, at)}${kind}\n  ${rule}\n`;
};

export const openRegistry = (root) => {
  const home = join(root, "verification/seo");
  const read = (path) => readFileSync(join(home, path), "utf8");
  const entryOf = (area) => JSON.parse(read(`registry/${area}.json`));
  const areas = () => readdirSync(join(home, "registry")).filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -5)).sort();
  const sources = (entry) => [entry.policy, ...(entry.support ?? []), entry.checker, ...entry.proofs].filter(Boolean);
  const reused = (entry) => (entry.kernel?.reuses ?? []).map(entryOf);
  const allSources = (entry) => [entry, ...reused(entry)].flatMap(sources);
  const specificationDigest = (entry) => sha(allSources(entry).map((path) => sha(readFileSync(join(home, path)))).join("\n"));
  const mutantsOf = (entry) => JSON.parse(read(entry.mutations));

  const proofFaults = (area, entry) => {
    const faults = [], listed = allSources(entry);
    const included = sources(entry).flatMap((path) => [...read(path).matchAll(/^include "(.+)"$/gm)].map(([, name]) => join(dirname(path), name)));
    for (const path of new Set(included)) if (!listed.includes(path)) faults.push(`${area}: ${path} is included and not listed in the registry, so nobody checks it`);
    for (const path of sources(entry)) read(path).split("\n").forEach((line, index) => { if (SWITCHED_OFF.test(line)) faults.push(`${path}:${index + 1} switches verification off`); });
    const proofs = entry.proofs.map(read).join("\n"), ruled = new Set((entry.models ?? []).flatMap((model) => model.rules));
    for (const { id, lemmas = [], rules = [] } of entry.properties) {
      if (!lemmas.length && !rules.length) faults.push(`${id} has neither a lemma nor a model rule`);
      for (const lemma of lemmas) if (!new RegExp(`lemma ${lemma}\\b`).test(proofs)) faults.push(`${id} names the lemma ${lemma}, which no proof has`);
      for (const rule of rules) if (!ruled.has(rule)) faults.push(`${id} names the rule ${rule}, which no model checks`);
    }
    for (const model of entry.models ?? []) {
      const checked = read(model.config).split(/\s+/);
      for (const rule of model.rules) if (!checked.includes(rule)) faults.push(`${area}: ${model.config} does not check ${rule}`);
    }
    if (!sources(entry).length && !entry.models?.length) faults.push(`${area}: the registry names neither a proof nor a model`);
    return faults;
  };

  const calledFrom = (entry, names) => {
    const bodies = new Map();
    for (const path of entry.proofs) {
      let name = null;
      for (const line of read(path).split("\n")) {
        name = line.match(/^\s*(?:ghost )?(?:lemma|method|function|predicate) (?:\{[^}]*\} )?(\w+)/)?.[1] ?? name;
        if (name) bodies.set(name, (bodies.get(name) ?? "") + line + "\n");
      }
    }
    const seen = new Set(), waiting = [...names];
    while (waiting.length) {
      const name = waiting.pop();
      if (seen.has(name)) continue;
      seen.add(name);
      waiting.push(...new Set((bodies.get(name) ?? "").match(/\w+/g)?.filter((word) => bodies.has(word))));
    }
    return seen;
  };
  const breaks = (entry, { lemmas = [], rules = [] }, mutant) => rules.includes(mutant.caughtBy) || calledFrom(entry, lemmas).has(mutant.caughtBy);

  return { root, home, read, areas, entryOf, sources, reused, allSources, specificationDigest, mutantsOf, proofFaults, breaks, has: (path) => existsSync(join(home, path)) };
};
