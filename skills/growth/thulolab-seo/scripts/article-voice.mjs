const LESSON = [
  /\b(?:one|two|three|four|five|a few|several) (?:verses?|lines?) (?:earlier|later|before|after|on)\b/gi,
  /\b(?:in|by|from|at|and) verses? \d+|\bvery next verse\b|\b(?:earlier|later) in (?:the|this|that) (?:same )?(?:psalm|chapter|letter|verse|book)\b|\bthe heading of\b/gi,
  /\b(?:look at (?:the|what)|notice|note that|read (?:it|on|the|this|that|those|these) (?:again|once more|to|beside|with)|consider (?:the|how|what)|the order (?:is|of)|the point (?:is|of)|in other words|that is to say|this is why|it is worth)\b/gi,
  /["“][^"”]{2,40}["”] (?:here )?(?:is an? (?:old|older) |means?\b|meant\b|is the right word|is asking|comes from|does(?:n['’]t| not) (?:have to )?mean)|\bin (?:Greek|Hebrew|Latin)\b|\bthe (?:Greek|Hebrew) (?:word|verb)\b|\bold English\b|\bhere means\b/gi,
];
const LESSON_MAX = 4;
const PACE_MAX = 14;
const TWICE_MAX = 2;
const JOINED_MIN = 0.45;
const STOPS_MAX = 4;
const PIECES_MAX = 4;

export const checkVoice = (plain, prose, fail) => {
  const count = (text) => (text.match(/[\p{L}\p{N}'’]+/gu) ?? []).length;
  const lines = /^(?:#|\||[-*] |\d+\. |\{\{(?!pray )).*$/gm;
  const own = plain.replace(lines, "").replace(/\{\{(?:q [^|}]*\||pray )|\}\}/g, "");
  const words = count(own);
  if (words < 200) return;
  const sentences = own.split(/(?<=[.!?:]["”]?)\s+/).filter((part) => /\p{Ll}/u.test(part));
  const pace = words / sentences.length;
  if (pace > PACE_MAX) fail("voice", `${pace.toFixed(1)} words in a sentence on average, the limit is ${PACE_MAX}. Say one thing at a time`);
  const per = (marks) => (1000 * (marks ?? []).length) / words;
  const stops = per(own.match(/;|:(?=\s+\p{Ll})/gu));
  if (stops > STOPS_MAX) fail("voice", `${stops.toFixed(1)} semicolons and colons inside sentences in 1,000 words, the limit is ${STOPS_MAX}. Nobody hears a semicolon: start a new sentence, or join it with and, but or so`);
  const pieces = per(prose.replace(lines, "").match(/(?<!\*)\*[^*\n]{3,}\*(?!\*)|\{\{q /g));
  if (pieces > PIECES_MAX) fail("voice", `${pieces.toFixed(1)} pieces of the quotation picked out in 1,000 words, the limit is ${PIECES_MAX}. It is on the page already: tell what happened instead of going through its words`);
  const joined = sentences.filter((part) => /\b(?:and|but|so)\b/i.test(part)).length / sentences.length;
  if (per(own.match(/\bthe\b/gi)) > 10 && joined < JOINED_MIN) fail("voice", `${Math.round(100 * joined)}% of the sentences are joined with and, but or so, the least is ${100 * JOINED_MIN}%. It reads as separate statements, not as someone telling it`);
  const found = LESSON.flatMap((pattern) => own.match(pattern) ?? []);
  const rate = (1000 * found.length) / words;
  if (rate > LESSON_MAX) fail("voice", `sounds like a lesson: ${rate.toFixed(1)} remarks about the text in 1,000 words, the limit is ${LESSON_MAX}. Tell what happened instead of: ${[...new Set(found)].slice(0, 8).join(" | ")}`);
};

export const checkListener = ({ listener, staff, textHash, heads, directory, fail, id, words }) => {
  if (!listener) return fail("listener", `no listener*.json in ${directory}. Someone new hears the page once and tells it back`);
  if (!id(listener.by) || staff.includes(id(listener.by))) fail("listener", "someone who has not worked on the page has to hear it");
  if (listener.text !== textHash) fail("listener", `heard another text (${listener.text}); this one is ${textHash}`);
  if (!Array.isArray(listener.twice)) fail("listener", "twice must list the sentences they needed to hear twice, empty when there are none");
  else if (listener.twice.length > TWICE_MAX) fail("listener", `needed ${listener.twice.length} sentences twice, the limit is ${TWICE_MAX}: ${listener.twice.join(" | ")}`);
  const told = new Set((listener.retold ?? []).filter((one) => String(one.said ?? "").trim().length >= 15).map((one) => words(String(one.part))));
  for (const head of heads) if (!told.has(words(head))) fail("listener", `could not say what "${head}" was about`);
};

const OWN_MIN = 40;
const QUOTE_MIN = 25;
const tidy = (text) => String(text ?? "").replace(/\]\([^)]*\)/g, "").replace(/[[\]*_`]/g, "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

export const lifeParts = (body) => {
  const cut = body.split(/^## (.+)$/m);
  const parts = cut.length > 1 ? cut.slice(1).flatMap((part, index, all) => (index % 2 ? [] : [{ part, text: all[index + 1] }])) : [{ part: "the page", text: body }];
  return parts
    .filter(({ text }) => /^>|\{\{(?!pray )/m.test(text) || !/\b(?:911|999|112|988|116 123)\b/.test(text))
    .filter(({ text }) => (text.match(/^\*\*\d+\. /gm) ?? []).length < 3)
    .map(({ part, text }) => ({ part, own: tidy(text.replace(/^(?:#|>|\||[-*] |\d+\. |\{\{|!\[).*$/gm, "")) }))
    .filter(({ own }) => (own.match(/[\p{L}\p{N}']+/gu) ?? []).length >= OWN_MIN);
};

export const checkPerson = ({ person, staff, textHash, body, directory, fail, id, words }) => {
  if (!person) return fail("person", `no person*.json in ${directory}. Someone new reads each part as the one it is for`);
  if (!id(person.by) || staff.includes(id(person.by))) fail("person", "someone who has not worked on the page has to answer");
  if (person.text !== textHash) fail("person", `read another text (${person.text}); this one is ${textHash}`);
  const said = new Map((person.parts ?? []).map((one) => [words(String(one.part)), one]));
  for (const { part, own } of lifeParts(body)) {
    const one = said.get(words(part));
    if (!one) {
      fail("person", `nobody answered for "${part}"`);
      continue;
    }
    const stands = (text) => tidy(text).length >= QUOTE_MIN && tidy(text).split(/(?<=[.!?]["']?) /).every((line) => own.includes(line));
    if (!stands(one.mine)) fail("person", `"${part}" does not show the reader's own life. Open it with their day or their worry, in your own words`);
    if (!stands(one.helps)) fail("person", `"${part}" does not say how it helps the reader. After the story or the fact, say what it changes for them`);
    else if (tidy(one.helps) === tidy(one.mine)) fail("person", `"${part}" gives the same words for the reader's life and for the help`);
    if (String(one.now ?? "").trim().length < 15 || /^nothing\b/i.test(one.now)) fail("person", `"${part}" changed nothing for the reader`);
  }
};
