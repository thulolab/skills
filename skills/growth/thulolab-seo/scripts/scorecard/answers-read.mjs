import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { ownsUrl } from "./config.mjs";
import { envelope, missing, reason } from "./contract.mjs";
import { panelDigest, panelProblems, readPrompts } from "./prompts.mjs";
import { byText, digest, holdsSecret, InvalidData, isMoment, readJson, readJsonOr } from "./util.mjs";

export const LOSSES = ["not in the running", "open ground", "cited not picked", "named not picked", "wrong facts"];
export const FIXES = ["OWN", "CLAIM", "CORRECT", "EARN"];
const SETTINGS = ["surface", "locale", "signedIn", "context", "method"];
const ANSWERS = ["yes", "no", "unknown"];
const CHECKS = 5;
const RAW = /"(?:conversation_id|message_id|mapping)"\s*:/;
export const keyOf = (c) => `${c.engine}/${c.prompt}/${c.sample}`;
const isUrl = (text) => { try { return ["http:", "https:"].includes(new URL(text).protocol); } catch { return false; } };

export function planned(engines, prompts, buyers, repeats) {
  return engines.flatMap((engine) => [...prompts.keys()].flatMap((prompt) => Array.from({ length: buyers.includes(prompt) ? 1 + repeats : 1 }, (_, i) => ({ engine, prompt, sample: i + 1 }))));
}

export function textProblems(text) {
  const out = [];
  if (text.trim().length < 200) out.push(`only ${text.trim().length} characters, which is not a whole answer`);
  if (text.includes("\ufffd") || RAW.test(text)) out.push("holds raw or corrupt response data");
  if (holdsSecret(text)) out.push("holds a session token. Remove it before committing");
  return out;
}

export function captureProblems(audit, { prompts, textOf, used = new Map(), now = null }) {
  const out = [], ids = new Set(), keys = new Set();
  for (const c of audit.captures ?? []) {
    const at = keyOf(c), bad = (text) => out.push(`${at}: ${text}`);
    if (typeof c.id !== "string" || c.id.length < 6) bad("has no capture id");
    if (ids.has(c.id)) bad(`reuses the capture ${c.id}`);
    if (used.has(c.id)) bad(`reuses the capture ${c.id} of ${used.get(c.id)}`);
    if (keys.has(at)) bad("is captured twice. Give the second one its own sample number");
    ids.add(c.id);
    keys.add(at);
    if (!audit.engines?.[c.engine]) bad("belongs to an engine whose settings are not recorded");
    if (!prompts.has(c.prompt)) bad("answers a prompt that prompts.md does not have");
    if (!Number.isInteger(c.sample) || c.sample < 1) bad("sample must be 1 or more");
    if (!isMoment(c.capturedAt) || (now && Date.parse(c.capturedAt) > Date.parse(now))) bad("capturedAt must be the time of the answer, and not in the future");
    const urls = [...(c.links ?? []), ...(c.trace?.urls ?? [])];
    for (const url of urls) if (!isUrl(url)) bad(`${JSON.stringify(url)} is not a web address`);
    if (typeof c.trace?.complete !== "boolean" || !Array.isArray(c.trace.urls)) bad("trace must be { complete, urls }");
    if (urls.some(holdsSecret)) bad("a link holds a session token. Remove it");
    const text = textOf(c);
    if (text === null) bad("its answer file does not exist");
    else for (const problem of textProblems(text)) bad(problem);
  }
  for (const m of audit.missing ?? []) {
    if (typeof m.reason !== "string" || !m.reason.trim()) out.push(`${keyOf(m)}: missing without a reason`);
    if (keys.has(keyOf(m))) out.push(`${keyOf(m)}: captured and also listed as missing`);
  }
  for (const [engine, s] of Object.entries(audit.engines ?? {})) for (const key of SETTINGS) if (s?.[key] === undefined) out.push(`${engine}: the setting ${key} is not recorded`);
  return out;
}

const normal = (text) => text.normalize("NFC").replace(/\s+/g, " ").trim();
export const fileText = (folder) => (c) => {
  const path = resolve(folder, c.file ?? "");
  return path.startsWith(resolve(folder) + sep) && existsSync(path) ? readFileSync(path, "utf8") : null;
};
const audits = (dir) => (existsSync(dir) ? readdirSync(dir).filter((name) => /^answers-/.test(name) && existsSync(join(dir, name, "audit.json"))).sort() : []);

export const personOf = (name) => (typeof name === "string" ? normal(name).toLowerCase() : "");

export function review(folder, captures) {
  const file = readJsonOr(join(folder, "review.json"), null);
  const none = (why) => ({ labels: {}, reviewer: null, pending: why, conflicts: [], problems: [] });
  if (!file) return none("nobody has read the answers yet");
  const problems = [], byId = new Map(captures.map((c) => [c.id, c]));
  if (file.version !== 1 || typeof file.labels !== "object") throw new InvalidData("review.json must be { version: 1, reviewer, freshContext, date, labels, checks }");
  if (!personOf(file.reviewer) || !isMoment(file.date)) problems.push("review.json needs a reviewer and a date");
  for (const [id, l] of Object.entries(file.labels)) {
    if (!byId.has(id)) { problems.push(`review.json labels ${id}, which is not a capture of this audit`); continue; }
    for (const key of ["named", "recommended"]) if (!ANSWERS.includes(l[key])) problems.push(`review.json ${id}: ${key} must be yes, no or unknown`);
    if (l.recommended === "yes" && l.named !== "yes") problems.push(`review.json ${id}: recommended without being named`);
    if (l.collision && l.named === "yes") problems.push(`review.json ${id}: the name belongs to something else, so named must be no`);
    if (l.loss && !LOSSES.includes(l.loss)) problems.push(`review.json ${id}: the loss must be one of ${LOSSES.join(", ")}`);
  }
  const marks = [...(file.resolutions ?? []).map((r) => ["resolution", r.capture, r.measure, r.value]), ...(file.checks ?? []).flatMap((k) => ["named", "recommended", "cited"].filter((m) => k[m] !== undefined).map((m) => ["check", k.capture, m, k[m]]))];
  for (const [kind, capture, measure, value] of marks) if (!ANSWERS.includes(value)) problems.push(`review.json ${kind} of ${capture}: ${measure} must be yes, no or unknown`);
  if (problems.length) return { ...none("the review file has errors"), problems };
  if (file.freshContext !== true) return none("the reviewer did not start in a fresh context window");
  const settled = new Map((file.resolutions ?? []).toReversed().map((r) => [`${r.capture}/${r.measure}`, r.value]));
  const conflicts = [], labels = {};
  for (const [id, l] of Object.entries(file.labels)) labels[id] = { ...l };
  const checks = (file.checks ?? []).filter((k) => file.labels[k.capture] && personOf(k.by) && personOf(k.by) !== personOf(file.reviewer));
  for (const k of checks) for (const measure of ["named", "recommended", "cited"]) {
    const first = file.labels[k.capture][measure];
    if (k[measure] === undefined || first === undefined || k[measure] === first) continue;
    const value = settled.get(`${k.capture}/${measure}`);
    if (value === undefined) conflicts.push({ capture: k.capture, measure, first, second: k[measure] });
    labels[k.capture][measure] = value ?? "unknown";
  }
  const labelled = Object.keys(file.labels), checked = new Set(checks.map((k) => k.capture));
  const need = Math.min(CHECKS, labelled.length), engines = new Set(labelled.map((id) => byId.get(id).engine)), seen = new Set([...checked].map((id) => byId.get(id).engine));
  const outcomes = (list) => new Set(list.map((id) => file.labels[id].recommended));
  const wide = outcomes(labelled).size <= need && engines.size <= need;
  if (checked.size < need) return none(`${checked.size} of ${need} labels were checked by a second reader`);
  if (wide && ([...engines].some((e) => !seen.has(e)) || [...outcomes(labelled)].some((o) => !outcomes([...checked]).has(o)))) return none("the checked labels do not cover every engine and outcome");
  return { labels, reviewer: file.reviewer, pending: null, conflicts, problems: [] };
}

function assertions(folder, captures, textOf) {
  const file = readJsonOr(join(folder, "facts.json"), { version: 1, assertions: [] });
  const problems = [];
  const list = (file.assertions ?? []).map((a, i) => {
    const at = `facts.json ${a.id ?? i + 1}`, capture = captures.find((c) => c.id === a.capture);
    if (!capture) problems.push(`${at}: names no capture of this audit`);
    else if (!a.span || !normal(textOf(capture)).includes(normal(a.span))) problems.push(`${at}: its span is not in the answer`);
    for (const c of a.citations ?? []) if (!isUrl(c.url) || !["supported", "contradicted", "insufficient", "unchecked"].includes(c.support) || (c.support !== "unchecked" && (!c.passage || !isMoment(c.date)))) problems.push(`${at}: a citation needs url, passage, date and supported, contradicted, insufficient or unchecked`);
    if (!["correct", "wrong", "outdated", "unchecked"].includes(a.truth?.status)) problems.push(`${at}: truth.status must be correct, wrong, outdated or unchecked`);
    else if (a.truth.status !== "unchecked" && (!isUrl(a.truth.evidenceUrl ?? "") || !isMoment(a.truth.date))) problems.push(`${at}: the current fact needs an evidenceUrl and a date`);
    if (["wrong", "outdated"].includes(a.truth?.status) && !(a.correction && a.owner)) problems.push(`${at}: a wrong fact needs a correction and an owner`);
    return { id: a.id ?? `fact-${i + 1}`, capture: a.capture, span: a.span, citations: a.citations ?? [], truth: a.truth, correction: a.correction ?? null, owner: a.owner ?? null };
  });
  return { list, problems };
}

export function fixesOf(folder, prompts) {
  const file = readJsonOr(join(folder, "fixes.json"), { version: 1, fixes: [], reasons: [] });
  const problems = [];
  for (const f of file.fixes ?? []) {
    if (!FIXES.includes(f.type)) problems.push(`fixes.json ${f.id}: type must be ${FIXES.join(", ")}`);
    for (const key of ["id", "action", "evidence", "owner"]) if (!f[key]) problems.push(`fixes.json ${f.id ?? "?"}: ${key} is missing`);
    for (const key of ["ship", "recheck"]) if (f[key] !== null && !isMoment(f[key])) problems.push(`fixes.json ${f.id}: ${key} must be a date or null`);
    for (const p of f.prompts ?? []) if (!prompts.has(p)) problems.push(`fixes.json ${f.id}: names the unknown prompt ${p}`);
  }
  for (const r of file.reasons ?? []) if (!prompts.has(r.prompt) || typeof r.reason !== "string" || !r.reason.trim()) problems.push("fixes.json: a reason needs a known prompt and a text");
  return { fixes: file.fixes ?? [], reasons: file.reasons ?? [], problems };
}

export function collectAnswers({ config, base, now }) {
  const basis = { source: "answers", site: config.site, provider: "ai-assistants", scope: "frozen-panel", collectedAt: now };
  const dir = resolve(base, config.answers.dir);
  try {
    const all = audits(dir);
    if (!all.length || !existsSync(join(dir, "prompts.md"))) return missing(basis, "unavailable", [reason("no-audit", `${config.answers.dir} holds no recorded audit`, "Run make scorecard-refresh AUDIT=<date> and answer the paste packs.")]);
    const name = all.at(-1), folder = join(dir, name);
    const audit = readJson(join(folder, "audit.json"), `${name}/audit.json`);
    const problems = [], textOf = fileText(folder);
    const prompts = readPrompts(join(dir, "prompts.md"), (where, text) => problems.push(text));
    const used = new Map(all.slice(0, -1).flatMap((other) => (readJson(join(dir, other, "audit.json")).captures ?? []).map((c) => [c.id, other])));
    if (audit.version !== 1) problems.push(`audit.json has version ${audit.version}, this version reads 1`);
    if (audit.wrapper !== config.answers.wrapper) problems.push("the audit used another wrapper than answers.wrapper");
    if (audit.panel !== panelDigest(prompts, audit.wrapper)) problems.push("prompts.md changed after the panel was frozen");
    for (const engine of Object.keys(audit.engines ?? {})) if (!config.answers.engines.includes(engine)) problems.push(`${engine} is not in answers.engines`);
    problems.push(...panelProblems(prompts, config), ...captureProblems(audit, { prompts, textOf, used, now }));
    if (problems.length) throw new InvalidData(`${name}: ${problems.join("; ")}`);
    const read = review(folder, audit.captures), facts = assertions(folder, audit.captures, textOf), fixes = fixesOf(folder, prompts);
    const wrong = [...read.problems, ...facts.problems, ...fixes.problems];
    if (wrong.length) throw new InvalidData(`${name}: ${wrong.join("; ")}`);
    const reasons = [], conflicts = [...read.conflicts];
    const have = new Set(audit.captures.map(keyOf)), excused = new Map((audit.missing ?? []).map((m) => [keyOf(m), m.reason]));
    const started = new Set([...audit.captures, ...(audit.missing ?? [])].map((c) => c.engine));
    const idle = config.answers.engines.filter((e) => !started.has(e));
    if (idle.length) reasons.push(reason("engine-not-run", `${idle.join(", ")} ${idle.length > 1 ? "have" : "has"} no answers in this audit`, "Run make scorecard-refresh, or take the engine out of answers.engines."));
    const plan = planned([...started], prompts, config.answers.buyers, config.answers.repeats);
    const silent = plan.filter((p) => !have.has(keyOf(p)) && !excused.has(keyOf(p)));
    if (silent.length) throw new InvalidData(`${name}: ${silent.length} answers have no capture and no reason, first ${keyOf(silent[0])}`);
    const captures = audit.captures.map((c) => {
      const label = read.labels[c.id];
      const linked = c.links === null || c.links === undefined ? "unknown" : c.links.some((u) => ownsUrl(config, u)) ? "yes" : "no";
      const settled = label?.cited !== undefined && label.cited !== linked && linked !== "unknown";
      if (settled) conflicts.push({ capture: c.id, measure: "cited", first: linked, second: label.cited });
      return {
        id: c.id, engine: c.engine, prompt: c.prompt, sample: c.sample, capturedAt: c.capturedAt, model: c.model ?? audit.engines[c.engine].model ?? null, context: c.context ?? audit.engines[c.engine].context, file: `${name}/${c.file}`, text: digest(normal(textOf(c)), 16),
        retrieved: c.trace.urls.some((u) => ownsUrl(config, u)) ? "yes" : c.trace.complete ? "no" : "unknown", cited: settled ? "unknown" : linked, named: label?.named ?? "unknown", recommended: label?.recommended ?? "unknown",
        loss: label?.loss ?? null, competitors: label?.competitors ?? [], traceComplete: c.trace.complete,
      };
    });
    if (excused.size) reasons.push(reason("not-run", `${excused.size} planned answers were not captured: ${[...new Set(excused.values())].slice(0, 3).join("; ")}`, "Answer the paste packs, then run make scorecard-refresh with the same AUDIT."));
    if (read.pending) reasons.push(reason("unreviewed", `named and recommended are pending: ${read.pending}`, "Have a reviewer read every answer in a fresh context window, then have someone else check five labels."));
    const unlabelled = read.pending ? 0 : captures.filter((c) => !read.labels[c.id]).length;
    if (unlabelled) reasons.push(reason("unlabelled", `${unlabelled} answers have no label`, "Label them in review.json."));
    if (conflicts.length) reasons.push(reason("conflicts", `${conflicts.length === 1 ? "1 label disagrees and counts" : `${conflicts.length} labels disagree and count`} as unknown`, "Read the answer again and record the outcome under resolutions in review.json."));
    if (config.answers.buyers.length !== 10) reasons.push(reason("buyers", `${config.answers.buyers.length} buyer prompts are chosen, the method uses 10`, "Choose ten prompts closest to buying before the next audit."));
    const times = captures.map((c) => c.capturedAt).sort(byText);
    const rows = { audit: audit.audit, panel: audit.panel, wrapper: audit.wrapper, prompts: [...prompts.values()], buyers: config.answers.buyers, repeats: config.answers.repeats, engines: audit.engines, captures, missing: audit.missing ?? [], reviewer: read.reviewer, conflicts, facts: facts.list, fixes: fixes.fixes, excuses: fixes.reasons };
    if (!captures.length) return missing(basis, "unavailable", reasons);
    return envelope({ ...basis, observedAt: times[0], window: { start: times[0].slice(0, 10), end: times.at(-1).slice(0, 10) }, method: `audit ${audit.audit}`, status: reasons.length ? "partial" : "complete", reasons, rows });
  } catch (error) {
    if (!(error instanceof InvalidData)) throw error;
    return missing(basis, "invalid", [reason("invalid-audit", error.message, "Correct the audit files and run again.")]);
  }
}
