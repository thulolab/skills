import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { personOf } from "./person.mjs";
import { loadConfig } from "./scorecard/config.mjs";
import { fixesOf } from "./scorecard/answers-read.mjs";
import { InvalidData, readJson, UsageError } from "./scorecard/util.mjs";

export const readConfig = (path) => {
  const { config } = loadConfig(process.cwd(), resolve(path));
  if (!config.answers) throw new UsageError(`${path} has no answers section`);
  return config;
};

const listOf = (value, name) => {
  if (!Array.isArray(value)) throw new InvalidData(`fixes.json: ${name} must be a list`);
  return value;
};

export const readPlan = (folder) => {
  const path = join(folder, "fixes.json"), file = existsSync(path) ? readJson(path, "fixes.json") : {};
  return { fixes: listOf(file.fixes ?? [], "fixes"), reasons: listOf(file.reasons ?? [], "reasons") };
};

const said = (value) => typeof value === "string" && value.trim() !== "";
const fits = (one, { engine, prompt }) => (one.prompts ?? [one.prompt]).includes(prompt) && (!one.engine || one.engine === engine);

export const planFor = ({ fixes, reasons }, lost) => {
  const fix = fixes.find((one) => fits(one, lost));
  if (fix) return { fix: fix.id ?? null };
  return reasons.some((one) => fits(one, lost) && said(one.reason)) ? { fix: null } : null;
};

const DAY = 86_400_000;
const inTime = ({ ship, recheck }) => {
  if (!ship) return !recheck;
  const days = (Date.parse(String(recheck).slice(0, 10)) - Date.parse(String(ship).slice(0, 10))) / DAY;
  return days >= 14 && days <= 28;
};

export const planFaults = (folder, prompts, audit, today) => {
  const { fixes, reasons, problems } = fixesOf(folder, prompts), ids = fixes.map(({ id }) => id);
  const dated = fixes.filter((one) => inTime(one) && Array.isArray(one.prompts));
  return [
    ...problems,
    ...fixes.flatMap((one, i) => [
      ...(one.engine ? [`fixes.json ${one.id}: a fix covers every assistant, so take engine out`] : []),
      ...(Array.isArray(one.prompts) && one.prompts.length ? [] : [`fixes.json ${one.id}: prompts is missing`]),
      ...(ids.indexOf(one.id) < i ? [`fixes.json ${one.id}: this id stands twice`] : []),
      ...(inTime(one) ? [] : [`fixes.json ${one.id}: recheck must be 14 to 28 days after ship, and null while ship is null`]),
    ]),
    ...waitingIn(folder, dated, audit).filter(({ day }) => day < today).map(({ fix, day, prompts: left }) => `fixes.json ${fix}: its re-ask day ${day} has passed and no audit asked ${left.join(", ")} again. Run make scorecard-refresh AUDIT=<date>, then set "asked": "answers-<date>" in this fix`),
    ...reasons.filter(({ engine }) => engine !== undefined && engine !== null && !said(engine)).map(({ prompt }) => `fixes.json: the reason for ${prompt} names no assistant. Leave engine out to cover them all`),
  ];
};

export const reviewFaults = (folder) => {
  const { labels, checks = [], resolutions = [] } = readJson(join(folder, "review.json"), "review.json");
  return [
    ...Object.entries(labels).filter(([, label]) => "cited" in label).map(([id]) => `${id}: the links decide cited, so take it out of the label`),
    ...checks.filter((one) => !labels[one.capture] || !personOf(one.by) || one.named === undefined || one.recommended === undefined).map((one) => `${one.capture}: a check needs a labelled capture, by, named and recommended`),
    ...resolutions.filter(({ reason }) => !said(reason)).map(({ capture }) => `${capture}: a resolution needs a reason`),
  ];
};

export const lostBuyers = (rows, buyers) => rows.filter((row) => buyers.includes(row.prompt) && row.recommended === "no");

export const unansweredIn = (rows, engines, prompts) => {
  const heard = new Set(rows.map(({ engine, prompt }) => `${engine}/${prompt}`));
  return engines.flatMap((engine) => prompts.filter((prompt) => !heard.has(`${engine}/${prompt}`)).map((prompt) => ({ engine, prompt })));
};

export const openIn = (rows, captures, labels, buyers) => {
  const first = new Map(rows.map((row) => [`${row.engine}/${row.prompt}`, row.recommended]));
  return captures.filter(({ prompt }) => buyers.includes(prompt)).flatMap(({ id, engine, prompt, sample }) => {
    const value = labels[id].recommended, why = sample === 1 ? value === "unknown" && "not judged" : value === "no" && first.get(`${engine}/${prompt}`) !== "no" && "lost in a repeat";
    return why ? [{ engine, prompt, capture: id, why }] : [];
  });
};

const dayOf = (value) => String(value).slice(0, 10);
const freshIn = (audit) => (audit?.captures ?? []).filter(({ engine, context }) => (context || audit.engines[engine]?.context) === "fresh");
const laterOf = (folder, { id, asked }) => {
  if (asked === undefined || asked === null) return null;
  if (!/^answers-[\w-]+$/.test(asked)) throw new InvalidData(`fixes.json ${id}: asked must name an answers folder, such as answers-2027-01-05`);
  return readJson(join(folder, "..", asked, "audit.json"), `${asked}/audit.json`);
};

export const waitingIn = (folder, fixes, audit) => fixes.filter(({ ship }) => ship).flatMap((fix) => {
  const after = ({ capturedAt }) => (Date.parse(dayOf(capturedAt)) - Date.parse(dayOf(fix.ship))) / DAY;
  const own = freshIn(audit).filter((one) => after(one) >= 14 && after(one) <= 28), later = freshIn(laterOf(folder, fix)).filter((one) => after(one) >= 14);
  const left = fix.prompts.filter((prompt) => ![...own, ...later].some((one) => one.prompt === prompt));
  return left.length ? [{ fix: fix.id, day: dayOf(fix.recheck), prompts: left }] : [];
});
