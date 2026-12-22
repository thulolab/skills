import { spawnSync } from "node:child_process";
import { accessSync, constants } from "node:fs";
import { resolve } from "node:path";

export const HOOKS = [".githooks/pre-commit", ".githooks/pre-commit.d/website-content", ".githooks/pre-merge-commit", ".githooks/pre-push", ".githooks/pre-push.d/website"];

const executable = (path: string) => {
  try { accessSync(path, constants.X_OK); return true; } catch { return false; }
};

export function hookErrors(root: string, hooksPath: string | null, isExecutable: (path: string) => boolean = executable): string[] {
  const errors: string[] = [];
  if (hooksPath === null) errors.push("git core.hooksPath is not set, so no repository hook runs. Run git config core.hooksPath .githooks.");
  else if (resolve(root, hooksPath) !== resolve(root, ".githooks")) errors.push("git core.hooksPath is " + hooksPath + ", not .githooks, so the website hooks do not run. Run git config core.hooksPath .githooks.");
  for (const hook of HOOKS) if (!isExecutable(resolve(root, hook))) errors.push(hook + " is missing or not executable. Restore it from git and chmod +x it.");
  return errors;
}

export function installedHookErrors(root: string): string[] | null {
  const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { cwd: root, encoding: "utf8" });
  if (top.status !== 0) return null;
  const repo = top.stdout.trim();
  const cfg = spawnSync("git", ["config", "--get", "core.hooksPath"], { cwd: repo, encoding: "utf8" });
  return hookErrors(repo, cfg.status === 0 ? cfg.stdout.trim() : null);
}
