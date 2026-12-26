const LESSON = [
  /\b(?:one|two|three|four|five|a few|several) (?:verses?|lines?) (?:earlier|later|before|after|on)\b/gi,
  /\b(?:in|by|from|at|and) verses? \d+|\bvery next verse\b|\b(?:earlier|later) in (?:the|this|that) (?:same )?(?:psalm|chapter|letter|verse|book)\b|\bthe heading of\b/gi,
  /\b(?:look at (?:the|what)|notice|note that|read (?:it|on|the|this|that|those|these) (?:again|once more|to|beside|with)|consider (?:the|how|what)|the order (?:is|of)|the point (?:is|of)|in other words|that is to say|this is why|it is worth)\b/gi,
  /["“][^"”]{2,40}["”] (?:here )?(?:is an? (?:old|older) |means?\b|meant\b|is the right word|is asking|comes from|does(?:n['’]t| not) (?:have to )?mean)|\bin (?:Greek|Hebrew|Latin)\b|\bthe (?:Greek|Hebrew) (?:word|verb)\b|\bold English\b|\bhere means\b/gi,
];
const LESSON_MAX = 4;
const PACE_MAX = 14;
const TWICE_MAX = 2;

export const checkVoice = (plain, fail) => {
  const count = (text) => (text.match(/[\p{L}\p{N}'’]+/gu) ?? []).length;
  const own = plain.replace(/^(?:#|\||[-*] |\d+\. |\{\{(?!pray )).*$/gm, "").replace(/\{\{(?:q [^|}]*\||pray )|\}\}/g, "");
  const words = count(own);
  if (words < 200) return;
  const pace = words / own.split(/(?<=[.!?:]["”]?)\s+/).filter((part) => /\p{Ll}/u.test(part)).length;
  if (pace > PACE_MAX) fail("voice", `${pace.toFixed(1)} words in a sentence on average, the limit is ${PACE_MAX}. Say one thing at a time`);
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
