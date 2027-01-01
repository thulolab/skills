import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { askClaude, CLAUDE_SETTINGS, urlsIn } from "./answers-claude.mjs";
import { captureProblems, keyOf, planned, textProblems } from "./answers-read.mjs";
import { budget } from "./budget.mjs";
import { panelDigest, panelProblems, readPrompts } from "./prompts.mjs";
import { InvalidData, readJson, readJsonOr, stable, UsageError, writeJson } from "./util.mjs";

const PLACES = { chatgpt: "https://chatgpt.com/?hints=search", perplexity: "https://www.perplexity.ai/", gemini: "https://gemini.google.com/app", "google-ai-mode": "https://www.google.com/ai", copilot: "https://copilot.microsoft.com/", claude: "https://claude.ai/new" };
const WAITING = "waiting for the paste pack", NOT_YET = "not asked yet";
const wrap = (wrapper, prompt) => wrapper.split("{prompt}").join(prompt);
const fileOf = (c) => `${c.engine}/${c.prompt}${c.sample > 1 ? `-s${c.sample}` : ""}.md`;

function openAudit(dir, id, prompts, config) {
  const folder = join(dir, `answers-${id}`), path = join(folder, "audit.json");
  const audit = readJsonOr(path, { version: 1, audit: id, wrapper: config.answers.wrapper, panel: panelDigest(prompts, config.answers.wrapper), engines: {}, captures: [], missing: [] });
  if (audit.wrapper !== config.answers.wrapper || audit.panel !== panelDigest(prompts, audit.wrapper)) throw new InvalidData(`audit ${id} was frozen with other prompts or another wrapper. Start a new audit id.`);
  return { folder, path, audit };
}

function store(at, capture, prompt, text) {
  const file = fileOf(capture), path = join(at.folder, file);
  mkdirSync(dirname(path), { recursive: true });
  const links = capture.links?.length ? `\n\n## Links in the answer\n\n${capture.links.map((u) => `- ${u}`).join("\n")}` : "";
  writeFileSync(path, `# ${prompt}\n\n${capture.engine}, ${capture.capturedAt}, capture ${capture.id}\n\n${text.trim()}${links}\n`);
  at.audit.captures.push({ ...capture, file });
  at.audit.missing = at.audit.missing.filter((m) => keyOf(m) !== keyOf(capture));
  writeJson(at.path, at.audit, 0o644);
}

function writePack(folder, engine, slots, prompts, config) {
  const path = join(folder, "responses.json");
  const old = readJsonOr(path, null);
  const settings = old?.settings ?? { surface: PLACES[engine], model: null, locale: config.answers.locale, signedIn: null, context: "fresh", method: "paste" };
  const known = new Map((old?.responses ?? []).map((r) => [`${r.prompt}/${r.sample}`, r]));
  const responses = slots.map((s) => known.get(`${s.prompt}/${s.sample}`) ?? { prompt: s.prompt, sample: s.sample, capture: randomUUID(), capturedAt: null, text: "", links: [], trace: { complete: false, urls: [] }, missing: "" });
  const extra = [...known.values()].filter((r) => (r.text?.trim() || r.missing?.trim()) && !slots.some((s) => s.prompt === r.prompt && s.sample === r.sample));
  writeJson(path, { version: 1, engine, settings, responses: [...responses, ...extra] });
  const lines = slots.map((s) => `## ${s.prompt}, sample ${s.sample}\n\n\`\`\`text\n${wrap(config.answers.wrapper, prompts.get(s.prompt).prompt)}\n\`\`\``);
  writeFileSync(join(folder, "pack.md"), `# ${engine} paste pack\n\nOpen ${PLACES[engine]}. Start a new chat for every prompt, attach nothing and send no follow-up. Paste each prompt exactly.\n\nIn responses.json fill settings.signedIn (true or false), settings.model when the page shows it, then for each answer: text, capturedAt, and every link the answer shows. Set trace.complete to true only when you can see every page the search returned, and list those pages in trace.urls. When an answer cannot be had, leave text empty and write the reason in missing.\n\n${lines.join("\n\n")}\n`);
  return path;
}

function takeResponses(at, path, prompts) {
  const pack = readJson(path), have = new Set(at.audit.captures.map(keyOf)), reasons = new Map(), ready = [];
  for (const r of pack.responses) {
    const slot = { engine: pack.engine, prompt: r.prompt, sample: r.sample };
    if (have.has(keyOf(slot))) continue;
    if (!r.text?.trim()) { reasons.set(keyOf(slot), r.missing?.trim() || WAITING); continue; }
    ready.push({ text: r.text, capture: { id: r.capture, ...slot, capturedAt: r.capturedAt, links: Array.isArray(r.links) ? [...new Set([...r.links, ...urlsIn(r.text)])] : null, trace: r.trace, model: pack.settings.model, ...(r.context ? { context: r.context } : {}) } });
  }
  if (ready.length) {
    const texts = new Map(ready.map((r) => [r.capture, r.text])), used = new Map(at.audit.captures.map((c) => [c.id, keyOf(c)]));
    const problems = captureProblems({ engines: { [pack.engine]: pack.settings }, captures: ready.map((r) => r.capture) }, { prompts, used, textOf: (c) => texts.get(c) });
    if (typeof pack.settings.signedIn !== "boolean") problems.push("settings.signedIn must be true or false");
    if (at.audit.captures.some((c) => c.engine === pack.engine) && stable(at.audit.engines[pack.engine]) !== stable(pack.settings)) problems.push("the settings differ from the answers already taken. Start a new audit id");
    if (problems.length) throw new InvalidData(`${path}: ${problems.join("; ")}`);
  }
  if (!at.audit.captures.some((c) => c.engine === pack.engine)) at.audit.engines[pack.engine] = pack.settings;
  for (const r of ready) store(at, r.capture, prompts.get(r.capture.prompt).prompt, r.text);
  return { taken: ready.length, reasons };
}

async function collectClaude(at, slots, prompts, config, ledger, say, ask) {
  const reasons = new Map();
  if (!at.audit.captures.some((c) => c.engine === "claude")) at.audit.engines.claude = { ...CLAUDE_SETTINGS, locale: config.answers.locale };
  let stopped = null;
  for (const slot of slots) {
    const key = keyOf(slot);
    while (true) {
      const go = stopped ?? ledger.begin(key);
      if (!go.ok) { reasons.set(key, `not asked: ${go.text}`); if (["usd", "prompts", "halt"].includes(go.code)) stopped = go; break; }
      say(`asking claude ${key}`);
      const got = await ask(wrap(config.answers.wrapper, prompts.get(slot.prompt).prompt), config.budgets.usdPerCall);
      if (!got.ok && got.usd === 0) {
        ledger.release(key, got.outcome);
        stopped = { ok: false, code: "stopped", text: `claude ${got.outcome}` };
        reasons.set(key, `not asked: ${stopped.text}`);
        break;
      }
      const whole = got.ok && !textProblems(got.text).length;
      if (whole) store(at, { id: randomUUID(), ...slot, capturedAt: new Date().toISOString(), links: urlsIn(got.text), trace: got.trace, model: got.model }, prompts.get(slot.prompt).prompt, got.text);
      ledger.finish(key, { usd: got.usd, ok: whole, outcome: got.ok && !whole ? "not a whole answer" : got.outcome });
      if (whole) break;
      reasons.set(key, `claude: ${got.ok ? "not a whole answer" : got.outcome}`);
    }
  }
  return reasons;
}

export async function refreshAnswers({ config, base, state, audit: id, offline, say, ask = askClaude }) {
  if (!/^\d{4}-\d\d-\d\d[a-z0-9-]*$/.test(id)) throw new UsageError(`--audit must start with a date such as 2027-01-05, not ${JSON.stringify(id)}`);
  const dir = resolve(base, config.answers.dir), promptsFile = join(dir, "prompts.md");
  if (!existsSync(promptsFile)) throw new InvalidData(`${promptsFile} does not exist. Write the prompt set first, as in AEO.md.`);
  const problems = [];
  const prompts = readPrompts(promptsFile, (where, text) => problems.push(text));
  problems.push(...panelProblems(prompts, config));
  if (problems.length) throw new InvalidData(`${promptsFile}: ${problems.join("; ")}`);
  const at = openAudit(dir, id, prompts, config);
  const have = () => new Set(at.audit.captures.map(keyOf));
  const reasons = new Map(), packs = [];
  const before = have(), excused = new Map(at.audit.missing.map((m) => [keyOf(m), m]));
  at.audit.missing = planned(config.answers.engines, prompts, config.answers.buyers, config.answers.repeats).filter((s) => !before.has(keyOf(s))).map((s) => excused.get(keyOf(s)) ?? { ...s, reason: NOT_YET });
  if (at.audit.captures.length) writeJson(at.path, at.audit, 0o644);
  const ledger = budget(join(state, "audits", `${id}.json`), config.budgets);
  for (const engine of config.answers.engines) {
    const slots = planned([engine], prompts, config.answers.buyers, config.answers.repeats);
    const pasted = at.audit.captures.some((c) => c.engine === engine) && at.audit.engines[engine].method !== CLAUDE_SETTINGS.method;
    if (engine === "claude" && ledger.allowed && !offline && !pasted) {
      for (const [k, v] of await collectClaude(at, slots.filter((s) => !have().has(keyOf(s))), prompts, config, ledger, say, ask)) reasons.set(k, v);
      continue;
    }
    if (engine === "claude" && !pasted && at.audit.captures.some((c) => c.engine === "claude")) { for (const s of slots) reasons.set(keyOf(s), "not asked: no paid calls in this run"); continue; }
    const folder = join(base, "seo/scorecard/answers", id, engine);
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    const path = writePack(folder, engine, slots, prompts, config);
    const got = takeResponses(at, path, prompts);
    if (got.taken) say(`${engine}: took ${got.taken} answers from the pack`);
    for (const [k, v] of got.reasons) reasons.set(k, v);
    if ([...got.reasons.values()].includes(WAITING)) packs.push(join(folder, "pack.md"));
  }
  const done = have();
  at.audit.missing = [...reasons].filter(([key]) => !done.has(key)).map(([key, why]) => { const [engine, prompt, sample] = key.split("/"); return { engine, prompt, sample: Number(sample), reason: why }; });
  mkdirSync(at.folder, { recursive: true });
  writeJson(at.path, at.audit, 0o644);
  return { folder: at.folder, captured: at.audit.captures.length, missing: at.audit.missing.length, packs, committed: ledger.committed() };
}
