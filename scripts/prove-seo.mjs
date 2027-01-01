import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const root = join(import.meta.dirname, "..");
const home = join(root, "verification/seo");
const scripts = join(root, "skills/growth/thulolab-seo/scripts");
const lock = JSON.parse(readFileSync(join(home, "tools.lock.json"), "utf8")).dafny;
const toolHome = join(root, ".scratch/tools", `dafny-${lock.version}`);
const dafny = join(toolHome, "dafny/dafny");
const hatches = /\bassume\b|\{:\s*(axiom|verify|extern|only)\b|@Axiom|@Verify|@Extern/;
const sha = (data) => createHash("sha256").update(data).digest("hex");
const die = (message) => {
  console.error(message);
  process.exit(1);
};
const run = (command, args, options = {}) => spawnSync(command, args, { encoding: "utf8", timeout: 300000, maxBuffer: 1 << 26, ...options });
const registry = (area) => JSON.parse(readFileSync(join(home, "registry", `${area}.json`), "utf8"));
const areas = () => readdirSync(join(home, "registry")).filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -5)).sort();

const setup = () => {
  const archive = lock.archives[`${process.platform}-${process.arch}`] ?? die(`no pinned Dafny for ${process.platform}-${process.arch}`);
  if (existsSync(dafny)) return console.log(`dafny ${lock.version} is already in ${toolHome}`);
  mkdirSync(toolHome, { recursive: true });
  const zip = join(toolHome, "dafny.zip");
  const url = lock.release.replace("/tag/", "/download/") + "/" + archive.file;
  const fetched = run("curl", ["-fsSL", "-o", zip, url]);
  if (fetched.status !== 0) die(`download failed: ${fetched.stderr}`);
  if (sha(readFileSync(zip)) !== archive.sha256) {
    rmSync(zip);
    die(`${archive.file} does not match the SHA-256 in tools.lock.json`);
  }
  const opened = run("unzip", ["-q", zip, "-d", toolHome]);
  if (opened.status !== 0) die(opened.stderr);
  console.log(`dafny ${lock.version} ready in ${toolHome}`);
};

const needDafny = () => {
  const answer = run(dafny, ["--version"]);
  if (answer.status !== 0 || !answer.stdout.startsWith(lock.version)) die(`Dafny ${lock.version} is missing. Run: node scripts/prove-seo.mjs setup`);
};

const sources = (entry) => [entry.policy, entry.checker, ...entry.proofs];

const verify = (base, entry) => run(dafny, ["verify", "--verification-time-limit", "30", ...sources(entry).map((path) => join(base, path))]);

const prove = (area) => {
  const entry = registry(area);
  const proofs = entry.proofs.map((path) => readFileSync(join(home, path), "utf8")).join("\n");
  for (const path of sources(entry)) {
    const hatch = readFileSync(join(home, path), "utf8").split("\n").findIndex((line) => hatches.test(line));
    if (hatch !== -1) die(`${path}:${hatch + 1} switches verification off`);
  }
  for (const property of entry.properties) for (const lemma of property.lemmas) if (!new RegExp(`lemma ${lemma}\\b`).test(proofs)) die(`${property.id} names the lemma ${lemma}, which no proof has`);
  for (const { file, confirmed } of entry.covered) if (sha(readFileSync(join(root, file))) !== confirmed) die(`${area}: ${file} changed since commit ${entry.syncCommit}. Reread it against the policy, then record its new SHA-256 and commit in the registry`);
  const answer = verify(home, entry);
  if (answer.status !== 0 || !/ verified, 0 errors\s*$/.test(answer.stdout.trim())) die(`${area}: proof failed or did not finish\n${answer.stdout}${answer.stderr}`);
  console.log(`${area}: ${answer.stdout.trim().split("\n").at(-1)}, ${entry.properties.length} properties`);
};

const plain = (text) => text.split("\n").filter((line) => line.trim() && !line.trim().startsWith("#")).join("\n") + "\n";

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);

const build = (area) => {
  const entry = registry(area);
  const dir = mkdtempSync(join(tmpdir(), "seo-kernel-"));
  try {
    const answer = run(dafny, ["translate", "py", join(home, entry.checker), "--include-runtime", "--output", join(dir, "kernel")]);
    if (answer.status !== 0) die(`${area}: translation failed\n${answer.stdout}${answer.stderr}`);
    const made = join(dir, "kernel-py");
    const files = {};
    for (const path of walk(made).filter((path) => path.endsWith(".py"))) {
      const name = path.slice(made.length + 1);
      if (name === "__main__.py") continue;
      const shared = name.startsWith("_dafny/") || name.startsWith("System_/");
      if (!shared && name !== "module_.py" && !entry.kernel.modules.includes(name)) die(`${area}: translation made ${name}, which the registry does not list`);
      files[join("assurance/kernel", shared ? "runtime" : entry.kernel.folder, name)] = plain(readFileSync(path, "utf8"));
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
  const ordered = Object.fromEntries(Object.entries(listed).sort(([a], [b]) => a < b ? -1 : 1));
  return {
    specification: { ...entry.specification, digest: sha(sources(entry).map((path) => sha(readFileSync(join(home, path)))).join("\n")) },
    policyDigest: sha(readFileSync(join(home, entry.policy))),
    checker: { version: entry.checkerVersion, digest: sha(JSON.stringify(ordered)), files: ordered },
    properties: entry.properties.map((property) => property.id),
  };
};

const expected = () => {
  const files = {};
  const kinds = {};
  for (const area of areas()) {
    const made = build(area);
    Object.assign(files, made.files);
    kinds[made.entry.kind] = manifestEntry(made.entry, made.files);
  }
  files["assurance/manifest.json"] = JSON.stringify({ schema: 1, kinds }, null, 2) + "\n";
  return files;
};

const generate = () => {
  for (const [name, text] of Object.entries(expected())) {
    mkdirSync(dirname(join(scripts, name)), { recursive: true });
    writeFileSync(join(scripts, name), text);
  }
  console.log("wrote the shipped kernel and manifest");
};

const same = () => {
  const files = expected();
  const stale = Object.entries(files).filter(([name, text]) => !existsSync(join(scripts, name)) || readFileSync(join(scripts, name), "utf8") !== text).map(([name]) => name);
  const kernel = join(scripts, "assurance/kernel");
  const extra = existsSync(kernel) ? walk(kernel).filter((path) => path.endsWith(".py")).map((path) => path.slice(scripts.length + 1)).filter((name) => !(name in files)) : [];
  if (stale.length || extra.length) die(`shipped checker differs from the proved source: ${[...stale, ...extra].join(", ")}. Run: node scripts/prove-seo.mjs generate`);
  console.log(`shipped checker matches the proved source, ${Object.keys(files).length} files`);
};

const failures = (output, base) => [...output.matchAll(/^(.+\.dfy)\((\d+),\d+\): Error:/gm)].map(([, path, line]) => {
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
      for (const folder of ["specifications", "proofs"]) cpSync(join(home, folder), join(dir, folder), { recursive: true });
      const path = join(dir, mutant.file);
      const text = readFileSync(path, "utf8");
      if (text.split(mutant.find).length !== 2) die(`${mutant.id}: the text to break must appear exactly once in ${mutant.file}`);
      writeFileSync(path, text.replace(mutant.find, () => mutant.replace));
      const answer = verify(dir, entry);
      const broken = failures(answer.stdout, dir);
      const caught = answer.status === 4 && broken.includes(mutant.caughtBy);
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
    all: () => { known.forEach(prove); same(); },
    mutations: () => known.forEach(mutate),
    mutate: () => chosen(area).forEach(mutate),
    generate: () => { known.forEach(prove); generate(); },
  }[command] ?? (known.includes(command) ? () => { prove(command); same(); } : null);
  if (!work) die(`usage: node scripts/prove-seo.mjs setup | all | mutations | generate | mutate <area> | <area>\nareas: ${known.join(", ")}`);
  needDafny();
  work();
}
