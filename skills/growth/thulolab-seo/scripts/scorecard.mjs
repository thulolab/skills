#!/usr/bin/env node

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { detailScorecard, refreshScorecard, replayScorecard, runScorecard, scheduleScorecard } from "./scorecard/commands.mjs";
import { figures, renderDetail, renderReport } from "./scorecard/render.mjs";
import { rebuildScorecard } from "./scorecard/rebuild.mjs";
import { budgetScorecard } from "./scorecard/spending.mjs";
import { InvalidData, redact, redactText, UsageError } from "./scorecard/util.mjs";

const HELP = `usage: scorecard.mjs <command> [options]

  run       build once, run the full gate, read search data, import links, ratings and audits
  refresh   run, and also collect answers, write paste packs and list links to review
  replay    show a stored run again from its own data, with no network and no writes
  detail    list every check, finding, task and sample of a stored run
  rebuild   bring a missing or edited history.json back from the stored runs
  budget    show what paid asks cost and hold, or settle one the provider billed
  schedule  show what is due and the launchd and cron lines, or --install, or --tick

  --site <folder>    the site folder (default: this folder)
  --config <file>    default seo/scorecard.config.json in the site
  --run <run id>     for replay and detail, or "latest"
  --task <id>        detail: one task        --unit <id>   detail: one check
  --audit <id>       refresh: resume or start this audit, such as 2027-01-05
  --settle <ask>     budget: the open ask   --usd <amount> --note <where it was read>
  --json             print only JSON on stdout
  --strict           exit 1 unless every configured source is fresh and complete
  --offline          use local imports, no network and no paid calls

exit 0 for a valid report, even with gate defects. 1 when a certificate is refused, an ask waits to be settled, a required
source failed or is stale, supplied data is invalid, a scheduled job was skipped, or --strict is not met. 2 for a wrong command line.

examples
  node scripts/scorecard.mjs run --site website --offline
  node scripts/scorecard.mjs detail --site website --run latest --unit meta.description
  make scorecard-replay RUN=20270105T081500250Z-1a2b3c JSON=1
`;
const text = { type: "string" }, flag = { type: "boolean" };
const OPTIONS = { site: text, config: text, run: text, task: text, unit: text, audit: text, json: flag, strict: flag, offline: flag, help: { type: "boolean", short: "h" }, tick: flag, install: flag, "dry-run": flag, settle: text, usd: text, note: text };
const ONLY = { run: ["replay", "detail"], task: ["detail"], unit: ["detail"], audit: ["refresh"], tick: ["schedule"], install: ["schedule"], "dry-run": ["schedule"], settle: ["budget"], usd: ["budget"], note: ["budget"] };
const COMMANDS = { run: runScorecard, refresh: refreshScorecard, replay: replayScorecard, detail: detailScorecard, rebuild: rebuildScorecard, budget: budgetScorecard, schedule: (o, say) => scheduleScorecard(o, fileURLToPath(import.meta.url), say) };
const say = (line) => process.stderr.write(redactText(line) + "\n");

function read(argv) {
  let parsed;
  try { parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true }); } catch (error) { throw new UsageError(error.message); }
  const { values, positionals: [command, ...rest] } = parsed;
  if (values.help) return { help: true };
  if (!Object.hasOwn(COMMANDS, command ?? "") || rest.length) throw new UsageError(command ? `unknown command: ${[command, ...rest].join(" ")}` : "name a command");
  for (const [name, commands] of Object.entries(ONLY)) if (values[name] !== undefined && !commands.includes(command)) throw new UsageError(`--${name} belongs to ${commands.join(" and ")}, not ${command}`);
  return { command, options: { ...values, site: resolve(values.site ?? ".") } };
}

async function main() {
  const { help, command, options } = read(process.argv.slice(2));
  if (help) { process.stdout.write(HELP); return 0; }
  const out = await COMMANDS[command](options, say);
  if (out.error) { say(out.error); return out.code; }
  for (const note of out.notes ?? []) say(note);
  if (!out.report) { process.stdout.write(options.json ? JSON.stringify({ text: redactText(out.text) }) + "\n" : redactText(out.text)); return out.code; }
  const { next: _next, ...report } = out.report;
  const known = (r) => (!options.task || r.tasks.some((t) => t.id === options.task)) && (!options.unit || renderDetail(r, { unit: options.unit }) !== null);
  if (out.detail && !known(report)) throw new UsageError(`this run has no ${options.task ? `task ${options.task}` : `check ${options.unit}`}`);
  if (options.json) {
    const only = (t) => (!options.task || t.id === options.task) && (!options.unit || t.unit === options.unit);
    process.stdout.write(JSON.stringify(redact({ ...report, figures: figures(report), tasks: report.tasks.filter(only) }), null, 2) + "\n");
    return out.code;
  }
  const shown = out.detail ? renderDetail(report, options) : renderReport(report);
  process.stdout.write(shown ?? "Nothing in this run matches both filters.\n");
  return out.code;
}

process.exitCode = await main().catch((error) => {
  if (error instanceof UsageError) { say(`${error.message}\n\n${HELP}`); return 2; }
  if (error instanceof InvalidData) { say(error.message); return 1; }
  say(error.stack ?? String(error));
  return 1;
});
