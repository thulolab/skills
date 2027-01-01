import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { openRegistry, sha, SKILL_SCRIPTS } from "./seo-registry.mjs";
import { importsOf } from "./shipped-imports.mjs";

const HOME = "verification/seo";
const git = (root, ...args) => spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
const digestOf = (path) => existsSync(path) ? sha(readFileSync(path)) : "missing";
export const registryFile = (area) => `${HOME}/registry/${area}.json`;
export const OUTCOMES = ["in sync", "updated"];

const withoutSync = ({ syncCommit, sourceDigest, review, covered = [], ...entry }) => ({ ...entry, covered: covered.map(({ confirmed, ...rest }) => rest) });

const filesOf = (root, entry) => {
  const registry = openRegistry(root), files = new Map();
  const add = (role, paths) => { for (const path of paths) if (!files.has(path)) files.set(path, role); };
  const covered = entry.covered.map(({ file }) => file);
  add("covered code", covered);
  add("code that covered code loads", covered.filter((file) => existsSync(join(root, file))).flatMap((file) => importsOf(root, file)).map((path) => relative(root, path)));
  add("the reader of the checker", (entry.shipped ?? []).filter((name) => name.endsWith(".py")).map((name) => join(SKILL_SCRIPTS, name)));
  add("the specification", registry.allSources(entry).map((path) => join(HOME, path)));
  add("the model", [...(entry.models ?? []), ...(entry.retired ?? [])].flatMap(({ spec, config }) => [join(HOME, spec), join(HOME, config)]));
  add("the broken variants", [join(HOME, entry.mutations)]);
  if (entry.correspondence) {
    const named = registry.has(entry.correspondence) ? registry.read(entry.correspondence).match(/[\w-]+\.(?:mjs|py)\b/g) ?? [] : [];
    add("the comparison", [entry.correspondence, ...new Set(named.map((name) => join("correspondence", name)).filter(registry.has))].map((path) => join(HOME, path)));
  }
  if (entry.kernel?.home) add("the generated checker", readdirSync(join(root, entry.kernel.home, entry.kernel.folder)).filter((name) => name.endsWith(".py")).map((name) => join(entry.kernel.home, entry.kernel.folder, name)));
  add("the proof tools", [join(HOME, "tools.lock.json")]);
  return files;
};

export const stateOf = (root, area) => {
  if (!existsSync(join(root, registryFile(area)))) return null;
  const entry = openRegistry(root).entryOf(area), files = new Map([[registryFile(area), { role: "the registry record", digest: sha(JSON.stringify(withoutSync(entry))) }]]);
  for (const [path, role] of filesOf(root, entry)) files.set(path, { role, digest: digestOf(join(root, path)) });
  return { files, digest: sha(JSON.stringify([...files].map(([path, { digest }]) => [path, digest]).sort(([a], [b]) => (a < b ? -1 : 1)))) };
};

export const changesBetween = (before, after) => {
  const listed = [];
  for (const [path, { role, digest }] of after.files) if (before.files.get(path)?.digest !== digest) listed.push({ path, role, how: digest === "missing" ? "is gone" : before.files.has(path) ? "changed" : "is new here" });
  for (const [path, { role }] of before.files) if (!after.files.has(path)) listed.push({ path, role, how: "no longer counts" });
  return listed;
};
export const told = (changes) => changes.map(({ path, role, how }) => `  ${path} ${how} (${role})`).join("\n");

const unpack = (root, commit) => {
  const dir = mkdtempSync(join(tmpdir(), "seo-sync-")), tree = join(dir, "tree");
  mkdirSync(tree);
  execFileSync("git", ["-C", root, "archive", "--output", join(dir, "tree.tar"), commit]);
  execFileSync("tar", ["-xf", join(dir, "tree.tar"), "-C", tree]);
  return { tree, drop: () => rmSync(dir, { recursive: true }) };
};

export const commitFault = (root, commit) => {
  if (git(root, "rev-parse", "--is-shallow-repository").stdout.trim() === "true") return "cannot be looked up, because this is a shallow clone. Fetch the whole history";
  if (git(root, "cat-file", "-e", `${commit}^{commit}`).status !== 0) return "does not exist. A rebase or a squash replaced it";
  if (git(root, "merge-base", "--is-ancestor", commit, "HEAD").status !== 0) return "is not in the history of this branch. A rebase or a squash replaced it";
  return null;
};

export const openHistory = (root) => {
  const trees = new Map();
  return {
    at: (commit, area) => {
      if (!trees.has(commit)) trees.set(commit, unpack(root, commit));
      return stateOf(trees.get(commit).tree, area);
    },
    close: () => { for (const { drop } of trees.values()) drop(); },
  };
};

const earlier = (root, { syncCommit, sourceDigest }, area) => {
  if (!syncCommit || !sourceDigest || commitFault(root, syncCommit)) return null;
  const history = openHistory(root);
  try { return history.at(syncCommit, area); } finally { history.close(); }
};

const named = (text, least) => (text ?? "").trim().split(/\s+/).filter(Boolean).length >= least;
const shrunk = (entry) => (entry.models ?? []).filter(({ config, states }) => states < (entry.review?.states?.[config] ?? 0)).map(({ config, states }) => `${config} explored ${entry.review.states[config]} states when it was reviewed and now ${states}`);

export const refresh = (root, area, { by, outcome, reason, "smaller-model": smaller }) => {
  const refuse = (message) => { throw new Error(`${area}: ${message}`); };
  if (!named(by, 1)) refuse("say who read the changes with --by");
  if (!OUTCOMES.includes(outcome)) refuse(`--outcome must be "${OUTCOMES.join('" or "')}". A bug or a blocked proof keeps its old record`);
  if (!named(reason, 4)) refuse("say with --reason what you read and why the proof still describes it, in four words or more");
  const entry = openRegistry(root).entryOf(area), now = stateOf(root, area), commit = git(root, "rev-parse", "HEAD").stdout.trim();
  const less = shrunk(entry);
  if (less.length && !named(smaller, 4)) refuse(`${less.join(", ")}. Give the reason with --smaller-model`);
  const { tree, drop } = unpack(root, commit);
  try {
    const committed = stateOf(tree, area);
    if (!committed) refuse("its registry record is not committed yet");
    if (committed.digest !== now.digest) refuse(`commit these first, so the record can name the commit that holds them:\n${told(changesBetween(committed, now))}`);
    const before = earlier(root, entry, area), changes = before ? changesBetween(before, now) : null;
    if (before && before.digest === entry.sourceDigest && !changes.length) return `${area}: already in sync with ${entry.syncCommit}, nothing was written`;
    console.log(changes ? `${area}: changed since ${entry.syncCommit}\n${told(changes)}` : `${area}: no usable earlier record, so nobody can list what changed since`);
    const rules = changes?.filter(({ role }) => ["the specification", "the model", "the broken variants", "the registry record"].includes(role)) ?? [];
    if (outcome === "in sync" && rules.length) refuse(`the verification itself changed, so the outcome is "updated":\n${told(rules)}`);
    const review = { by: by.trim(), on: new Date().toISOString().slice(0, 10), outcome, reason: reason.trim(), ...(entry.models ? { states: Object.fromEntries(entry.models.map(({ config, states }) => [config, states])) } : {}), ...(less.length ? { smallerModel: smaller.trim() } : {}) };
    const fresh = { ...entry, covered: entry.covered.map((item) => ({ ...item, confirmed: digestOf(join(tree, item.file)) })), syncCommit: commit, sourceDigest: now.digest, review };
    const text = JSON.stringify(fresh, null, 2) + "\n";
    writeFileSync(join(tree, registryFile(area)), text);
    if (existsSync(join(root, ".scratch/tools"))) { mkdirSync(join(tree, ".scratch"), { recursive: true }); symlinkSync(join(root, ".scratch/tools"), join(tree, ".scratch/tools")); }
    for (const args of [[area], ["mutate", area]]) {
      const command = `node scripts/prove-seo.mjs ${args.join(" ")}`, { status } = spawnSync(process.execPath, [join(tree, "scripts/prove-seo.mjs"), ...args], { cwd: tree, stdio: "inherit" });
      if (status !== 0) refuse(`${command} ${status === null ? "did not finish" : `exited ${status}`}, so the record stays as it was`);
    }
    if (stateOf(root, area).digest !== now.digest) refuse("the files changed while the proof ran, so the record stays as it was");
    writeFileSync(join(root, registryFile(area)), text);
    return `${area}: in sync with ${commit}. Commit ${registryFile(area)} on its own`;
  } finally {
    drop();
  }
};

export const syncFaults = (root, area, history) => {
  const entry = openRegistry(root).entryOf(area), again = `Read the changes, then run: node scripts/check-seo-drift.mjs refresh ${area}`;
  const { syncCommit, sourceDigest, review } = entry, faults = [];
  const say = (message) => faults.push(`${area}: ${message}`);
  for (const line of shrunk(entry)) say(`${line}. A smaller model needs a review that says why`);
  const gaps = [["syncCommit", /^[0-9a-f]{7,40}$/.test(syncCommit ?? "")], ["sourceDigest", /^[0-9a-f]{64}$/.test(sourceDigest ?? "")], ["review", named(review?.by, 1) && named(review?.reason, 4) && /^\d{4}-\d\d-\d\d$/.test(review?.on ?? "")]].filter(([, ok]) => !ok).map(([name]) => name);
  if (gaps.length) say(`its sync record has no usable ${gaps.join(", ")}, so the last result is UNKNOWN. ${again}`);
  else if (!OUTCOMES.includes(review.outcome)) say(`its last result is ${JSON.stringify(review.outcome)} and only "${OUTCOMES.join('" or "')}" passes`);
  const lost = syncCommit ? commitFault(root, syncCommit) : null, now = stateOf(root, area);
  if (lost) say(`its sync commit ${syncCommit} ${lost}. ${again}`);
  if (!sourceDigest) return faults;
  const then = syncCommit && !lost ? history.at(syncCommit, area) : null;
  if (then && then.digest !== sourceDigest) say(`its sourceDigest is not that of commit ${syncCommit}, so the record was edited by hand. ${again}`);
  if (now.digest !== sourceDigest) say(`changed since its last review and nobody confirmed the proof still describes it. ${again}${then ? `\n${told(changesBetween(then, now))}` : ""}`);
  return faults;
};
