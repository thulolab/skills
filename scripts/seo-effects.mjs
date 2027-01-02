import { readFileSync } from "node:fs";
import { extname, join } from "node:path";

const GROWTH = "skills/growth", KIT = `${GROWTH}/thulolab-website/assets/kit`;
export const SCANNED = [`${GROWTH}/thulolab-seo/scripts`, `${GROWTH}/thulolab-article/scripts`, `${GROWTH}/thulolab-website/scripts`, ...["scripts", "integrations", "tools", "site"].map((name) => `${KIT}/${name}`)];
export const PROVED_BY_TRANSLATION = `${GROWTH}/thulolab-seo/scripts/assurance/kernel`;
export const CODE = [".mjs", ".js", ".cjs", ".ts", ".mts", ".py", ".sh"];

const WRITES = "write|writeFile|appendFile|copyFile|cp|rename|symlink|link|unlink|rm|rmdir|truncate";
const NODE = {
  file: new RegExp(`(?<!function )\\b(?:(?:${WRITES})Sync|writeFile|appendFile|copyFile|createWriteStream|writeWhole|writeJson)\\s*\\(|=\\s*(?:\\w+\\.)?(?:${WRITES})Sync\\b(?!\\s*\\()|\\bBun\\.write\\(`, "g"),
  network: /(?<![.\w])fetch\s*\(|=\s*fetch\b|\bnew WebSocket\(|from "node:(?:https?|http2|tls|dgram)"|\bcreateConnection\(/g,
  process: /(?<![.\w])(?:spawn|exec|execFile|fork)(?:Sync)?\s*\(|child_process"\)?\.\w+\(/g,
  stdout: /\bconsole\.(?:log|error|warn|info)\b|\bprocess\.(?:stdout|stderr)\.write\b/g,
};
const PYTHON = {
  file: /\bopen\([^)\n]*,\s*(?:mode=)?["'][wax]|\.write_(?:text|bytes)\(|\bshutil\.\w+\(|\bos\.(?:rename|replace|remove|unlink)\(/g,
  network: /\b(?:urllib\.request|http\.client|requests|socket)\b/g,
  process: /\bsubprocess\.\w+\(|\bos\.(?:system|popen)\(/g,
  stdout: /\bprint\(|\bsys\.(?:stdout|stderr)\.write\(|\bjson\.dump\(/g,
};
const SHELL = { file: />>?\s*["$\w./]|\b(?:cp|mv|rm|tee|install)\s/g, network: /\b(?:curl|wget)\s/g, process: /\b(?:node|bun|python3)\s/g, stdout: /\b(?:echo|printf)\s/g };
export const RENAMED = new RegExp(`import \\{[^}]*\\b(?:(?:${WRITES})(?:Sync)?|fetch|spawn(?:Sync)?|exec(?:File)?(?:Sync)?)\\s+as\\s+\\w+|\\b(?:${WRITES})Sync:\\s*\\w+`);

export const effectsOf = (root, path) => {
  const source = readFileSync(join(root, path), "utf8"), patterns = { ".py": PYTHON, ".sh": SHELL }[extname(path)] ?? NODE;
  const found = Object.fromEntries(Object.entries(patterns).map(([name, pattern]) => [name, (source.match(pattern) ?? []).length]).filter(([, count]) => count));
  if (found.stdout) found.stdout = true;
  return found;
};
