import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const engineering = join(root, "skills/engineering");
const checker = join(engineering, "thulolab-guardrails/scripts/thulolab-instructions");
const vendored = join(engineering, "thulolab-setup/scripts/check-vendored.sh");
const installer = join(engineering, "thulolab-setup/scripts/install.sh");
const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };

const run = (script, args, cwd = root) => {
  const result = spawnSync("sh", [script, ...args], { encoding: "utf8", env, cwd });
  return { code: result.status, out: result.stdout + result.stderr };
};

const write = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "instructions-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

const repo = (t) => {
  const dir = temp(t);
  execFileSync("git", ["init", "-q", dir], { env });
  write(join(dir, "AGENTS.md"), "Run `npm run lint` and `make app`. Read `docs/words.md` and [words](docs/words.md). Output is in `docs/out/a.txt`.\n");
  write(join(dir, "docs/words.md"), "words\n");
  write(join(dir, "package.json"), '{\n  "scripts": {\n    "lint": "true"\n  }\n}\n');
  write(join(dir, "Makefile"), "app:\n\ttrue\n");
  write(join(dir, ".gitignore"), "docs/out/\nlocal/\n");
  write(join(dir, ".agents/skills/good/SKILL.md"), "good\n");
  mkdirSync(join(dir, ".claude/skills"), { recursive: true });
  symlinkSync("../../.agents/skills/good", join(dir, ".claude/skills/good"));
  return dir;
};

const add = (dir, text) => write(join(dir, "AGENTS.md"), text);

test("thulolab-instructions", async (t) => {
  const cases = [
    ["accepts a clean repo and an ignored output path", () => {}, 0, /instructions ok: 1 files, .* 1 skill links/],
    ["catches a dead skill link", (dir) => symlinkSync("../../.agents/skills/gone", join(dir, ".claude/skills/gone")), 1, /\.claude\/skills\/gone:1: error: \[dead-skill-link\]/],
    ["catches a named path that is gone", (dir) => add(dir, "ok\nRead `docs/old.md`.\n"), 1, /AGENTS\.md:2: error: \[missing-path\] names docs\/old\.md/],
    ["catches a markdown link that is gone", (dir) => add(dir, "[old](docs/old.md)\n"), 1, /\[missing-path\] links to docs\/old\.md/],
    ["catches a missing package script in a fence", (dir) => add(dir, "```bash\nbun run gone\n```\n"), 1, /AGENTS\.md:2: error: \[missing-command\] runs the script gone/],
    ["catches a missing make target", (dir) => add(dir, "Run `make gone`.\n"), 1, /\[missing-command\] runs make gone/],
    ["catches an oversized always-loaded file", (dir) => write(join(dir, ".claude/rules/big.md"), "a".repeat(8001)), 1, /big\.md:1: error: \[instruction-budget\] 8001 bytes/],
    ["allows a big rule that loads by path", (dir) => write(join(dir, ".claude/rules/big.md"), `---\npaths: src/**\n---\n${"a".repeat(8001)}`), 0, /instructions ok/],
    ["reads commands", (dir) => write(join(dir, ".claude/commands/go.md"), "Edit `docs/old.md`.\n"), 1, /commands\/go\.md:1: error: \[missing-path\]/],
    ["leaves a path outside the repo's folders alone", (dir) => add(dir, "See `owner/name` and `application/json`.\n"), 0, /instructions ok/],
  ];
  for (const [name, change, code, pattern] of cases) {
    await t.test(name, (t) => {
      const dir = repo(t);
      change(dir);
      const result = run(checker, ["--repo", dir]);
      assert.equal(result.code, code, result.out);
      assert.match(result.out, pattern);
      execFileSync("git", ["-C", dir, "add", "-A"], { env });
      assert.equal(run(checker, ["--repo", dir, "--tracked"]).code, code);
    });
  }
  await t.test("--tracked skips an untracked fault", (t) => {
    const dir = repo(t);
    mkdirSync(join(dir, "local/.claude/skills"), { recursive: true });
    symlinkSync("../../gone", join(dir, "local/.claude/skills/gone"));
    assert.equal(run(checker, ["--repo", dir]).code, 1);
    assert.equal(run(checker, ["--repo", dir, "--tracked"]).code, 0);
  });
  await t.test("exits 2 outside a git repository", (t) => {
    assert.equal(run(checker, ["--repo", temp(t)]).code, 2);
  });
});

const globs = { "**/": "(?:.*/)?", "**": ".*", "*": "[^/]*" };

const glob = (pattern) =>
  new RegExp(`^${pattern.replace(/\*\*\/|\*\*|\*|\[[^\]]*\]|[.+?^${}()|\\]/g, (part) => globs[part] ?? (part.startsWith("[") ? part : `\\${part}`))}$`);

test("the instructions workflow starts for a .claude file at any depth", () => {
  const workflow = readFileSync(join(engineering, "thulolab-setup/assets/workflows/thulolab-instructions.yml"), "utf8");
  const lists = [...workflow.matchAll(/^ +paths:\n((?: +- .*\n)+)/gm)].map(([, block]) => [...block.matchAll(/"([^"]+)"/g)].map(([, path]) => glob(path)));
  assert.equal(lists.length, 2);
  const read = ["rules/big.md", "commands/go.md", "agents/a.md", "skills/x/SKILL.md", "skills/x"];
  for (const file of ["", "apps/web/"].flatMap((folder) => read.map((path) => `${folder}.claude/${path}`))) {
    for (const paths of lists) assert.ok(paths.some((path) => path.test(file)), file);
  }
});

test("check-vendored", async (t) => {
  const vendor = (t) => {
    const dir = temp(t);
    cpSync(join(engineering, "thulolab-verify"), join(dir, ".agents/skills/thulolab-verify"), { recursive: true });
    return dir;
  };
  await t.test("accepts a copy that matches", (t) => {
    const result = run(vendored, ["--repo", vendor(t), "--pack", root]);
    assert.equal(result.code, 0, result.out);
  });
  await t.test("catches a stale copy", (t) => {
    const dir = vendor(t);
    write(join(dir, ".agents/skills/thulolab-verify/SKILL.md"), "old\n");
    const result = run(vendored, ["--repo", dir, "--pack", root]);
    assert.equal(result.code, 1);
    assert.match(result.out, /thulolab-verify: error: \[vendored-stale\] 1 file/);
  });
  await t.test("catches a copy the pack dropped", (t) => {
    const dir = vendor(t);
    write(join(dir, ".agents/skills/thulolab-gone/SKILL.md"), "gone\n");
    assert.match(run(vendored, ["--repo", dir, "--pack", root]).out, /thulolab-gone: error: \[vendored-gone\]/);
  });
  await t.test("exits 2 when nothing is vendored", (t) => {
    assert.equal(run(vendored, ["--repo", temp(t), "--pack", root]).code, 2);
  });
});

test("install.sh", async (t) => {
  await t.test("--instructions installs only the check and its workflow", (t) => {
    const dir = repo(t);
    assert.equal(run(installer, ["--instructions", "--repo", dir]).code, 0);
    assert.ok(existsSync(join(dir, ".github/workflows/thulolab-instructions.yml")));
    assert.ok(!existsSync(join(dir, ".githooks")) && !existsSync(join(dir, ".thulolab/config.json")));
    assert.match(run(installer, ["--instructions", "--repo", dir]).out, /^no changes/);
    assert.equal(run(join(dir, ".thulolab/bin/thulolab-instructions"), ["--tracked"], dir).code, 0);
  });
  await t.test("a workflow with its own steps is kept", (t) => {
    const dir = repo(t);
    const workflow = join(dir, ".github/workflows/thulolab-check.yml");
    write(workflow, "jobs:\n  check:\n    steps:\n      - run: python3 own-check.py\n");
    const result = run(installer, ["--strict", "--repo", dir]);
    assert.equal(result.code, 0, result.out);
    assert.match(result.out, /has steps of its own and was left alone/);
    assert.match(readFileSync(workflow, "utf8"), /own-check\.py/);
    assert.ok(existsSync(join(dir, ".github/workflows/thulolab-instructions.yml")));
    assert.match(run(installer, ["--strict", "--repo", dir]).out, /no changes/);
  });
  await t.test("the installed hook stops a commit that names a missing path", (t) => {
    const dir = repo(t);
    assert.equal(run(installer, ["--strict", "--repo", dir]).code, 0);
    const commit = () => {
      execFileSync("git", ["-C", dir, "add", "-A"], { env });
      return spawnSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-qm", "x"], { encoding: "utf8", env });
    };
    add(dir, "Read `docs/old.md`.\n");
    const stopped = commit();
    assert.equal(stopped.status, 1, stopped.stderr);
    assert.match(stopped.stdout + stopped.stderr, /\[missing-path\]/);
    add(dir, "Read `docs/words.md`.\n");
    const passed = commit();
    assert.equal(passed.status, 0, passed.stdout + passed.stderr);
  });
});
