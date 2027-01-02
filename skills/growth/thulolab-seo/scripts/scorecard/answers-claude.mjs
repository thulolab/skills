import { spawn } from "node:child_process";
import { closeSync, mkdtempSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openInput } from "../input-file.mjs";
import { redactText } from "./util.mjs";

const SECONDS = 300;
const ADDRESS = /https?:\/\/[^\s<>()"'\]\\`]+/g;
export const urlsIn = (text) => [...new Set((text.match(ADDRESS) ?? []).map((u) => u.replace(/[.,;:!?*_]+$/, "")))];
export const CLAUDE_SETTINGS = { surface: "claude-code", model: "sonnet", signedIn: true, context: "fresh", method: "claude -p in an empty folder, web search and fetch only" };

export function readStream(text) {
  const uses = new Map(), done = new Set(), urls = [];
  let result = null, model = null;
  for (const line of text.split("\n").filter(Boolean)) {
    let event;
    try { event = JSON.parse(line); } catch { continue; }
    if (event.type === "system" && event.model) model = event.model;
    if (event.type === "result") result = event;
    for (const item of Array.isArray(event.message?.content) ? event.message.content : []) {
      if (item.type === "tool_use") uses.set(item.id, item);
      if (item.type !== "tool_result") continue;
      done.add(item.tool_use_id);
      const use = uses.get(item.tool_use_id);
      if (use?.name === "WebSearch") urls.push(...urlsIn(typeof item.content === "string" ? item.content : JSON.stringify(item.content)));
      if (use?.name === "WebFetch" && !item.is_error && use.input?.url) urls.push(use.input.url);
    }
  }
  const ok = result?.subtype === "success" && !result.is_error && typeof result.result === "string";
  return { ok, text: ok ? result.result : null, usd: result?.total_cost_usd ?? null, model, trace: { complete: ok && [...uses.keys()].every((id) => done.has(id)), urls: [...new Set(urls)] }, outcome: ok ? "answered" : result?.subtype ?? "no result" };
}

export function askClaude(prompt, usd, command = process.env.SCORECARD_CLAUDE ?? "claude", seconds = SECONDS) {
  const cwd = mkdtempSync(join(tmpdir(), "scorecard-ask-")), stdin = openInput(prompt);
  const args = ["-p", "--output-format", "stream-json", "--verbose", "--max-budget-usd", String(usd), "--model", CLAUDE_SETTINGS.model, "--setting-sources", "local", "--strict-mcp-config", "--no-session-persistence", "--tools", "WebSearch,WebFetch", "--allowedTools", "WebSearch,WebFetch"];
  return new Promise((done) => {
    const child = spawn(command, args, { cwd, stdio: [stdin, "pipe", "pipe"] });
    closeSync(stdin);
    const out = [], errors = [];
    let late = "";
    const timer = setTimeout(() => { late = `did not finish in ${seconds} seconds, `; child.kill("SIGKILL"); }, seconds * 1000);
    const settle = (value) => { clearTimeout(timer); try { rmdirSync(cwd); } catch { value.left = cwd; } done(value); };
    child.stdout.on("data", (c) => out.push(c));
    child.stderr.on("data", (c) => errors.push(c));
    child.on("error", (e) => settle({ ok: false, usd: 0, outcome: `did not start: ${e.code}` }));
    child.on("close", (code) => {
      const read = readStream(Buffer.concat(out).toString("utf8"));
      settle(read.ok ? read : { ...read, outcome: `${late}${read.outcome}, exit ${code}: ${redactText(Buffer.concat(errors).toString("utf8")).trim().slice(0, 200)}` });
    });
  });
}
