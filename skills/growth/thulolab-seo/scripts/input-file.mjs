import { mkdtempSync, openSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const openInput = (text) => {
  const dir = mkdtempSync(join(tmpdir(), "seo-input-")), file = join(dir, "input");
  try {
    writeFileSync(file, text, { mode: 0o600 });
    return openSync(file, "r");
  } finally {
    rmSync(dir, { recursive: true });
  }
};
