import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { doomedRuns, inCommitOrder, nextPlace } from "../../../skills/growth/thulolab-seo/scripts/scorecard/runs.mjs";

const kernel = process.argv[2];
const seconds = ["20270101T000001Z", "20270101T000002Z"];
const kinds = [0, 1, 2, 3, 4].flatMap((place) => seconds.map((second, index) => ({ place, second: index, stamp: second })));
const cases = [];
const grow = (chosen) => {
  if (chosen.length) for (const keep of [1, 2, 3]) for (let mask = 0; mask < 2 ** chosen.length; mask += 1) cases.push({ runs: chosen, keep, needed: chosen.map((run) => run.id).filter((_, index) => (mask >> index) & 1) });
  if (chosen.length === 4) return;
  for (const kind of kinds) {
    if (kind.place && chosen.some((run) => run.place === kind.place)) continue;
    grow([...chosen, { ...kind, id: (chosen.length * 7 + 3) % 10 }]);
  }
};
grow([]);

const nameOf = (run) => `${run.stamp}-00000${run.id}`;
const answers = cases.map(({ runs, keep, needed }) => {
  const list = runs.map((run) => ({ run: nameOf(run), sequence: run.place || null }));
  const idOf = (entry) => Number(entry.run.at(-1));
  return { order: inCommitOrder(list).map(idOf), next: nextPlace(list), gone: doomedRuns(list, keep, new Set(needed.map((id) => nameOf(runs.find((run) => run.id === id))))).map(idOf) };
});
const python = `
import json, sys
sys.path.insert(0, sys.argv[1])
import _dafny, RunPolicy as policy
rules = policy.default__
wrong = 0
pairs = json.load(sys.stdin)
for case, answer in pairs:
    runs = {run["id"]: policy.Run_Run(run["id"], run["place"], run["second"]) for run in case["runs"]}
    ordered = [runs[id] for id in answer["order"]]
    sound = len(ordered) == len(runs) and all(rules.Before(a, b) for i, a in enumerate(ordered) for b in ordered[i + 1:])
    listed = _dafny.SeqWithoutIsStrInference(ordered)
    gone = [run.id_ for run in rules.Doomed(listed, case["keep"], _dafny.Set(case["needed"]))]
    if not sound or rules.NextPlace(listed) != answer["next"] or gone != answer["gone"]:
        wrong += 1
        print("differs", json.dumps([case, answer, gone]))
        if wrong == 3:
            break
print(len(pairs), "cases of up to 4 runs, the code and the proved rule agree" if not wrong else "cases compared")
sys.exit(1 if wrong or not pairs else 0)
`;
const result = spawnSync("python3", ["-I", "-c", python, join(kernel)], { input: JSON.stringify(cases.map((one, index) => [one, answers[index]])), encoding: "utf8", maxBuffer: 1 << 26 });
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.status ?? 1;
