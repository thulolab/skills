import { runWithInput } from "../../../scripts/with-input.mjs";
import { admission, keptCall, liability } from "../../../skills/growth/thulolab-seo/scripts/scorecard/budget.mjs";

const kernel = process.argv[2], now = "2027-01-01T00:00:00.000Z";
const ago = (days) => new Date(Date.parse(now) - days * 86400000).toISOString();
const attempt = (known, charge, age, free, running, confirmed) => ({ known, charge, hold: 2, age, free, running, confirmed });
const kinds = [
  ...[0, 40].flatMap((age) => [attempt(false, 0, age, false, true, false), attempt(false, 0, age, false, false, false)]),
  ...[1, 2, 3].flatMap((charge) => [27, 28].map((age) => attempt(true, charge, age, false, false, false))),
  attempt(true, 3, 0, false, false, true), attempt(true, 0, 0, true, false, false),
];
const lists = [...kinds.map((a) => [a]), ...kinds.flatMap((a) => kinds.map((b) => [a, b]))];
const shapes = lists.flatMap((attempts) => [0, 5].flatMap((reserved) => [false, true].map((settled) => ({ settled, reserved, attempts }))));
const small = shapes.filter((call) => call.attempts.length === 1);
const terms = [[4, 2, 2], [7, 2, 3], [9, 1, 1], [12, 3, 3]].map(([cap, prompts, tries]) => ({ cap, prompts, perCall: 2, tries }));
const cases = [];
const put = (calls) => { for (const t of terms) for (let i = 0; i <= calls.length; i += 1) cases.push({ calls, i, t }); };
put([]);
shapes.forEach((call) => put([call]));
small.forEach((a) => small.forEach((b) => put([a, b])));
let seed = 7;
const pick = (list) => { seed = (seed * 48271) % 2147483647; return list[seed % list.length]; };
for (let n = 0; n < 4000; n += 1) put([pick(shapes), pick(shapes), pick(shapes)]);

const real = (call) => ({ ...call, attempts: call.attempts.map((a) => ({ startedAt: ago(a.running ? a.age : a.age + 1), finishedAt: a.running ? null : ago(a.age), charge: a.known ? a.charge : null, hold: a.hold, ...(a.free ? { free: true } : {}), ...(a.confirmed ? { confirmed: { at: now, note: "x" } } : {}) })) });
const answers = cases.map(({ calls, i, t }) => {
  const made = calls.map(real), got = admission(made, made[i], t, now);
  return [got.code, got.reserved ?? 0, made.map((call) => liability(call, now))];
});
const pairs = [];
for (const before of small) for (const after of shapes) pairs.push([before, after]);
for (let n = 0; n < 20000; n += 1) pairs.push([pick(shapes), pick(shapes)]);
for (const call of shapes) pairs.push([call, { ...call, attempts: [...call.attempts, pick(kinds)] }], [call, { ...call, attempts: call.attempts.slice(1) }]);
const kept = pairs.map(([before, after]) => [before, after, keptCall(real(before), real(after))]);
const python = `
import json, sys
sys.path.insert(0, sys.argv[1])
import _dafny, BudgetPolicy as policy
rules = policy.default__
seq = _dafny.SeqWithoutIsStrInference
wrong = 0
pairs, kept = json.load(sys.stdin)
def call_of(c):
    return policy.Call_Call(c["settled"], c["reserved"], seq([policy.Attempt_Attempt(a["known"], a["charge"], a["hold"], a["age"], a["free"], a["running"], a["confirmed"]) for a in c["attempts"]]))
held = 0
for before, after, said in kept:
    proved = rules.KeptCall(call_of(before), call_of(after))
    held += proved
    if proved != said:
        wrong += 1
        print("differs", json.dumps([before, after]), said, "proved", proved)
        if wrong == 3:
            break
for case, (code, reserved, costs) in pairs:
    calls = seq([call_of(c) for c in case["calls"]])
    t = case["t"]
    terms = policy.Terms_Terms(t["cap"], t["prompts"], t["perCall"], t["tries"], 28)
    answer = rules.Admission(calls, case["i"], terms)
    name = type(answer).__name__.removeprefix("Answer_").lower()
    proved = [rules.Liability(c, 28) for c in calls]
    if name != code or (name == "ok" and answer.reserved != reserved) or proved != costs:
        wrong += 1
        print("differs", json.dumps(case), code, reserved, costs, "proved", name, proved)
        if wrong == 3:
            break
print(len(pairs), "cases of up to 3 asks and", len(kept), "pairs of an earlier and a later ask, the code and the proved rule agree" if not wrong else "pairs compared")
sys.exit(1 if wrong or not pairs or not 0 < held < len(kept) else 0)
`;
const result = runWithInput("python3", ["-I", "-c", python, kernel], JSON.stringify([cases.map((one, index) => [one, answers[index]]), kept]));
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.status ?? 1;
