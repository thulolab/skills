import { spawn } from "node:child_process";

export type ExternalOutcome = "pass" | "violations" | "crash" | "timeout" | "spawn-error";
export type ExternalResult = { name: string; code: number; outcome: ExternalOutcome; signal: string | null; out: string };

const UNCAUGHT = /\nNode\.js v\d+\.\d+\.\d+\s*$/;
export const EXTERNAL_SECONDS = 900;

export function runExternal(name: string, command: string, args: string[], cwd: string, seconds = EXTERNAL_SECONDS): Promise<ExternalResult> {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    const chunks: Buffer[] = [], errors: Buffer[] = [];
    let late = false, settled = false;
    const settle = (code: number, outcome: ExternalOutcome, signal: string | null, extra = "") => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      done({ name, code, outcome, signal, out: Buffer.concat(chunks).toString("utf8") + extra });
    };
    const stopped = () => settle(1, "timeout", "SIGKILL", `${name} ran past ${seconds} seconds and was stopped.\n`);
    const timer = setTimeout(() => {
      late = true;
      child.kill("SIGKILL");
      setTimeout(() => { stopped(); child.stdout.destroy(); child.stderr.destroy(); }, 1000).unref();
    }, seconds * 1000);
    child.stdout.on("data", (c: Buffer) => chunks.push(c));
    child.stderr.on("data", (c: Buffer) => { chunks.push(c); errors.push(c); });
    child.on("error", (e) => settle(1, "spawn-error", null, `${name} did not start: ${e.message}\n`));
    child.on("close", (code, signal) => {
      if (late) return stopped();
      if (code === 0) return settle(0, "pass", signal);
      const crashed = code === null || UNCAUGHT.test(Buffer.concat(errors).toString("utf8"));
      settle(code ?? 1, crashed ? "crash" : "violations", signal);
    });
  });
}
