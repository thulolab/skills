import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { websiteRoot } from "../data-files.ts";

export function checklistFiles(path = resolve(websiteRoot(), "seo/checklist")): string[] {
  return readdirSync(path)
    .filter((name) => /^\d+-.*\.md$/.test(name))
    .sort()
    .map((name) => resolve(path, name));
}

export function readChecklist(path?: string): string {
  return checklistFiles(path).map((file) => readFileSync(file, "utf8")).join("");
}
