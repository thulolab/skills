import { CONDITIONS, CONTROL, HARDER, MARKS, random, SCENARIOS } from "./policy.mjs";

const Z = 1.959964;
const mean = (values) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);
const rounded = (value) => (value === null ? null : Math.round(value * 10000) / 10000);
const deviation = (values) => { const middle = mean(values); return values.length > 1 ? Math.sqrt(values.reduce((sum, value) => sum + (value - middle) ** 2, 0) / (values.length - 1)) : null; };

export const wilson = (hits, of) => {
  if (!of) return { hits, of, share: null, low: null, high: null };
  const share = hits / of, width = Z ** 2 / of, middle = (share + width / 2) / (1 + width), reach = (Z / (1 + width)) * Math.sqrt((share * (1 - share)) / of + width / (4 * of));
  return { hits, of, share: rounded(share), low: rounded(Math.max(0, middle - reach)), high: rounded(Math.min(1, middle + reach)) };
};

export const grouped = (groups, { resamples, seed }) => {
  const filled = groups.filter((group) => group.length);
  if (!filled.length || filled.length < groups.length) return { estimate: null, low: null, high: null, groups: filled.length };
  const next = random(seed), pick = (items) => items[Math.floor(next() * items.length)];
  const draws = Array.from({ length: resamples }, () => {
    let sum = 0;
    for (let index = 0; index < filled.length; index += 1) {
      const group = filled.length > 1 ? pick(filled) : filled[0];
      let inner = 0;
      for (let item = 0; item < group.length; item += 1) inner += pick(group);
      sum += inner / group.length;
    }
    return sum / filled.length;
  }).sort((a, b) => a - b);
  const tail = (1 - MARKS.confidence) / 2;
  return { estimate: rounded(mean(filled.map(mean))), low: rounded(draws[Math.floor(tail * resamples)]), high: rounded(draws[Math.ceil((1 - tail) * resamples) - 1]), groups: filled.length };
};

const rowsOf = ({ slots, phase, results, missing, grades }) => [...slots.values()].filter((slot) => slot.phase === phase).map((slot) => {
  const found = results[slot.slot], grade = grades.get(slot.slot);
  return { ...slot, missing: missing.includes(slot.slot), failed: found?.failed ?? [], of: found?.of ?? 0, share: found ? found.passed / found.of : null, critical: [...new Set([...(found?.critical ?? []), ...(grade?.critical ?? [])])], score: grade?.total ?? null };
});

const pick = (rows, scenario, condition) => rows.filter((row) => row.scenario === scenario && (condition === undefined || row.condition === condition));
const known = (rows, name) => rows.map((row) => row[name]).filter((value) => value !== null);
const differences = (rows, scenario, name) => {
  const blocks = Object.groupBy(pick(rows, scenario), ({ repetition }) => repetition);
  return Object.values(blocks).map((block) => CONDITIONS.map((condition) => block.find((row) => row.condition === condition)[name])).filter(([a, b]) => a !== null && b !== null).map(([a, b]) => b - a);
};

const scenarioReport = (rows, checks, options, scenario) => ({
  scenario,
  versions: Object.fromEntries(CONDITIONS.map((condition) => {
    const own = pick(rows, scenario, condition), read = own.filter((row) => !row.missing), scores = known(own, "score");
    return [condition, {
      replies: read.length, of: own.length,
      checks: Object.fromEntries(checks[scenario].checks.map(({ id }) => [id, wilson(read.filter((row) => !row.failed.includes(id)).length, read.length)])),
      accuracy: rounded(mean(known(own, "share"))),
      critical: read.flatMap(({ slot, critical }) => critical.map((name) => ({ slot, name }))),
      criticalAtMost: read.length ? rounded(1 - 0.05 ** (1 / read.length)) : null,
      score: { graded: scores.length, mean: rounded(mean(scores)), deviation: rounded(deviation(scores)) },
    }];
  })),
  scoreDifference: grouped([differences(rows, scenario, "score")], options),
  accuracyDifference: grouped([differences(rows, scenario, "share")], options),
});

const against = (mark, { estimate, low }) => (estimate === null ? "inconclusive" : estimate < mark ? "missed" : low >= mark ? "met" : "met in this sample, and the interval reaches below the mark");
const controlState = ({ estimate, low, high }) => (estimate === null ? "inconclusive" : low > -MARKS.controlMargin ? "held" : high < -MARKS.controlMargin ? "regressed" : "inconclusive");
const claim = ({ estimate, low, high }) => (estimate === null ? "inconclusive" : low > 0 ? "supported" : high < 0 ? "worse" : "inconclusive");

export const analyse = ({ contract, phase, results, missing, grades, waiting, evidence }) => {
  const { checks, protocol, slots } = contract, options = protocol.analysis;
  const rows = rowsOf({ slots, phase, results, missing, grades });
  const scenarios = SCENARIOS.map((scenario) => scenarioReport(rows, checks, options, scenario));
  const inB = (names, field) => names.map((scenario) => known(pick(rows, scenario, "B"), field));
  const accuracy = grouped(inB(SCENARIOS, "share"), options), score = grouped(inB(HARDER, "score"), options);
  const improvement = grouped(HARDER.map((scenario) => differences(rows, scenario, "score")), options);
  const control = scenarios.find(({ scenario }) => scenario === CONTROL).scoreDifference;
  const diagnostics = SCENARIOS.flatMap((scenario) => checks[scenario].checks.filter(({ diagnostic }) => diagnostic).map(({ id }) => {
    const found = scenarios.find((entry) => entry.scenario === scenario).versions.B.checks[id];
    return { scenario, id, ...found, state: against(MARKS.diagnostic, { estimate: found.share, low: found.low }) };
  }));
  const critical = scenarios.flatMap(({ scenario, versions }) => versions.B.critical.map((failure) => ({ scenario, ...failure })));
  const ungraded = rows.filter((row) => !row.missing && !grades.has(row.slot)).length;
  const marks = { accuracy: { ...accuracy, state: against(MARKS.accuracy, accuracy) }, score: { ...score, state: against(MARKS.meanScore, score) }, diagnostics, control: { ...control, state: controlState(control) } };
  const failed = [
    ...critical.map(({ scenario, name, slot }) => `${scenario} had the critical failure ${name} in ${slot}`),
    ...evidence.filter(({ state }) => state === "failed").map(({ name, command }) => `${name}: ${command} failed`),
    ...(marks.accuracy.state === "missed" ? [`${accuracy.estimate} of the decision checks passed, and the mark is ${MARKS.accuracy}`] : []),
    ...diagnostics.filter(({ state }) => state === "missed").map(({ scenario, id, hits, of }) => `${scenario} ${id} held in ${hits} of ${of} replies, and the mark is ${MARKS.diagnostic}`),
    ...(marks.score.state === "missed" ? [`the mean blind score is ${score.estimate}, and the mark is ${MARKS.meanScore}`] : []),
    ...(marks.control.state === "regressed" ? [`the control fell by more than ${MARKS.controlMargin} points`] : []),
  ];
  const open = [
    ...(missing.length ? [`${missing.length} replies are missing`] : []),
    ...(ungraded ? [`${ungraded} replies have no blind grade`] : []),
    ...(waiting.length ? [`${waiting.length} replies wait for adjudication`] : []),
    ...evidence.filter(({ state }) => ["missing", "stale"].includes(state)).map(({ name, command, state }) => `${name}: the result of ${command} is ${state}`),
    ...(marks.control.state === "inconclusive" ? [`the control may have moved by more than ${MARKS.controlMargin} points, or not`] : []),
  ];
  const means = known(scenarios.filter(({ scenario }) => scenario !== CONTROL).map(({ scoreDifference }) => ({ value: scoreDifference.estimate })), "value");
  return {
    phase, verdict: phase === "pilot" ? "pilot, decides nothing" : failed.length ? "fail" : open.length ? "inconclusive" : "pass",
    failed, open, improvement: { ...improvement, betweenScenarios: rounded(deviation(means)), claim: phase === "pilot" ? "pilot, supports no claim" : missing.length || ungraded || waiting.length ? "inconclusive" : claim(improvement) },
    marks, evidence, scenarios,
  };
};

export const spent = (replies, slots, phase) => {
  const own = [...replies.values()].filter(({ slot }) => slots.get(slot).phase === phase), sum = (name) => own.reduce((count, { tokens }) => count + (tokens?.[name] ?? 0), 0);
  return { replies: own.length, retried: own.filter(({ attempts }) => attempts > 1).length, outOfBudget: own.filter(({ status }) => status === "out-of-budget").length, noReply: own.filter(({ status }) => status === "no-reply").length, tokens: Object.fromEntries(["input", "cacheWrite", "cacheRead", "output"].map((name) => [name, sum(name)])) };
};

const interval = ({ estimate, low, high }) => (estimate === null ? "unknown" : `${estimate} (${low} to ${high})`);
export const shown = (report) => [
  ...report.scenarios.map(({ scenario, versions: { A, B }, scoreDifference }) => `${scenario}  checks A ${A.accuracy ?? "unknown"} B ${B.accuracy ?? "unknown"}  blind A ${A.score.mean ?? "unknown"} B ${B.score.mean ?? "unknown"}  difference ${interval(scoreDifference)}  critical A ${A.critical.length} B ${B.critical.length} of ${B.replies}`),
  `decision checks in B: ${interval(report.marks.accuracy)}, ${report.marks.accuracy.state}`,
  `blind score in B: ${interval(report.marks.score)}, ${report.marks.score.state}`,
  `control: ${interval(report.marks.control)}, ${report.marks.control.state}`,
  `improvement: ${interval(report.improvement)}, ${report.improvement.claim}`,
  ...report.failed.map((reason) => `FAILED: ${reason}`),
  ...report.open.map((reason) => `OPEN: ${reason}`),
  `verdict: ${report.verdict}`,
];
