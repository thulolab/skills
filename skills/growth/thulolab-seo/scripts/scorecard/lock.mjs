import { existsSync, readFileSync, unlinkSync } from "node:fs";
import { hostname } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { writeJson } from "./util.mjs";

const BUSY = 5;
const owned = new Set();
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
const holderOf = (path) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return null; } };
const unreadable = (path, holder) => holder === null && existsSync(path);
const drop = (path) => { try { unlinkSync(path); } catch (e) { if (e.code !== "ENOENT") throw e; } };
const olderSkillRuns = (holder) => holder !== null && holder.version === undefined && (holder.host !== hostname() || alive(holder.pid));

function take(path) {
  const held = new DatabaseSync(path);
  try { held.exec("PRAGMA busy_timeout = 0; BEGIN EXCLUSIVE"); } catch (error) {
    held.close();
    if ((error.errcode & 255) === BUSY) return null;
    throw error;
  }
  return held;
}

export const HELD = (holder) => `another scorecard for this site is running${holder ? ` (process ${holder.pid} since ${holder.since})` : ""}`;

export function lock(state) {
  const note = join(state, "lock"), held = take(join(state, "lock.sqlite"));
  if (!held) return { ok: false, holder: holderOf(note) };
  const holder = holderOf(note);
  if (unreadable(note, holder) || olderSkillRuns(holder)) {
    held.close();
    return { ok: false, holder };
  }
  writeJson(note, { version: 2, pid: process.pid, host: hostname(), since: new Date().toISOString() });
  owned.add(held);
  return { ok: true, release() { if (!owned.delete(held)) return; drop(note); held.close(); } };
}
