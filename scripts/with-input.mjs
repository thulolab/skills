import { spawnSync } from "node:child_process";
import { closeSync } from "node:fs";
import { openInput } from "../skills/growth/thulolab-seo/scripts/input-file.mjs";

const TIME = 20 * 60 * 1000;

export const runWithInput = (command, args, input, options = {}) => {
  const stdin = openInput(input);
  try {
    const made = spawnSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28, timeout: TIME, killSignal: "SIGKILL", ...options, stdio: [stdin, "pipe", "pipe"] });
    if (made.error) throw new Error(`${command} did not finish, so there is no result: ${made.error.message}`);
    return made;
  } finally {
    closeSync(stdin);
  }
};
