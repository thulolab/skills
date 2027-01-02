const PARTS = [["what", "what this is, in plain words"], ["why", "why people do it or need it"], ["who", "who it is for"], ["trust", "what it rests on: what happened to people who did it, or what was measured"]];
const PAST = [["began", "where it comes from and when it began"], ["changed", "how it came to be what people do now"]];
const MAKER = /\b(?:we|i)(?:[’']re|[’']m| are| am) (?:an? |the )?(?:[\w-]+ ){0,4}(?:studio|team|company|startup|developers?|makers?|app)\b|\bour (?:own )?(?:app|studio|team|company)\b|\bwe(?:[’']re| are) (?:making|building) /i;
const PREFACE_WORDS = 100;
const OPENING_WORDS = 250;
const said = (value, floor = 12) => typeof value === "string" && value.trim().length >= floor;
const NOT_PROSE = /^\s*(?:>|\||!|\{\{|<|[-*] |\d+\. )/;

const partsOf = (body) => {
  const parts = body.trim().split(/^(?=## )/m);
  return parts[0].startsWith("## ") ? ["", ...parts] : parts;
};
const proseWords = (text) => text.replace(/^#{1,6} .*$/gm, "\n").split(/\n\s*\n/).filter((block) => !NOT_PROSE.test(block)).join(" ").replace(/\]\([^)]*\)/g, "]").split(/\s+/).filter(Boolean).length;
const missing = (field, parts, given, text, place) => parts.filter(([part]) => !said(given?.[part]) || !text.includes(given[part]))
  .map(([part, what]) => `nothing ${place} says ${what}. Write it there, and copy the words into ${field}.${part}`);
const doubled = (field, parts, given) => (new Set(parts.map(([part]) => given[part])).size < parts.length ? [`one passage stands for two parts of the ${field}`] : []);

export const prefaceFaults = (body) => {
  const [preface, first] = partsOf(body);
  if (!first) return [];
  const before = proseWords(preface);
  if (!before) return [`starts on the heading "${first.split("\n")[0].slice(3).trim()}". Introduce the subject in prose first: what it is, why people do it, who it is for and what happened to people who did it`];
  const maker = MAKER.exec(preface);
  if (maker) return [`introduces its maker: "${maker[0].trim()}". The preface is about the subject and the reader. Take it out`];
  if (before < PREFACE_WORDS) return [`${before} words before the first heading, the floor is ${PREFACE_WORDS}. That is a lead, not a preface`];
  const both = proseWords(preface + first);
  return both < OPENING_WORDS ? [`${both} words before the second heading, the floor is ${OPENING_WORDS}. Tell the background: where it comes from, when it began, how it came to today`] : [];
};

export const openingFaults = ({ opening, background, body }) => {
  const [preface, first = ""] = partsOf(body);
  const intro = missing("opening", PARTS, opening, preface, "before the first heading");
  const past = said(background?.none, 30) ? [] : missing("background", PAST, background, preface + first, "before the second heading");
  return [
    ...(intro.length ? intro : doubled("opening", PARTS, opening)),
    ...(past.length || said(background?.none, 30) ? past : doubled("background", PAST, background)),
  ];
};
