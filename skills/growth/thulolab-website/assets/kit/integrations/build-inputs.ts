import { appendFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import type { AstroIntegration } from "astro";

export const bundledFiles = {
  name: "kit-bundled-files",
  apply: "build" as const,
  buildEnd(this: { getModuleIds(): Iterable<string> }) {
    const file = process.env.BUILD_READS_FILE;
    if (!file) return;
    const ids = [...this.getModuleIds()].map((id) => id.replace(/[?#].*$/, "")).filter(isAbsolute);
    appendFileSync(file, ["bundle", ...ids].map((id) => JSON.stringify(id) + "\n").join(""));
  },
};

export const recordBundle: NonNullable<AstroIntegration["hooks"]["astro:config:setup"]> = ({ updateConfig }) => {
  updateConfig({ vite: { plugins: [bundledFiles] } });
};
