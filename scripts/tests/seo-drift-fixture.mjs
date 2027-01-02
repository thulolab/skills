import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const REPO = join(import.meta.dirname, "../..");
export const SEO = "skills/growth/thulolab-seo/scripts", KIT = "skills/growth/thulolab-website/assets/kit/scripts";
export const record = (area) => `verification/seo/registry/${area}.json`;
const PROVER = 'const end = process.env.PROOF_ENDS ?? "0";\nif (end === "killed") process.kill(process.pid, "SIGKILL");\nconsole.log("proved", ...process.argv.slice(2));\nprocess.exit(Number(end));\n';

export const openRepo = () => {
  const root = join(mkdtempSync(join(tmpdir(), "seo-drift-")), "repo"), undo = [];
  for (const path of ["skills/growth", "verification/seo", "scripts", ".github", ".agents/skills/thulolab-verify-seo-formal"]) cpSync(join(REPO, path), join(root, path), { recursive: true });
  writeFileSync(join(root, "scripts/prove-seo.mjs"), PROVER);
  const git = (...args) => execFileSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { encoding: "utf8" }).trim();
  const read = (path) => readFileSync(join(root, path), "utf8");
  const put = (path, text) => {
    const before = existsSync(join(root, path)) ? read(path) : null;
    undo.push(() => (before === null ? rmSync(join(root, path), { force: true }) : writeFileSync(join(root, path), before)));
    if (text === null) return rmSync(join(root, path));
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const swap = (path, find, next) => {
    assert.ok(read(path).includes(find), `${path} has no ${find}`);
    put(path, read(path).replace(find, () => next));
  };
  const change = (path, edit) => { const value = JSON.parse(read(path)); edit(value); put(path, JSON.stringify(value, null, 2) + "\n"); };
  const run = (args = [], env = {}) => spawnSync(process.execPath, [join(REPO, "scripts/check-seo-drift.mjs"), "--root", root, ...args], { encoding: "utf8", env: { ...process.env, ...env } });
  const refresh = (area, { by = "Ada", outcome = "updated", reason = "read every change against the policy", more = [], ends = "0" } = {}) => run(["refresh", area, "--by", by, "--outcome", outcome, "--reason", reason, ...more], { PROOF_ENDS: ends });
  const refused = (pattern) => {
    const answer = run();
    assert.equal(answer.status, 1, answer.stdout + answer.stderr);
    assert.match(answer.stderr, pattern);
    return answer.stderr;
  };
  const passes = () => { const answer = run(); assert.equal(answer.status, 0, answer.stderr); return answer.stdout; };
  const restore = () => { while (undo.length) undo.pop()(); };
  git("init", "-q");
  git("add", "-A", "-f");
  git("commit", "-q", "-m", "first");
  return { root, git, read, put, swap, change, run, refresh, refused, passes, restore, drop: () => rmSync(dirname(root), { recursive: true }) };
};

export const synced = (repo) => {
  for (const area of JSON.parse(execFileSync(process.execPath, [join(REPO, "scripts/prove-seo.mjs"), "areas"], { encoding: "utf8" }))) {
    const answer = repo.refresh(area);
    assert.equal(answer.status, 0, answer.stderr);
  }
  repo.git("commit", "-q", "-a", "-m", "sync records");
  return repo;
};
