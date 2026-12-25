import { existsSync, readFileSync, writeFileSync } from "node:fs";

export const stateSidecar = (cachedDir) => cachedDir + ".sitemap-state.json";

export function saveState(cachedDir, files) {
  writeFileSync(stateSidecar(cachedDir), JSON.stringify(files.map((file) => (existsSync(file) ? readFileSync(file, "base64") : null))));
}

export function restoreState(cachedDir, files) {
  const kept = JSON.parse(readFileSync(stateSidecar(cachedDir), "utf8"));
  files.forEach((file, i) => {
    if (kept[i] === null) return;
    const bytes = Buffer.from(kept[i], "base64");
    if (!existsSync(file) || !readFileSync(file).equals(bytes)) writeFileSync(file, bytes);
  });
}
