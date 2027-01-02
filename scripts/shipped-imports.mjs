import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

const kernelFile = (folder, name) => {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true }).filter((path) => basename(path) === `${name}.py`).map((path) => join(folder, path));
};

export const importsOf = (base, path) => {
  const text = readFileSync(join(base, path), "utf8"), here = dirname(join(base, path));
  if (!path.endsWith(".py")) return [...text.matchAll(/(?:from|import)\s*\(?\s*["'](\.[^"']+)["']/g)].map(([, to]) => resolve(here, to));
  return [...text.matchAll(/^(?:from|import) (\w+)/gm)].flatMap(([, name]) => {
    const beside = join(here, `${name}.py`);
    return existsSync(beside) ? [beside] : kernelFile(join(here, "kernel"), name);
  });
};

export const unlistedImports = (base, shipped, listed) => shipped.flatMap((path) => importsOf(base, path)
  .map((to) => relative(base, to))
  .filter((to) => !listed.includes(to))
  .map((to) => `${path} loads ${to}`));
