const STEPS = {
  story: [["start", "where the person began"], ["turn", "what went wrong or surprised them"], ["after", "how it ended for them"]],
  study: [["did", "what the people in it did"], ["found", "what came out"], ["short", "where it falls short"]],
};
export const TOLD = { words: 45, long: 1500, sources: 3 };
const count = (text) => text.replace(/\]\([^)]*\)/g, "]").match(/[\p{L}\p{N}][\p{L}\p{N}’'-]*/gu)?.length ?? 0;
const said = (value, least) => typeof value === "string" && value.trim().length >= least;

export const toldFaults = ({ evidence, parts }) => {
  if (!Array.isArray(evidence)) return [];
  const faults = [];
  for (const item of evidence) {
    const name = `"${String(item?.quote).slice(0, 60)}"`;
    const part = parts.find((one) => said(item?.quote, 12) && one.includes(item.quote) && one.includes(`](${item.link})`)) ?? "";
    if (!said(item?.standing, 12)) faults.push(`${name} lacks "standing": who published it, and why a reader can trust them`);
    if (!said(item?.named, 3) || !part.includes(item.named)) faults.push(`${name} does not tell the reader who it was. Name the person, or who ran the study, in that part and in "named"`);
    const steps = item?.kind === "story" ? STEPS.story : STEPS.study;
    const missing = steps.filter(([step]) => !said(item?.told?.[step], 12) || !part.includes(item.told[step]));
    for (const [step, what] of missing) faults.push(`${name} leaves out ${what}. Write it, and copy the words into told.${step}`);
    if (missing.length) continue;
    const quotes = steps.map(([step]) => item.told[step]);
    if (new Set(quotes).size < quotes.length) faults.push(`${name} uses one passage for two steps of the telling`);
    const from = Math.min(...quotes.map((quote) => part.indexOf(quote)));
    const to = Math.max(...quotes.map((quote) => part.indexOf(quote) + quote.length));
    const telling = part.slice(from, to);
    if (count(telling) < TOLD.words) faults.push(`${name} is told in ${count(telling)} words. A reader needs at least ${TOLD.words} to follow it`);
    if (item.kind !== "story" && !/\d/.test(item.told.did)) faults.push(`${name} does not say how many took part. Put the number into the words of told.did`);
  }
  const surname = (item) => String(item?.named ?? "").trim().split(/\s+/).at(-1);
  const names = [...new Set(evidence.map(surname))].filter((name) => name.length > 2 || /^\p{Lu}\p{Ll}$/u.test(name));
  const held = (paragraph, name) => new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u").test(paragraph);
  for (const paragraph of parts.join("\n\n").split(/\n\s*\n/)) {
    const people = names.filter((name) => held(paragraph.replace(/\]\([^)]*\)/g, "]"), name));
    if (people.length > 1) faults.push(`"${paragraph.trim().slice(0, 60)}" tells of ${people.join(" and ")} in one paragraph. Finish one before the next, or cut one`);
  }
  const length = count(parts.join("\n"));
  if (length >= TOLD.long && evidence.length < TOLD.sources) faults.push(`${evidence.length} told in a page of ${length} words. From ${TOLD.long} words on, tell at least ${TOLD.sources} stories and studies`);
  return faults;
};
