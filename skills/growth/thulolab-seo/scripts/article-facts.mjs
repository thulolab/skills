export const plantedCopy = ({ planted, raw, fail, words, short }) => {
  const distinct = (key) => new Set(planted.map(row => words(String(row[key])))).size === planted.length;
  if (!distinct("real") || !distinct("false") || planted.some(row => words(String(row.real)) === words(String(row.false)))) fail("facts", "plant distinct changes in separate passages");
  let copy = raw;
  for (const { real, false: wrong } of planted) {
    if (!real || !wrong || !copy.includes(real)) fail("facts", `a planted mistake does not stand on real words: "${short(String(real))}"`);
    else copy = copy.replace(real, () => wrong);
  }
  if (planted.length < 2) fail("facts", `${planted.length} mistakes planted, plant 2 to test the reader`);
  if (!["context", "overstatement"].every((kind) => planted.some((row) => row.kind === kind))) fail("facts", "plant one wrong context and one overstatement, and name each in kind");
  return copy;
};

export const checkReading = ({ kind, reading, text, writer, directory, fail, id }) => {
  if (!reading) return fail(kind, `no ${kind}*.json in ${directory}. The reader writes it`);
  if (!id(reading.by) || !id(writer) || id(reading.by) === id(writer)) fail(kind, "the reader is the writer, or one of them has no name");
  if (reading.text !== text) fail(kind, `read another text (${reading.text}); this one is ${text}. Read it again`);
};

export const checkFindings = ({ reading, editor, asker, answered, planted, copy, body, fail, id, short }) => {
  if (id(reading.by) === id(editor?.by)) fail("facts", "the fact reader is the editor");
  if (id(reading.by) === id(asker)) fail("facts", "the fact reader wrote the questions");
  const found = new Set();
  for (const finding of reading.wrong ?? []) {
    if (!id(finding.opened) || !id(finding.why)) fail("facts", "each finding needs its source and reason");
    if (!id(finding.quote) || !copy.includes(finding.quote)) fail("facts", "quote the exact altered copy");
    else found.add(finding.quote);
  }
  for (const { false: wrong } of planted) {
    const hit = [...found].find(quote => quote.includes(wrong));
    if (hit) found.delete(hit);
    else fail("facts", `the reader missed a planted mistake, so the reading proves nothing: "${short(String(wrong))}"`);
  }
  for (const one of reading.wrong ?? []) if (String(one.quote ?? "").trim().length > 7 && body.includes(one.quote) && !(answered ?? []).some((answer) => answer.quote === one.quote && String(answer.why ?? "").trim().length > 20)) fail("facts", `still in the text: "${short(one.quote)}". Fix it, or say in "answered" why it is right`);
};
