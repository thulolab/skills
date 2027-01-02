import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runWithInput } from "../../../scripts/with-input.mjs";
import { doomedRuns, inCommitOrder, keptDigests, nextPlace, recalled, startFrom, storedRuns, topOf, untouched } from "../../../skills/growth/thulolab-seo/scripts/scorecard/runs.mjs";

const kernel = process.argv[2], reader = join(import.meta.dirname, "../../../skills/growth/thulolab-seo/scripts/assurance");
const stamps = [["20270101T000001Z", 0], ["20270101T000001007Z", 0], ["20270101T000001500Z", 0], ["20270101T000002Z", 1], ["20270101T000002007Z", 1]];
const kinds = [...stamps.map(([stamp, second]) => ({ place: 0, second, stamp })), ...[1, 2, 3, 4].flatMap((place) => [stamps[1], stamps[3]].map(([stamp, second]) => ({ place, second, stamp })))];
const TOPS = [0, 2, 9];
const cases = [];
const nameOf = (run) => `${run.stamp}-00000${run.mark}`;
const ranked = (chosen) => {
  const names = chosen.map(nameOf).sort();
  return chosen.map((run) => ({ ...run, name: nameOf(run), id: names.indexOf(nameOf(run)) }));
};
const grow = (chosen) => {
  if (chosen.length) for (const keep of [1, 2, 3]) for (let mask = 0; mask < 2 ** chosen.length; mask += 1) cases.push({ runs: ranked(chosen), keep, mask });
  if (chosen.length === 4) return;
  for (const kind of kinds) {
    if (kind.place && chosen.some((run) => run.place === kind.place)) continue;
    grow([...chosen, { ...kind, mark: (chosen.length * 7 + 3) % 10 }]);
  }
};
grow([]);

const answers = cases.map((one) => {
  const kept = one.runs.filter((_, index) => (one.mask >> index) & 1), ids = new Map(one.runs.map(({ name, id }) => [name, id]));
  const list = one.runs.map((run) => ({ run: run.name, sequence: run.place || null })), idOf = (entry) => ids.get(entry.run);
  one.needed = kept.map(({ id }) => id);
  return { order: inCommitOrder(list).map(idOf), next: TOPS.map((top) => nextPlace(list, top)), top: TOPS.map((floor) => topOf(floor, list)), gone: doomedRuns(list, one.keep, new Set(kept.map(({ name }) => name))).map(idOf) };
});

const clocks = ["20270101T000001Z", "20270101T000001007Z", "20270101T00000100Z", "20270101T0000010071Z", "20270101T000001007123Z", "20270101T000001.007Z", "20270101T000001007", "2027-01-01T000001Z"];
const files = ["", "000000001-", "00000001-", "0000000001-"].flatMap((place) => clocks.flatMap((clock) => ["-00000a", "-00000A", "-0000a", ""].map((end) => `${place}${clock}${end}.json.gz`)));
const state = mkdtempSync(join(tmpdir(), "seo-names-")), folder = join(state, "runs");
mkdirSync(folder);
const readNames = files.map((file) => {
  for (const old of readdirSync(folder)) rmSync(join(folder, old));
  writeFileSync(join(folder, file), "");
  try {
    const [{ run, sequence }] = storedRuns(state);
    return [file, [sequence ?? 0, run]];
  } catch { return [file, null]; }
});
rmSync(state, { recursive: true });
if (!readNames.some(([, found]) => found) || !readNames.some(([, found]) => !found)) throw new Error("the names have to hold some that are read and some that are refused");
const starts = ["Absent", "Unreadable", "Edited", "Older", "Sealed"].flatMap((found) => [0, 1, 2].flatMap((stored) => [false, true].flatMap((placed) => [false, true].map((tied) => [found, stored, placed, tied, startFrom(found, { stored, placed, tied })]))));
const subsets = [0, 1, 2, 3, 4, 5, 6, 7].map((mask) => [1, 2, 3].filter((place) => (mask >> (place - 1)) & 1));
const fileOf = (place) => `00000000${place}-20270101T000001007Z-00000${place}.json.gz`;
const rebuilds = subsets.flatMap((missing) => subsets.flatMap((expected) => subsets.flatMap((before) => subsets.map((removed) => {
  const known = recalled({ missing: missing.map(fileOf), expected: expected.map(fileOf), before: before.map(fileOf), removed: removed.map((place) => fileOf(place).slice(10, -8)), top: 3 });
  return [missing, expected, before, removed, known.missing.map((file) => Number(file.slice(0, 9))), known.floor];
}))));
const digestSets = [0, 1, 2].flatMap((one) => [0, 1, 2].map((two) => Object.fromEntries([["1", one], ["2", two]].filter(([, held]) => held).map(([id, held]) => [id, String(held)]))));
const digests = digestSets.flatMap((was) => digestSets.flatMap((fresh) => digestSets.flatMap((found) => [[], ["1"], ["1", "2"]].map((listed) => {
  const kept = keptDigests(was, fresh, listed);
  return [was, fresh, found, listed, kept, ["1", "2"].map((id) => untouched(kept[id], found[id] ?? null))];
}))));
const python = `
import importlib, json, sys
sys.path.insert(0, sys.argv[1])
import _dafny, RunPolicy as policy
rules = policy.default__
wrong = 0
pairs, names, tops, starts, rebuilds, digests = json.load(sys.stdin)
numbered = lambda held: _dafny.Map({int(id): int(digest) for id, digest in held.items()})
for was, fresh, found, listed, kept, same in digests:
    told = rules.Kept(numbered(was), numbered(fresh), _dafny.Set(int(id) for id in listed))
    if told != numbered(kept) or [rules.Untouched(told, numbered(found), id) for id in (1, 2)] != same:
        wrong += 1
        print("digests are kept differently", was, fresh, found, listed, kept, same)
runs_at = lambda places: _dafny.Set(policy.Run_Run(place, place, 1) for place in places)
for missing, expected, before, removed, kept, floor in rebuilds:
    told = rules.StillExpected(runs_at(missing), runs_at(expected), runs_at(before), _dafny.Set(removed))
    if sorted(run.id_ for run in told.Elements) != sorted(kept) or floor != 3:
        wrong += 1
        print("a rebuild keeps other runs", missing, expected, before, removed, kept, floor)
for found, stored, placed, tied, start in starts:
    told = rules.StartFrom(getattr(policy, f"Found_{found}")(), stored, placed, tied)
    if type(told).__name__ != f"Start_{start}":
        wrong += 1
        print("starts differently", found, stored, placed, tied, start)
for case, answer in pairs:
    runs = {run["id"]: policy.Run_Run(run["id"], run["place"], run["second"]) for run in case["runs"]}
    ordered = [runs[id] for id in answer["order"]]
    sound = len(ordered) == len(runs) and all(rules.Before(a, b) for i, a in enumerate(ordered) for b in ordered[i + 1:])
    listed = _dafny.SeqWithoutIsStrInference(ordered)
    gone = [run.id_ for run in rules.Doomed(listed, case["keep"], _dafny.Set(case["needed"]))]
    if not sound or [rules.PlaceAfter(listed, top) for top in tops] != answer["next"] or [rules.TopOf(top, listed) for top in tops] != answer["top"] or gone != answer["gone"]:
        wrong += 1
        print("differs", json.dumps([case, answer, gone]))
        if wrong == 3:
            break
sys.path.insert(0, sys.argv[2])
history = importlib.import_module("history")
for name, found in names:
    told = history.parts(name)
    if (told and [told[0], told[2]]) != (found or None):
        wrong += 1
        print("reads a name differently", json.dumps([name, found, told]))
print(len(pairs), "cases of up to 4 runs and", len(names), "file names and", len(starts), "ways to find the history and", len(rebuilds), "histories to rebuild and", len(digests), "sets of digests, the code and the proved rule agree" if not wrong else "cases compared")
sys.exit(1 if wrong or not pairs else 0)
`;
const result = runWithInput("python3", ["-I", "-B", "-c", python, kernel, reader], JSON.stringify([cases.map(({ runs, keep, needed }, index) => [{ runs: runs.map(({ id, place, second }) => ({ id, place, second })), keep, needed }, answers[index]]), readNames, TOPS, starts, rebuilds, digests]));
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.status ?? 1;
