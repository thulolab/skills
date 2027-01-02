import { parseArgs } from "node:util";

const CLI_OPTIONS = {
  staged: { type: "boolean" }, base: { type: "string" }, "files-from-stdin": { type: "boolean" }, coverage: { type: "boolean" }, "with-ext": { type: "boolean" },
  rule: { type: "string", multiple: true }, "write-baseline": { type: "boolean" }, by: { type: "string" }, "prune-baseline": { type: "boolean" }, "write-urls": { type: "boolean" }, "write-ids": { type: "boolean" },
  "baseline-vs": { type: "string" }, "no-baseline": { type: "boolean" }, "skip-manual": { type: "boolean" }, timing: { type: "boolean" }, verbose: { type: "boolean" }, json: { type: "string" }, "run-id": { type: "string" }, "ext-timeout": { type: "string" }, "list-rules": { type: "boolean" },
} as const;

export function options() {
  const { values: o } = parseArgs({ options: CLI_OPTIONS });
  return o;
}
