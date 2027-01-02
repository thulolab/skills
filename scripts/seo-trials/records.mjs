import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { json, recordsIn } from "./contract.mjs";
import { judge } from "./checks.mjs";
import { DIMENSIONS, digest, DISAGREEMENT, POINTS, SEEN_IN_REPLIES, STATUSES } from "./policy.mjs";

const SECRET = ["condition", "version", "commit"];
const KINDS = ["fresh-context", "human"];
const isText = (value) => typeof value === "string" && value.trim() !== "";
const readAll = (dir, name) => recordsIn(dir, name).map((path) => ({ ...json(path), file: `${name}/${basename(path)}`, key: basename(path, ".json"), sha: digest(readFileSync(path)) }));

const replyProblem = ({ protocol, slots, freeze }, reply) => {
  const slot = slots.get(reply.slot), { model } = protocol;
  if (!slot || reply.key !== reply.slot) return "belongs to no slot of the randomization";
  const told = SECRET.find((name) => name in reply);
  if (told) return `says its ${told}, so nobody can read it blind`;
  if (reply.contract !== freeze.contract) return "was collected under another frozen protocol";
  if (!(Date.parse(reply.startedAt) >= Date.parse(freeze.frozenAt))) return "was collected before the freeze";
  if (reply.scenario !== slot.scenario) return `answers ${reply.scenario}, and its slot is for ${slot.scenario}`;
  if (["runner", "id", "effort"].some((name) => reply.model?.[name] !== model[name])) return "came from another model or setting than the protocol names";
  if (!STATUSES.includes(reply.status)) return `has the status ${JSON.stringify(reply.status)}. Use one of ${STATUSES.join(", ")}`;
  if (!(reply.attempts >= 1 && reply.attempts <= protocol.attempts)) return `took ${reply.attempts} attempts, and the protocol allows ${protocol.attempts}`;
  if (reply.status === "no-reply") return null;
  if (!Array.isArray(reply.files) || !Array.isArray(reply.commands) || typeof reply.text !== "string") return "needs text, files and commands";
  if (reply.status === "complete" && !isText(reply.text)) return "is complete and says nothing";
  if (!["input", "cacheWrite", "cacheRead", "output"].every((name) => reply.tokens?.[name] >= 0)) return "has no token counts";
  return null;
};

export const readReplies = (dir, contract) => {
  const problems = [], replies = new Map(), seen = new Map();
  for (const reply of readAll(dir, "replies")) {
    const problem = replyProblem(contract, reply);
    if (problem) { problems.push(`${reply.file}: ${problem}`); continue; }
    const body = reply.status === "no-reply" ? reply.slot : digest(JSON.stringify([reply.text, reply.files, reply.startedAt]));
    if (seen.has(body)) problems.push(`${reply.file}: is a copy of ${seen.get(body)}`);
    seen.set(body, reply.file);
    replies.set(reply.slot, reply);
  }
  return { replies, problems };
};

export const deterministic = ({ checks, slots, freeze }, replies, phase) => {
  const expected = [...slots.values()].filter((slot) => slot.phase === phase), results = {}, missing = [];
  for (const { slot, scenario } of expected) {
    const reply = replies.get(slot);
    if (!reply || reply.status === "no-reply") { missing.push(slot); continue; }
    const passed = judge(checks[scenario].checks, reply), failed = Object.keys(passed).filter((id) => !passed[id]);
    const critical = [...new Set(checks[scenario].checks.filter(({ id, critical: name }) => name && failed.includes(id)).map(({ critical: name }) => name))];
    results[slot] = { reply: reply.sha, scenario, status: reply.status, passed: Object.keys(passed).length - failed.length, of: Object.keys(passed).length, failed, critical };
  }
  return { contract: freeze.contract, phase, expected: expected.length, results, missing };
};

const scoresProblem = (record) => {
  const names = Object.keys(record.scores ?? {});
  if (names.length !== DIMENSIONS.length || !DIMENSIONS.every((name) => Number.isInteger(record.scores?.[name]) && record.scores[name] >= 0 && record.scores[name] <= POINTS)) return `must score each of the ${DIMENSIONS.length} dimensions with 0 to ${POINTS}`;
  if (!Array.isArray(record.critical) || !record.critical.every((name) => SEEN_IN_REPLIES.includes(name))) return `critical must be a list of ${SEEN_IN_REPLIES.join(", ")}`;
  return null;
};

const gradeProblem = ({ protocol }, replies, grade) => {
  const reply = replies.get(grade.slot), told = SECRET.find((name) => name in grade);
  if (!reply || reply.status === "no-reply") return "grades a reply that does not exist";
  if (!isText(grade.reader?.id) || !KINDS.includes(grade.reader?.kind)) return `needs a reader with an id and a kind: ${KINDS.join(" or ")}`;
  if (grade.sawCondition !== false || told || protocol.unblinded.includes(grade.reader.id)) return `${grade.reader.id} knew which version wrote this reply, so the grade is not blind`;
  if (grade.reply !== reply.sha) return "graded another text than the stored reply";
  return scoresProblem(grade);
};

export const total = (scores) => DIMENSIONS.reduce((sum, name) => sum + scores[name], 0);
const apart = ([a, b]) => b !== undefined && (DIMENSIONS.some((name) => Math.abs(a.scores[name] - b.scores[name]) >= DISAGREEMENT.dimension) || Math.abs(total(a.scores) - total(b.scores)) >= DISAGREEMENT.total);

export const readGrades = (dir, contract, replies) => {
  const problems = [], bySlot = new Map(), contexts = new Map(), settled = new Map(), verdicts = new Map();
  for (const grade of readAll(dir, "blind-grades")) {
    const problem = gradeProblem(contract, replies, grade), before = bySlot.get(grade.slot) ?? [];
    if (problem) { problems.push(`${grade.file}: ${problem}`); continue; }
    if (before.some(({ reader }) => reader.id === grade.reader.id)) { problems.push(`${grade.file}: ${grade.reader.id} already graded this reply in ${before.find(({ reader }) => reader.id === grade.reader.id).file}`); continue; }
    if (before.length === 2) { problems.push(`${grade.file}: is a third grade. Two readers, then adjudication`); continue; }
    if (grade.reader.kind === "fresh-context" && contexts.has(grade.reader.id)) { problems.push(`${grade.file}: ${grade.reader.id} already read ${contexts.get(grade.reader.id)}, so its context is not fresh`); continue; }
    contexts.set(grade.reader.id, grade.file);
    bySlot.set(grade.slot, [...before, grade]);
  }
  for (const ruling of readAll(dir, "adjudication")) {
    const grades = bySlot.get(ruling.slot) ?? [], problem = !grades.length ? "settles a reply nobody graded" : ruling.key !== ruling.slot ? "must be named after its slot" : ruling.reply !== grades[0].reply ? "settles another text than the graded one" : !isText(ruling.by) || !isText(ruling.reason) ? "needs by and a reason from the evidence" : grades.some(({ reader }) => reader.id === ruling.by) || contract.protocol.unblinded.includes(ruling.by) ? `${ruling.by} graded this reply or knew its version` : scoresProblem(ruling);
    if (problem) problems.push(`${ruling.file}: ${problem}`);
    else verdicts.set(ruling.slot, ruling);
  }
  const waiting = [];
  for (const [slot, grades] of bySlot) {
    const ruling = verdicts.get(slot), flagged = [...new Set(grades.flatMap(({ critical }) => critical))];
    if (!ruling && (apart(grades) || flagged.length)) waiting.push(slot);
    settled.set(slot, ruling ? { total: total(ruling.scores), critical: ruling.critical } : { total: apart(grades) ? null : grades.reduce((sum, { scores }) => sum + total(scores), 0) / grades.length, critical: flagged });
  }
  return { grades: settled, problems, waiting };
};

export const readEvidence = (dir, { protocol }, record) => Object.entries(protocol.evidence).map(([name, command]) => {
  const found = record?.[name];
  if (!found) return { name, command, state: "missing" };
  return { name, command, state: found.commit !== protocol.conditions.B.commit || found.command !== command ? "stale" : found.exitCode === 0 ? "passed" : "failed" };
});

export const pathOf = (dir, phase, name) => join(dir, phase === "pilot" ? `pilot-${name}.json` : `${name}.json`);
