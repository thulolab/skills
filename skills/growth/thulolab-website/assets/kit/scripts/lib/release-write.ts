import { linkSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const JOURNAL = "seo/dates-in-progress.json";
export type Change = { file: string; before: string; after: string };
type Journal = { pid: number; changes: Change[] };

const draftOf = (path: string): string => path + ".draft";

function replaceFile(path: string, text: string): void {
  writeFileSync(draftOf(path), text);
  renameSync(draftOf(path), path);
}

function readJournal(root: string): Journal | null {
  try {
    return JSON.parse(readFileSync(join(root, JOURNAL), "utf8"));
  } catch (error) {
    if ((error as { code?: string }).code === "ENOENT") return null;
    throw new Error(JOURNAL + " cannot be read: " + (error as Error).message + ". Put the articles back from git, then delete it.");
  }
}

function restore(root: string, changes: Change[]): void {
  const edited: string[] = [];
  for (const { file, before, after } of changes) {
    const text = readFileSync(join(root, file), "utf8");
    if (text === after) replaceFile(join(root, file), before);
    else if (text !== before) edited.push(file);
  }
  if (edited.length) throw new Error(edited.join(", ") + " changed since the dates were written, so it was left alone. Put it back from git, then run node scripts/schedule.ts --recover.");
  rmSync(join(root, JOURNAL));
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as { code?: string }).code !== "ESRCH";
  }
}

export function refuseUnfinished(root: string): void {
  if (readJournal(root)) throw new Error("An earlier run stopped while it wrote dates, so some articles may hold new dates and others not. Run node scripts/schedule.ts --recover to put them all back.");
}

export function recover(root: string): string[] {
  const journal = readJournal(root);
  if (!journal) return [];
  if (isRunning(journal.pid)) throw new Error("Process " + journal.pid + " may still be writing these dates. Wait for it to end. If no such run exists, put the articles back from git and delete " + JOURNAL + ".");
  restore(root, journal.changes);
  return journal.changes.map(({ file }) => file);
}

export function writeTogether(root: string, changes: Change[], fault: () => string | null): void {
  const path = join(root, JOURNAL), draft = path + "." + process.pid;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(draft, JSON.stringify({ pid: process.pid, changes: [] } satisfies Journal));
  try {
    linkSync(draft, path);
  } catch (error) {
    if ((error as { code?: string }).code === "EEXIST") refuseUnfinished(root);
    throw error;
  } finally {
    rmSync(draft);
  }
  const written: Change[] = [];
  const unchanged = ({ file, before }: Change) => {
    if (readFileSync(join(root, file), "utf8") !== before) throw new Error(file + " changed while the dates were being written.");
  };
  try {
    changes.forEach(unchanged);
    replaceFile(path, JSON.stringify({ pid: process.pid, changes } satisfies Journal));
    for (const change of changes) {
      unchanged(change);
      written.push(change);
      replaceFile(join(root, change.file), change.after);
    }
    const wrong = fault();
    if (wrong) throw new Error(wrong);
  } catch (error) {
    restore(root, written);
    throw new Error((error as Error).message + " Every date is back as it was.");
  }
  rmSync(path);
}
