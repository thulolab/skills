import { existsSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { readJson, writeJson, writeWhole } from "../scorecard/util.mjs";
import { sha, shaOf } from "./legacy.mjs";

const JOURNAL = "journal.json";

export class Stop extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export const stopped = (work) => existsSync(join(work, JOURNAL));

export function finish(work) {
  const journal = readJson(join(work, JOURNAL));
  if (journal.version !== 1) throw new Stop(4, `${join(work, JOURNAL)} was written by another version of the skill. Finish with that version.`);
  const moved = journal.changes.filter(({ target, before, after }) => ![before, after].includes(shaOf(target)));
  if (moved.length) throw new Stop(1, `These files changed while the upgrade was stopped, so it was not finished:\n${moved.map(({ target }) => target).join("\n")}\nPut each one back as it was before the upgrade, then run migrate again. ${join(work, JOURNAL)} lists them, and every original already replaced is under its keep path.`);
  for (const { target, next, before, after, keep } of journal.changes) {
    if (shaOf(target) === after) continue;
    if (before !== null && shaOf(keep) !== before) writeWhole(keep, readFileSync(target));
    const bytes = readFileSync(join(work, next));
    if (sha(bytes) !== after) throw new Stop(1, `${join(work, next)} is damaged, so ${target} was left as it is.`);
    writeWhole(target, bytes, before === null ? undefined : statSync(target).mode & 0o777);
  }
  rmSync(join(work, JOURNAL));
  rmSync(work, { recursive: true });
  return journal.changes.length;
}

export function apply(work, site, changes) {
  rmSync(work, { recursive: true, force: true });
  const listed = changes.map(({ target, from, before, keep }, index) => {
    const bytes = readFileSync(from), next = `next/${index}`;
    writeWhole(join(work, next), bytes);
    return { target, next, before, after: sha(bytes), keep };
  });
  const moved = listed.filter(({ target, before }) => shaOf(target) !== before);
  if (moved.length) {
    rmSync(work, { recursive: true });
    throw new Stop(1, `These files changed while the upgrade was prepared, so nothing was written:\n${moved.map(({ target }) => target).join("\n")}\nRun it again.`);
  }
  writeJson(join(work, JOURNAL), { version: 1, site, changes: listed });
  return finish(work);
}
