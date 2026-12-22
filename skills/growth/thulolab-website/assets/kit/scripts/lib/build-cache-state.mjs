import { copyFileSync, existsSync } from "node:fs";

export const stateSidecar = (cachedDir) => cachedDir + ".sitemap-state.json";

export function saveState(cachedDir, stateFile) {
  if (existsSync(stateFile)) copyFileSync(stateFile, stateSidecar(cachedDir));
}

export function restoreState(cachedDir, stateFile) {
  const kept = stateSidecar(cachedDir);
  if (!existsSync(kept)) return false;
  copyFileSync(kept, stateFile);
  return true;
}
