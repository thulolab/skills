import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { unlistedImports } from "./shipped-imports.mjs";

const root = join(import.meta.dirname, "..");
const home = join(root, "verification/seo");
const scripts = join(root, "skills/growth/thulolab-seo/scripts");
const tools = JSON.parse(readFileSync(join(home, "tools.lock.json"), "utf8"));
const lock = tools.dafny;
const toolHome = join(root, ".scratch/tools", `dafny-${lock.version}`);
const dafny = join(toolHome, "dafny/dafny");
const tlcHome = join(root, ".scratch/tools", `tla-${tools.tlc.version}`);
const tlc = join(tlcHome, tools.tlc.file);
const hatches = /\bassume\b|\{:\s*(axiom|verify|extern|only)\b|@Axiom|@Verify|@Extern/;
const sha = (data) => createHash("sha256").update(data).digest("hex");
const die = (message) => {
  console.error(message);
  process.exit(1);
};
const run = (command, args, options = {}) => spawnSync(command, args, { encoding: "utf8", timeout: 300000, maxBuffer: 1 << 26, ...options });
const registry = (area) => JSON.parse(readFileSync(join(home, "registry", `${area}.json`), "utf8"));
const areas = () => readdirSync(join(home, "registry")).filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -5)).sort();

const fetchPinned = (url, to, digest) => {
  mkdirSync(dirname(to), { recursive: true });
  const fetched = run("curl", ["-fsSL", "-o", to, url]);
  if (fetched.status !== 0) die(`download failed: ${fetched.stderr}`);
  if (sha(readFileSync(to)) === digest) return;
  rmSync(to);
  die(`${url} does not match the SHA-256 in tools.lock.json`);
};

const setupTlc = () => {
  if (existsSync(tlc) && sha(readFileSync(tlc)) === tools.tlc.sha256) return console.log(`tlc ${tools.tlc.version} is already in ${tlcHome}`);
  fetchPinned(`${tools.tlc.release.replace("/tag/", "/download/")}/${tools.tlc.file}`, tlc, tools.tlc.sha256);
  console.log(`tlc ${tools.tlc.version} ready in ${tlcHome}`);
};

const setup = () => {
  setupTlc();
  const archive = lock.archives[`${process.platform}-${process.arch}`] ?? die(`no pinned Dafny for ${process.platform}-${process.arch}`);
  if (existsSync(dafny)) return console.log(`dafny ${lock.version} is already in ${toolHome}`);
  const zip = join(toolHome, "dafny.zip");
  fetchPinned(`${lock.release.replace("/tag/", "/download/")}/${archive.file}`, zip, archive.sha256);
  const opened = run("unzip", ["-q", zip, "-d", toolHome]);
  if (opened.status !== 0) die(opened.stderr);
  console.log(`dafny ${lock.version} ready in ${toolHome}`);
};

const needDafny = () => {
  const answer = run(dafny, ["--version"]);
  if (answer.status !== 0 || !answer.stdout.startsWith(lock.version) || !existsSync(tlc)) die("The pinned Dafny or TLC is missing. Run: node scripts/prove-seo.mjs setup");
  if (run("java", ["-version"]).status !== 0) die("TLC needs Java 21 on the path");
};

const sources = (entry) => [entry.policy, ...(entry.support ?? []), entry.checker, ...entry.proofs].filter(Boolean);
const reused = (entry) => (entry.kernel?.reuses ?? []).map(registry);
const withoutImports = (text) => text.split("\n").filter((line) => !line.startsWith("import ")).join("\n");
const built = new Map();

const explore = (base, model) => {
  const spec = join(base, model.spec), meta = mkdtempSync(join(tmpdir(), "seo-tlc-"));
  try {
    return run("java", ["-XX:+UseParallelGC", "-cp", tlc, "tlc2.TLC", "-noGenerateSpecTE", "-workers", "auto", "-deadlock", "-metadir", meta, "-config", join(base, model.config), spec], { cwd: dirname(spec) });
  } finally {
    rmSync(meta, { recursive: true });
  }
};

const checkModel = (area, model) => {
  const config = readFileSync(join(home, model.config), "utf8").split(/\s+/);
  for (const rule of model.rules) if (!config.includes(rule)) die(`${area}: ${model.config} does not check ${rule}`);
  const answer = explore(home, model), states = Number(answer.stdout.match(/, (\d+) distinct states found, 0 states left/)?.[1]);
  if (answer.status !== 0 || !answer.stdout.includes("No error has been found")) die(`${area}: model failed or did not finish\n${answer.stdout.slice(-6000)}${answer.stderr}`);
  if (states !== model.states) die(`${area}: the model reached ${states} states and the registry says ${model.states}. Say why the bounds changed, then record the new number`);
  console.log(`${area}: ${states} states explored, ${model.rules.length} rules hold in every one`);
};

const brokenRules = (base, model, output) => {
  const named = [...output.matchAll(/Invariant (\w+) is violated/g)].map(([, rule]) => rule);
  const [, listed = ""] = readFileSync(join(base, model.config), "utf8").split("PROPERTIES");
  const promises = listed.trim().split(/\s+/).filter(Boolean);
  if (/Temporal propert\w+ .*violated/.test(output)) named.push(...(promises.length === 1 ? promises : promises.filter((name) => output.includes(`property ${name} `))));
  return named;
};

const checkRetired = (area, model) => {
  const answer = explore(home, model);
  if (answer.status !== 12 || !brokenRules(home, model, answer.stdout).includes(model.breaks)) die(`${area}: ${model.spec} should break ${model.breaks} and did not\n${answer.stdout.slice(-3000)}${answer.stderr}`);
  console.log(`${area}: the retired design in ${model.spec} still breaks ${model.breaks}`);
};

const unlisted = (entry) => sources(entry).flatMap((path) => [...readFileSync(join(home, path), "utf8").matchAll(/^include "(.+)"$/gm)].map(([, name]) => join(dirname(path), name))).find((path) => ![entry, ...reused(entry)].flatMap(sources).includes(path));
const base = (entry) => entry.kernel.home ? join(root, entry.kernel.home) : scripts;

const verify = (base, entry, only = []) => run(dafny, ["verify", "--verification-time-limit", "30", ...only, ...sources(entry).map((path) => join(base, path))]);

const prove = (area) => {
  const entry = registry(area);
  const proofs = entry.proofs.map((path) => readFileSync(join(home, path), "utf8")).join("\n");
  const missing = unlisted(entry);
  if (missing) die(`${area}: ${missing} is included and not listed in the registry, so nobody checks it`);
  for (const path of sources(entry)) {
    const hatch = readFileSync(join(home, path), "utf8").split("\n").findIndex((line) => hatches.test(line));
    if (hatch !== -1) die(`${path}:${hatch + 1} switches verification off`);
  }
  for (const property of entry.properties) for (const lemma of property.lemmas ?? []) if (!new RegExp(`lemma ${lemma}\\b`).test(proofs)) die(`${property.id} names the lemma ${lemma}, which no proof has`);
  const ruled = new Set((entry.models ?? []).flatMap((model) => model.rules));
  for (const property of entry.properties) {
    if (!property.lemmas?.length && !property.rules?.length) die(`${property.id} has neither a lemma nor a model rule`);
    for (const rule of property.rules ?? []) if (!ruled.has(rule)) die(`${property.id} names the rule ${rule}, which no model checks`);
  }
  for (const { file, confirmed } of entry.covered) if (sha(readFileSync(join(root, file))) !== confirmed) die(`${area}: ${file} changed since commit ${entry.syncCommit}. Reread it against the policy, then record its new SHA-256 and commit in the registry`);
  if (!sources(entry).length && !entry.models?.length) die(`${area}: the registry names neither a proof nor a model`);
  if (sources(entry).length) {
    const answer = verify(home, entry);
    if (answer.status !== 0 || !/ verified, 0 errors\s*$/.test(answer.stdout.trim())) die(`${area}: proof failed or did not finish\n${answer.stdout}${answer.stderr}`);
    console.log(`${area}: ${answer.stdout.trim().split("\n").at(-1)}, ${entry.properties.length} properties`);
  }
  for (const model of entry.models ?? []) checkModel(area, model);
  for (const model of entry.retired ?? []) checkRetired(area, model);
};

const plain = (text) => text.split("\n").filter((line) => line.trim() && !line.trim().startsWith("#")).join("\n") + "\n";

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);

const translate = (area, source, dir) => {
  const answer = run(dafny, ["translate", "py", join(home, source), "--include-runtime", "--output", join(dir, "kernel")]);
  if (answer.status !== 0) die(`${area}: translation failed\n${answer.stdout}${answer.stderr}`);
  return join(dir, "kernel-py");
};

const correspond = (area) => {
  const entry = registry(area);
  if (!entry.correspondence) return;
  const dir = mkdtempSync(join(tmpdir(), "seo-compare-"));
  try {
    const answer = run(process.execPath, [join(home, entry.correspondence), translate(area, entry.compared ?? entry.policy, dir)]);
    if (answer.status !== 0) die(`${area}: the code and the proved rule disagree\n${answer.stdout}${answer.stderr}`);
    console.log(`${area}: ${answer.stdout.trim()}`);
  } finally {
    rmSync(dir, { recursive: true });
  }
};

const build = (area) => {
  if (!built.has(area)) built.set(area, translateKernel(area));
  return built.get(area);
};

const translateKernel = (area) => {
  const entry = registry(area);
  const lent = Object.assign({}, ...(entry.kernel.reuses ?? []).map((name) => build(name).files));
  const dir = mkdtempSync(join(tmpdir(), "seo-kernel-"));
  try {
    const made = translate(area, entry.checker, dir);
    const files = {};
    for (const path of walk(made).filter((path) => path.endsWith(".py"))) {
      const name = path.slice(made.length + 1);
      if (name === "__main__.py") continue;
      const shared = name.startsWith("_dafny/") || name.startsWith("System_/");
      const text = plain(readFileSync(path, "utf8"));
      const lender = reused(entry).find(({ kernel }) => kernel.modules.includes(name));
      if (lender) {
        const place = join("assurance/kernel", lender.kernel.folder, name);
        if (withoutImports(text) !== withoutImports(lent[place])) die(`${area}: translates ${name} differently from the area that owns it`);
        files[place] = lent[place];
        continue;
      }
      if (!shared && name !== "module_.py" && !entry.kernel.modules.includes(name)) die(`${area}: translation made ${name}, which the registry does not list`);
      if (shared && entry.kernel.home) continue;
      files[join(entry.kernel.home ? "" : "assurance/kernel", shared ? "runtime" : entry.kernel.folder, name)] = text;
    }
    return { entry, files };
  } finally {
    rmSync(dir, { recursive: true });
  }
};

const manifestEntry = (entry, files) => {
  const listed = {};
  for (const [name, text] of Object.entries(files)) listed[name] = sha(text);
  for (const name of entry.shipped) listed[name] = sha(readFileSync(join(scripts, name)));
  const loose = unlistedImports(scripts, entry.shipped, Object.keys(listed));
  if (loose.length) die(`${entry.kind}: ${loose.join(", ")}, and the registry does not list it under shipped`);
  const ordered = Object.fromEntries(Object.entries(listed).sort(([a], [b]) => a < b ? -1 : 1));
  return {
    specification: { ...entry.specification, digest: sha([...sources(entry), ...reused(entry).flatMap(sources)].map((path) => sha(readFileSync(join(home, path)))).join("\n")) },
    policyDigest: sha(readFileSync(join(home, entry.policy))),
    checker: { version: entry.checkerVersion, digest: sha(JSON.stringify(ordered)), files: ordered },
    properties: entry.properties.map((property) => property.id),
  };
};

const manifests = join(scripts, "assurance/manifest");

const expected = () => {
  const files = {};
  for (const area of areas().filter((name) => registry(name).kernel)) {
    const made = build(area);
    for (const [name, text] of Object.entries(made.files)) if ((files[join(base(made.entry), name)] ?? text) !== text) die(`${area}: translates ${name} differently from an earlier area`);
    for (const [name, text] of Object.entries(made.files)) files[join(base(made.entry), name)] = text;
    if (made.entry.kind) files[join(manifests, `${made.entry.kind.replace(/^seo\./, "")}.json`)] = JSON.stringify({ schema: 2, kind: made.entry.kind, ...manifestEntry(made.entry, made.files) }, null, 2) + "\n";
  }
  return files;
};

const generate = () => {
  for (const [name, text] of Object.entries(expected())) {
    mkdirSync(dirname(name), { recursive: true });
    writeFileSync(name, text);
  }
  console.log("wrote the generated checkers and their manifests");
};

const same = () => {
  const files = expected();
  const stale = Object.entries(files).filter(([name, text]) => !existsSync(name) || readFileSync(name, "utf8") !== text).map(([name]) => name);
  const kernels = [join(scripts, "assurance/kernel"), ...areas().map(registry).filter((entry) => entry.kernel?.home).map((entry) => join(base(entry), entry.kernel.folder))];
  const extra = [...kernels.filter(existsSync).flatMap(walk).filter((path) => path.endsWith(".py")), ...(existsSync(manifests) ? walk(manifests) : []), join(scripts, "assurance/manifest.json")].filter((path) => existsSync(path) && !(path in files));
  if (stale.length || extra.length) die(`shipped checker differs from the proved source: ${[...stale, ...extra].map((path) => path.slice(root.length + 1)).join(", ")}. Run: node scripts/prove-seo.mjs generate`);
  console.log(`shipped checker matches the proved source, ${Object.keys(files).length} files`);
};

const failures = (output, base) => [...output.matchAll(/^(.+\.dfy)\((\d+),\d+\): Error: (?!Verification of .* timed out)/gm)].map(([, path, line]) => {
  const file = path.startsWith("/") ? path : join(root, path);
  const above = readFileSync(existsSync(file) ? file : join(base, path), "utf8").split("\n").slice(0, Number(line)).reverse();
  return above.map((text) => text.match(/^\s*(?:ghost )?(?:lemma|method|function|predicate) (\w+)/)?.[1]).find(Boolean);
});

const mutate = (area) => {
  const entry = registry(area);
  const missed = [];
  const mutants = JSON.parse(readFileSync(join(home, entry.mutations), "utf8"));
  for (const mutant of mutants) {
    const dir = mkdtempSync(join(tmpdir(), "seo-mutant-"));
    try {
      for (const folder of ["specifications", "proofs", "models"]) cpSync(join(home, folder), join(dir, folder), { recursive: true });
      const path = join(dir, mutant.file);
      const text = readFileSync(path, "utf8");
      if (text.split(mutant.find).length !== 2) die(`${mutant.id}: the text to break must appear exactly once in ${mutant.file}`);
      writeFileSync(path, text.replace(mutant.find, () => mutant.replace));
      const model = entry.models?.find(({ spec }) => spec === mutant.file);
      const answer = model ? explore(dir, model) : verify(dir, entry, ["--filter-symbol", mutant.caughtBy]);
      const broken = model ? brokenRules(dir, model, answer.stdout) : failures(answer.stdout, dir);
      const caught = (model ? [12, 13] : [4]).includes(answer.status) && broken.includes(mutant.caughtBy);
      console.log(`${caught ? "caught" : "MISSED"} ${mutant.id}: ${[...new Set(broken)].join(", ") || `exit ${answer.status}`}`);
      if (!caught) missed.push(mutant.id);
    } finally {
      rmSync(dir, { recursive: true });
    }
  }
  if (!mutants.length || missed.length) die(`${area}: ${missed.length || "no"} mutants ${missed.length ? "escaped" : "listed"}`);
  console.log(`${area}: ${mutants.length} broken variants, all caught`);
};

const [command, area] = process.argv.slice(2);
if (command === "setup") setup();
else {
  const known = areas();
  const chosen = (name) => known.includes(name) ? [name] : die(`unknown area ${name}, expected one of ${known.join(", ")}`);
  const work = {
    all: () => { known.forEach(prove); same(); known.forEach(correspond); },
    correspondence: () => known.forEach(correspond),
    mutations: () => known.forEach(mutate),
    mutate: () => chosen(area).forEach(mutate),
    generate: () => { known.forEach(prove); generate(); },
  }[command] ?? (known.includes(command) ? () => { prove(command); same(); correspond(command); } : null);
  if (!work) die(`usage: node scripts/prove-seo.mjs setup | all | mutations | correspondence | generate | mutate <area> | <area>\nareas: ${known.join(", ")}`);
  needDafny();
  work();
}
