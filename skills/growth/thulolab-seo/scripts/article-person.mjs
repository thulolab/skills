const OWN_MIN = 40;
const QUOTE_MIN = 25;
const OPEN_MAX = 1;
const tidy = (text) => String(text ?? "").replace(/\]\([^)]*\)/g, "").replace(/[[\]*_`]/g, "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
const count = (text) => (text.match(/[\p{L}\p{N}']+/gu) ?? []).length;
const QUOTED = /^>|\{\{(?!pray )/m;
const EMERGENCY = /\b(?:911|999|112|988|116 123)\b/;

const isQuiz = (text) => (text.match(/^\*\*\d+\. /gm) ?? []).length > 2 || (text.match(/^(?:\*\*)?\d+\. .*\?/gm) ?? []).length > 2;

export const usefulParts = (body) => {
  const cut = body.split(/^## (.+)$/m);
  const parts = cut.length > 1 ? cut.slice(1).flatMap((part, index, all) => (index % 2 ? [] : [{ part, text: all[index + 1] }])) : [{ part: "the page", text: body }];
  return parts
    .filter(({ text }) => !isQuiz(text) && (QUOTED.test(text) || !EMERGENCY.test(text)))
    .map(({ part, text }) => {
      const own = tidy(text.replace(/^(?:#|>|\||[-*] |\d+\. |\{\{|!\[).*$/gm, ""));
      const all = tidy(text.replace(/^(?:#|>|\{\{|!\[).*$/gm, "").replace(/^(?:[-*]|\d+\.) /gm, "").replace(/\|/g, " "));
      return { part, own, all, life: QUOTED.test(text) && count(own) >= OWN_MIN };
    })
    .filter(({ all }) => count(all) >= OWN_MIN);
};

export const question = (title, body) => `Below is a page. You typed its title into a search: "${title}". Read the page once.
You know little about the subject. Do not be polite, and do not fill a gap yourself.

1. "came": the one question most people have who type that title, in your own words. "answer": copy, word for word, the one or two sentences that answer it. "" if the page does not.
2. "open": things you have to decide for your own life, which the page brings up and then leaves you unable to decide. Copy the sentence word for word, and say in "decide" what you still cannot decide. "People disagree about whether you must do this" with no way to choose counts. A fact nobody knows, a sad moment in a story, or a detail you are merely curious about does not count. An empty list if there is none.
3. For each of these parts, become the person who would ask for that part, and answer for it:
${usefulParts(body).map((one) => `   - ${one.part}${one.life ? " [life]" : ""}`).join("\n")}
   "use": copy, word for word, one or two sentences from that part that you can act on: something you can now do, choose, say to someone, find, or stop worrying about. A plain fact does not count unless the page says why it matters to you. "" if there is none.
   Only for parts marked [life], also copy "mine": one sentence that shows the page knows what your days or feelings are like (a sentence about somebody in the story does not count), and "helps": one or two sentences that tell you why the quotation or the story matters for you, so that something looks different to you now (what happened, what to do, or a kind word that fits any page does not count). "" if there is none.
   "now": what you have after this part, in your own words, or "nothing".

Print only this JSON, no fence: {"by":"your own label","came":"","answer":"","open":[{"quote":"","decide":""}],"parts":[{"part":"heading","use":"","mine":"","helps":"","now":""}]}

PAGE
${title}

${body.replace(/\]\([^)]*\)/g, "").replace(/!?\[/g, "").trim()}`;

export const checkPerson = ({ person, staff, textHash, body, directory, fail, id, words }) => {
  if (!person) return fail("person", `no person*.json in ${directory}. Give the output of --ask to someone new`);
  if (!id(person.by) || staff.includes(id(person.by))) fail("person", "someone who has not worked on the page has to answer");
  if (person.text !== textHash) fail("person", `read another text (${person.text}); this one is ${textHash}`);
  const found = (quote, where) => tidy(quote) !== "" && tidy(quote).split(/(?<=[.!?:]["']?) /).every((line) => where.includes(line));
  const quoted = (quote, where, otherwise) => {
    const long = tidy(quote).length >= QUOTE_MIN;
    if (!found(quote, where)) fail("person", otherwise);
    else if (!long) fail("person", `"${tidy(quote)}" stands on the page in ${tidy(quote).length} characters, the least is ${QUOTE_MIN}. Ask someone new to copy the sentence beside it too`);
    return long && found(quote, where);
  };
  const text = tidy(body.replace(/^(?:> ?|[-*] |\d+\. )/gm, ""));
  if (String(person.came ?? "").trim().length < 10) fail("person", "the question the reader came with is missing");
  quoted(person.answer, text, `the page does not answer what the reader came for: "${person.came ?? ""}"`);
  if (!Array.isArray(person.open)) fail("person", "open must be a list, empty when nothing is left undecided");
  else if (person.open.length > OPEN_MAX) for (const one of person.open) fail("person", `the reader cannot decide "${one.decide}" after "${one.quote}". Answer it, or give a way to choose`);
  for (const one of Array.isArray(person.open) ? person.open : []) if (!found(one?.quote, text)) fail("person", `"${tidy(one?.quote)}" is not on the page, so nobody can see what was left undecided`);
  const said = new Map((person.parts ?? []).map((one) => [words(String(one.part).replace(/\s*\[life\]\s*$/, "")), one]));
  for (const { part, own, all, life } of usefulParts(body)) {
    const one = said.get(words(part));
    if (!one) {
      fail("person", `nobody answered for "${part}"`);
      continue;
    }
    if (life) {
      quoted(one.mine, own, `"${part}" does not show the reader's own life. Open it with their day or their worry, in your own words`);
      if (quoted(one.helps, own, `"${part}" does not say how it helps the reader. After the story, say what it changes for them`) && tidy(one.helps) === tidy(one.mine)) fail("person", `"${part}" gives the same words for the reader's life and for the help`);
    } else quoted(one.use, all, `"${part}" gives the reader nothing to use. Say what they can now do, choose, say or stop worrying about, or cut the part`);
    if (String(one.now ?? "").trim().length < 15 || /^nothing\b/i.test(one.now)) fail("person", `"${part}" left the reader with nothing`);
  }
};
