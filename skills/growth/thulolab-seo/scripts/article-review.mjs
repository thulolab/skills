export const checkTask = (task, label, inText, fail) => {
  const filled = (value) => typeof value === "string" && value.trim().length > 0;
  if (task?.passed !== true || !filled(task.scenario) || !filled(task.outcome) || !inText(task.quote)) fail(label, "record a successful scenario, exact passage and observed outcome");
};

export const checkEditor = ({ editor, writer, directory, textHash, readings, inText, fail, words, short, id }) => {
  if (!editor) fail("editor", `no editor*.json in ${directory}. An independent editor writes it`);
  else {
    if (!id(editor.by) || id(editor.by) === id(writer)) fail("editor", "the editor is the writer, or has no name");
    if (editor.text !== textHash) fail("editor", `read another text (${editor.text}); this one is ${textHash}. Read it again`);
    if (editor.verdict !== "READY FOR EDITOR") fail("editor", `expected READY FOR EDITOR, received ${editor.verdict ?? "no verdict"}`);
    if (!Array.isArray(editor.blockers)) fail("editor", "expected an explicit blockers array");
    const WEIGHTS = { promise: 15, coverage: 20, evidence: 20, explanation: 10, payoff: 15, limits: 10, contribution: 5, economy: 5 };
    const ratings = Object.keys(WEIGHTS).map((name) => [name, editor.ratings?.[name] ?? -1]);
    for (const [name, rating] of ratings) if (![3, 4].includes(rating)) fail("editor", `rates ${name} ${rating < 0 ? "not at all" : rating + " of 4"}, each needs 3`);
    const total = ratings.reduce((sum, [name, rating]) => sum + (WEIGHTS[name] * (Number.isInteger(rating) && rating >= 0 && rating <= 4 ? rating : 0)) / 4, 0);
    console.log(`editor: ${total} of 100 (minimum 90)`);
    if (total < 90) fail("editor", `${total} of 100, revise below 90`);
    const edit = editor.style;
    if (!id(edit?.approach) || !inText(edit?.quote) || !id(edit?.effect) || !id(edit?.decision)) fail("style", "identify the approach, passage, effect and editing decision");
    const reasons = new Set();
    for (const [name] of ratings) {
      const reason = editor.reasons?.[name];
      const why = words(id(reason?.why));
      if (!inText(reason?.quote) || !why) fail("editor", `justify ${name} with an exact passage and a reason`);
      else if (reasons.has(why)) fail("editor", `reused reason for ${name}`);
      reasons.add(why);
    }
    for (const kind of ["ordinary", "exception"]) checkTask(editor[kind], kind + " walkthrough", inText, fail);
    if (id(editor.ordinary?.scenario) === id(editor.exception?.scenario)) fail("editor", "change the constraint in the exception walkthrough");
    const frozen = readings("questions").at(-1);
    if (!frozen) fail("editor", `no questions*.json in ${directory}. The editor lists them from the brief, before seeing the draft`);
    if (frozen && (!id(frozen.by) || id(frozen.by) === id(writer))) fail("editor", "the brief questions need an author who is not the writer");
    if (id(editor.by) && id(editor.by) === id(frozen?.by)) fail("editor", "the editor wrote the questions. Someone else lists them before the draft");
    if (readings("editor").slice(0, -1).some((one) => id(one.by) === id(editor.by))) fail("editor", "this editor scored an earlier version. A new editor gives the final score");
    const checked = (list) => {
      const seen = new Set();
      const rows = Array.isArray(list) ? list : [];
      for (const row of rows) {
        const key = words(id(row?.question));
        if (!key || typeof row?.critical !== "boolean") fail("coverage", "expected a question and a boolean critical flag");
        else if (seen.has(key)) fail("coverage", `duplicate question: "${short(key)}"`);
        seen.add(key);
      }
      return rows.filter((row) => row?.critical === true);
    };
    const brief = checked(frozen?.questions);
    const questions = Array.isArray(editor.questions) ? editor.questions.filter(Boolean) : [];
    if (brief.length < 3) fail("coverage", "brief needs 3 distinct critical questions");
    for (const one of brief) if (!questions.some((other) => other.question === one.question && other.critical)) fail("coverage", `dropped after reading the draft: "${short(String(one.question))}"`);
    if (checked(questions).length < 3) fail("editor", "names fewer than 3 questions this reader must have answered");
    const passages = new Set(questions.filter(q => q.critical).map(q => words(id(q.where))));
    if (passages.size === 1 && !id(editor.sharedAnswer)) fail("coverage", "one passage for all critical questions needs a sharedAnswer explanation");
    for (const one of questions) {
      if (!Number.isInteger(one.score) || one.score < 0 || one.score > 3) fail("coverage", "use integer scores from 0 to 3");
      if (one.critical && one.score !== 3) fail("coverage", `${one.score ?? 0} of 3: "${short(String(one.question))}"`);
      if (one.score > 0 && !inText(one.where)) fail("coverage", `the answer to "${short(String(one.question))}" is not in the text where the editor says`);
    }
    if (!inText(editor.contribution?.quote) || String(editor.contribution?.why ?? "").trim().length < 40) fail("contribution", "the editor found nothing here that the obvious answers do not already give. Research, narrow, merge or drop it");
    for (const blocker of Array.isArray(editor.blockers) ? editor.blockers : []) fail("blocker", String(blocker));
  }
};
