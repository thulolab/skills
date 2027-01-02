import { defineConfig } from "astro/config";
import sitemap from "./integrations/sitemap.ts";

export default defineConfig({
  site: "https://example.test",
  srcDir: "./site",
  publicDir: "./public",
  outDir: "./dist",
  trailingSlash: "ignore",
  integrations: [sitemap()],
  build: { format: "directory", inlineStylesheets: "never" },
});
