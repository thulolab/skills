import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { ageInDays } from "./util.mjs";

export const JOBS = [
  { id: "weekly-run", every: 7, what: "make scorecard", command: "run" },
  { id: "monthly-refresh", every: 30, what: "make scorecard-refresh", command: "refresh" },
  { id: "link-export", every: 30, what: "Export Top linking sites from Search Console into the links folder", command: null },
];

export function due(jobs, now, linksObservedAt = null) {
  return JOBS.map((job) => {
    const last = job.id === "link-export" ? [linksObservedAt, jobs[job.id]].filter(Boolean).sort().at(-1) ?? null : jobs[job.id] ?? null;
    return { ...job, last, due: last === null || ageInDays(last, now) >= job.every - 0.25 };
  });
}

const xml = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const quoted = (text) => `'${text.replaceAll("'", "'\\''")}'`;

export function definitions({ site, folder, script, config, state }) {
  const label = `com.scorecard.${site}`, env = { PATH: process.env.PATH ?? "", SCORECARD_HOME: dirname(state) }, args = [process.execPath, script, "schedule", "--tick", `--site=${folder}`, `--config=${config}`];
  const list = args.map((a) => `    <string>${xml(a)}</string>`).join("\n");
  const plist = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n  <key>Label</key>\n  <string>${xml(label)}</string>\n  <key>ProgramArguments</key>\n  <array>\n${list}\n  </array>\n  <key>EnvironmentVariables</key>\n  <dict>\n${Object.entries(env).map(([k, v]) => `    <key>${k}</key>\n    <string>${xml(v)}</string>\n`).join("")}  </dict>\n  <key>StartCalendarInterval</key>\n  <dict>\n    <key>Hour</key>\n    <integer>7</integer>\n    <key>Minute</key>\n    <integer>15</integer>\n  </dict>\n  <key>StandardOutPath</key>\n  <string>${xml(join(state, "schedule.log"))}</string>\n  <key>StandardErrorPath</key>\n  <string>${xml(join(state, "schedule.log"))}</string>\n</dict>\n</plist>\n`;
  return { label, plist, path: join(homedir(), "Library/LaunchAgents", `${label}.plist`), cron: `15 7 * * * ${[...Object.entries(env).map(([k, v]) => `${k}=${quoted(v)}`), ...args.map(quoted)].join(" ").replaceAll("%", "\\%")} >> ${quoted(join(state, "schedule.log"))} 2>&1` };
}
