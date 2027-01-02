import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, relative, extname, basename } from "node:path";

const root = process.cwd();
const skippedDirs = new Set([".git", ".scratch", "node_modules", ".build"]);
const fixturePattern = /\/tests\/(cases|expected)\//;
const byteLimit = 20000;
const descriptionLimit = 400;
const dashPattern = /[\u2013\u2014]/;
const conflictPattern = /^(?:<{7}|\|{7}|>{7}) /m;
const scriptExtensions = new Set([".sh", ".py", ".mjs", ".js", ".ts", ".yml", ".yaml", ".swift", ""]);
const failures = [];

const fail = (file, message) => failures.push(`${relative(root, file)}: ${message}`);

const walk = (dir) =>
  readdirSync(dir).flatMap((entry) => {
    if (skippedDirs.has(entry)) return [];
    if (dir === join(root, ".claude", "worktrees") && existsSync(join(dir, entry, ".git"))) return [];
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const isScript = (file) => {
  const inCodeFolder = /\/(scripts|rules|hooks|tests|\.github)\//.test(file) || file.includes("/assets/");
  return inCodeFolder && scriptExtensions.has(extname(file)) && !file.endsWith(".md");
};

const commentLine = (line, index, ext, file) => {
  const trimmed = line.trim();
  if (index === 0 && trimmed.startsWith("#!")) return false;
  if (index === 0 && basename(file) === "Package.swift" && /^\/\/\s*swift-tools-version/.test(trimmed)) return false;
  if ([".sh", ".py", ".yml", ".yaml", ""].includes(ext)) return trimmed.startsWith("#");
  return trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*");
};

const parseFrontmatter = (text) => {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  return Object.fromEntries(
    match[1].split("\n").filter(Boolean).map((line) => {
      const at = line.indexOf(":");
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    })
  );
};

const files = walk(root);

for (const file of files) {
  const size = statSync(file).size;
  if (size >= byteLimit) fail(file, `${size} bytes, the limit is ${byteLimit}. Split it by concern.`);
  const binary = /\.(png|jpg|jpeg|heic|gif|mp3|wav|m4a|caf|pdf|zip)$/i.test(file);
  if (binary) continue;
  if (fixturePattern.test(file)) continue;
  const text = readFileSync(file, "utf8");
  if (conflictPattern.test(text)) fail(file, "holds a merge conflict that nobody settled");
  if (dashPattern.test(text)) fail(file, "contains an em or en dash. Use a comma, colon, or a new sentence.");
  if (isScript(file)) {
    const ext = extname(file);
    text.split("\n").forEach((line, index) => {
      if (commentLine(line, index, ext, file)) fail(file, `line ${index + 1} is a comment. Say it with names, or move it to the skill's .md.`);
    });
  }
}

const skillFiles = files.filter((file) => basename(file) === "SKILL.md" && file.includes("/skills/"));
const names = [];
const typedByOwner = new Set();

for (const file of skillFiles) {
  const folder = basename(dirname(file));
  const text = readFileSync(file, "utf8");
  const meta = parseFrontmatter(text);
  if (!meta) { fail(file, "missing frontmatter"); continue; }
  if (meta.name !== folder) fail(file, `name "${meta.name}" must equal folder "${folder}"`);
  if (!folder.startsWith("thulolab")) fail(file, "skill names start with thulolab");
  if (!meta.description || !/^".*"$/.test(meta.description)) fail(file, "description must be a double-quoted string");
  const userInvoked = meta["disable-model-invocation"] === "true";
  if (!userInvoked && meta.description && meta.description.length > descriptionLimit + 2) fail(file, `description is ${meta.description.length - 2} chars, the limit is ${descriptionLimit}`);
  if (!userInvoked && meta.description && !/Use when/.test(meta.description)) fail(file, "model-invoked description needs a 'Use when' trigger list");
  if (userInvoked) typedByOwner.add(folder);
  const openaiFile = join(dirname(file), "agents", "openai.yaml");
  if (!existsSync(openaiFile)) {
    fail(file, "missing agents/openai.yaml for Codex");
  } else {
    const openai = readFileSync(openaiFile, "utf8");
    if (!/display_name:\s*".+"/.test(openai) || !/short_description:\s*".+"/.test(openai)) fail(openaiFile, "needs interface.display_name and interface.short_description");
    const implicitOff = /allow_implicit_invocation:\s*false/.test(openai);
    if (userInvoked !== implicitOff) fail(openaiFile, userInvoked ? "user-invoked skill needs policy.allow_implicit_invocation: false" : "model-invoked skill must not turn off implicit invocation");
  }
  if (!file.includes("/skills/in-progress/")) names.push(folder);
}

for (const file of files.filter((file) => file.endsWith(".md"))) {
  const text = readFileSync(file, "utf8");
  for (const [, target] of text.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
    if (/^(https?:|mailto:)/.test(target)) continue;
    if (!existsSync(join(dirname(file), target))) fail(file, `link target not found: ${target}`);
  }
}

for (const file of files.filter((file) => /\/skills\/[^/]+\/[^/]+\/scripts\/[^/]+$/.test(file))) {
  const folder = dirname(dirname(file));
  const mentioned = files.some((page) => page.startsWith(`${folder}/`) && page !== file && !/\/tests\//.test(page) && !/\.(png|jpe?g|pdf|zip)$/i.test(page) && readFileSync(page, "utf8").includes(basename(file)));
  if (!mentioned) fail(file, "no page or script in the skill names it, so nobody will run it");
}

const upstreamFile = files.find((file) => file.endsWith("/thulolab-setup/UPSTREAM.md"));
if (upstreamFile) {
  const upstream = readFileSync(upstreamFile, "utf8");
  const packNames = new Set(skillFiles.map((file) => basename(dirname(file))));
  const known = (name) => packNames.has(name) || new RegExp(`(?<![\\w:-])${name}(?![\\w:-])`).test(upstream);
  for (const file of files.filter((file) => file.endsWith(".md") && file.includes("/skills/"))) {
    const text = readFileSync(file, "utf8");
    const called = [...text.matchAll(/Skill tool with ((?:(?:, and |, | and | or )?(?:with )?`[a-z0-9:-]+`)+)/g)].flatMap(([, list]) => [...list.matchAll(/`([^`]+)`/g)].map(([, name]) => name));
    const read = [...text.matchAll(/\.agents\/skills\/([a-z0-9-]+)\/SKILL\.md/g)].map(([, name]) => name);
    for (const name of new Set([...called, ...read])) if (!known(name.replace(/^pstack:/, ""))) fail(file, `calls the skill ${name}, which is not in the pack or in UPSTREAM.md`);
  }
}

const readmeFile = join(root, "README.md");
if (existsSync(readmeFile)) {
  const readme = readFileSync(readmeFile, "utf8");
  for (const name of names.filter((name) => name !== "thulolab")) if (!new RegExp(`${name}(?![\\w-])`).test(readme)) fail(readmeFile, `README does not list ${name}`);
}

const routerFile = skillFiles.find((file) => basename(dirname(file)) === "thulolab");
if (routerFile) {
  const router = readFileSync(routerFile, "utf8");
  for (const name of names.filter((name) => name !== "thulolab")) {
    if (!new RegExp(`${name}(?![\\w-])`).test(router)) fail(routerFile, `router does not mention ${name}`);
    const bare = new RegExp(`\`${name}\``).test(router);
    const slashed = new RegExp(`\`/${name}\``).test(router);
    if (typedByOwner.has(name) && bare) fail(routerFile, `${name} is user-invoked: write /${name}`);
    if (!typedByOwner.has(name) && slashed) fail(routerFile, `${name} is model-invoked: write it without the slash`);
  }
  const pages = new Set(files.map((file) => basename(file)));
  for (const [page] of router.matchAll(/\b[A-Z][A-Z0-9-]*\.md\b/g)) if (!pages.has(page)) fail(routerFile, `names ${page}, which no skill has`);
} else if (names.length) {
  failures.push("skills/engineering/thulolab/SKILL.md: the router skill is missing");
}

if (failures.length) {
  console.error(failures.join("\n"));
  console.error(`\n${failures.length} problem(s) in the pack.`);
  process.exit(1);
}
console.log(`pack ok: ${names.length} skills, ${files.length} files`);
