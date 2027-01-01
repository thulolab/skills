const A = 'gap "a"', B = 'gap "b"', OTHER = "other";
const ANY = { rule: "r", kind: 'gap ""', page: null }, ONE = { rule: "r", kind: 'gap ""', page: "/1/" };
const product = (...lists) => lists.reduce((all, list) => all.flatMap((had) => list.map((item) => [...had, item])), [[]]);
const table = (entries) => {
  const out = {};
  for (const [rule, page, value] of entries) if (value !== null) (out[rule] ??= {})[page] = value;
  return out;
};
const debt = (adopted, one, two = null, open = []) => ({ adopted, places: table([["r", "/1/", one], ["r", "/2/", two]]), open });

export const KNOWN = [null, 1, 2, [A], [B], [A, B], [A, A], [OTHER]];
const SECOND = [null, [A]];
const ADOPTED = [{}, { r: 1 }, { r: 2 }, { r: 1, s: 1 }];
const VERSIONS = [{ r: 1 }, { r: 2 }, { r: 1, s: 1 }];
const OPEN = [[], [ANY], [ONE]];
const FOUND = [[], [A], [B], [A, B], [B, A, A], [OTHER, A]];

const changes = () => [
  ...product(KNOWN, KNOWN, SECOND, SECOND, ADOPTED, ADOPTED, VERSIONS).map(([one, now, two, next, had, has, versions]) => ({ ask: "growth", before: debt(had, one, two), after: debt(has, now, next), versions })),
  ...product(OPEN, OPEN, [null, 1, [A], [OTHER]], [null, 1, [A], [OTHER]], [null, [B]], [{}, { r: 1 }], ADOPTED, [{ r: 1 }, { r: 1, s: 1 }]).map(([open, left, one, now, next, had, has, versions]) => ({ ask: "growth", before: debt(had, one, null, open), after: debt(has, now, next, left), versions })),
];

const excuses = () => product(KNOWN, SECOND, ADOPTED, VERSIONS, [[], [ANY]], ["/1/", "/2/", "/3/"], ["r", "s"], FOUND).map(([one, two, adopted, versions, open, page, rule, texts]) => ({ ask: "tolerated", debt: debt(adopted, one, two, open), versions, rule, page, texts }));

const writes = () => product(["adopt", "prune"], KNOWN, ADOPTED, OPEN, VERSIONS, FOUND, [[], ["/1/"]]).map(([ask, one, adopted, open, versions, found, held], i) => ({
  ask, debt: debt(adopted, one, SECOND[i % 2], open), versions,
  run: { complete: true, crashed: false, found: table([["r", "/1/", found], ["r", "/2/", i % 3 ? [A] : null], ["s", "/1/", i % 5 ? null : [B]]]), held },
}));

const cutShort = () => product(["adopt", "prune"], KNOWN, ADOPTED, [[true, true], [false, false], [false, true]]).map(([ask, one, adopted, [complete, crashed]]) => ({ ask, debt: debt(adopted, one), versions: { r: 1 }, run: { complete, crashed, found: table([["r", "/1/", [A]]]), held: [] } }));

export const allCases = () => [...changes(), ...excuses(), ...writes(), ...cutShort()];
