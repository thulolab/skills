import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { analyze } from "./analyze.mjs";
import { certifyHistory, checkHistory } from "./certificate.mjs";
import { loadConfig } from "./config.mjs";
import { recalled, storedRuns, tiedNewest } from "./runs.mjs";
import { addressOf, advance, belongs, findHistory, HELD, HISTORY, loadRun, lock, readHistory, retain, stateOf, writeHistory } from "./store.mjs";
import { InvalidData } from "./util.mjs";

const takeIn = (state, config, history, list) => list.reduce((held, { run }) => {
  const { reportDigest: _sealed, ...snapshot } = loadRun(state, run);
  belongs(state, addressOf(snapshot.config), config);
  return advance({ ...held, index: snapshot.prior?.index ?? held.index, seen: snapshot.prior?.seen ?? held.seen }, snapshot, analyze(snapshot));
}, history);

export function currentHistory(config, say) {
  const state = stateOf(config);
  const history = readHistory(state);
  if (findHistory(state).start === "Settle") say("history.json is from an older version of the skill. This run brings it over, because nobody can tell which of the newest runs was stored last");
  if (!existsSync(join(state, "history.json"))) writeHistory(state, history);
  return takeIn(state, config, history, storedRuns(state).filter((e) => e.sequence > (history.store?.top ?? 0)));
}

function rebuilt(state, config) {
  const path = join(state, "history.json"), { start, fault, history: replaced } = findHistory(state);
  if (start === "Migrate") throw new InvalidData(fault);
  if (start !== "Rebuild") {
    const sound = checkHistory(state, readHistory(state));
    return { code: sound.ok ? 0 : 1, text: sound.ok ? `${path} holds. Nothing was rebuilt.\n` : `${path} was not edited, so nothing was rebuilt, but its certificate does not hold. Run the scorecard once.\n${sound.text}\n` };
  }
  const list = storedRuns(state), tied = tiedNewest(list), now = new Date().toISOString();
  if (tied.length > 1) throw new InvalidData(`nobody can tell which of these runs was stored last: ${tied.map((e) => e.run).join(", ")}. Move all but the newest out of ${join(state, "runs")}, then rebuild`);
  const made = takeIn(state, config, HISTORY, list), aside = existsSync(path) ? join(state, `history.before-${now.replace(/[-:.]/g, "")}.json`) : null;
  if (aside) copyFileSync(path, aside);
  const known = recalled(replaced.store), { history } = retain(state, null, { ...made, store: { ...made.store, ...known } }), got = certifyHistory(state, history, now);
  if (!got.ok) throw new InvalidData(`the rebuilt history was refused\n${got.text}`);
  return { code: 0, text: `${path} was rebuilt from ${list.length} stored runs.${aside ? ` The file it replaced is ${aside}.` : ""}\nThe weekly and monthly jobs are due again, because nobody can tell when they last ended well. ${known ? `The places given until now stay taken.${history.store.missing.length ? ` Still missing: ${history.store.missing.join(", ")}.` : ""}` : "No list of the earlier runs was left to read. A run that vanished before this cannot be named, and its place can be given again."}\n` };
}

export function rebuildScorecard(o) {
  const { config } = loadConfig(o.site, o.config), state = stateOf(config), held = lock(state);
  if (!held.ok) return { code: 1, error: HELD(held.holder) + ". Try again when it ends." };
  try { return rebuilt(state, config); } finally { held.release(); }
}
