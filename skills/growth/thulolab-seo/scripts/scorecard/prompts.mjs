import { readFileSync } from "node:fs";
import { classifier, phraseKey, tokens, visible } from "./brand.mjs";
import { digest } from "./util.mjs";

const COLUMNS = ["id", "prompt", "type", "words", "lang"];

export function readPrompts(path, fail) {
  const prompts = new Map();
  let header = null;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
    if (cells[0] === "id") header = cells;
    else if (/^[pb]\d+$/.test(cells[0])) {
      if (prompts.has(cells[0])) fail(path, `${cells[0]} appears twice`);
      prompts.set(cells[0], Object.fromEntries((header ?? COLUMNS).map((name, index) => [name, cells[index] ?? ""])));
    }
  }
  return prompts;
}

export const panelDigest = (prompts, wrapper) => digest([wrapper, [...prompts.values()].map((p) => [p.id, visible(p.prompt)]).sort((a, b) => (a[0] < b[0] ? -1 : 1))], 16);
const says = (text, phrase, language) => ("\u0000" + phraseKey(text, language) + "\u0000").includes("\u0000" + phraseKey(phrase, language) + "\u0000");

export function panelProblems(prompts, config) {
  const out = [];
  const ids = [...prompts.keys()], plain = ids.filter((id) => id.startsWith("p")), branded = ids.filter((id) => id.startsWith("b"));
  const { unbranded: [low, high], branded: about } = config.answers.panel;
  if (plain.length < low || plain.length > high) out.push(`the panel has ${plain.length} unbranded prompts, it needs ${low} to ${high}`);
  if (Math.abs(branded.length - about) > 2) out.push(`the panel has ${branded.length} branded prompts, it needs about ${about}`);
  for (const id of config.answers.buyers) if (!prompts.has(id)) out.push(`answers.buyers names ${id}, which prompts.md does not have`);
  const aliases = config.brand?.aliases ?? [];
  const brand = classifier({ aliases, exclude: config.brand?.exclude ?? [] }, config.language);
  const wordy = aliases.some((a) => a.ambiguous);
  const texts = new Map();
  for (const [id, row] of prompts) {
    const key = tokens(row.prompt, config.language).join(" ");
    if (texts.has(key)) out.push(`${id} asks the same as ${texts.get(key)}`);
    texts.set(key, id);
    if (id.startsWith("p") && !/^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(row.lang ?? "")) out.push(`${id} has the language ${JSON.stringify(row.lang ?? "")}, which is not a language code`);
    const kind = brand.classify(row.prompt);
    if (id.startsWith("p") && kind === "branded") out.push(`${id} names the brand and is counted as unbranded`);
    if (id.startsWith("b") && wordy && kind === "unknown" && !(row.qualifier && says(row.prompt, row.qualifier, config.language))) out.push(`${id} uses a brand name that is an ordinary word. Put a qualifier in the prompt and in a qualifier column`);
    for (const c of config.answers.competitors) if (c.qualifier && [c.name, ...(c.aliases ?? [])].some((n) => says(row.prompt, n, config.language)) && !says(row.prompt, c.qualifier, config.language)) out.push(`${id} names ${c.name} without its qualifier ${JSON.stringify(c.qualifier)}`);
  }
  return out;
}
