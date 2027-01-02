import { picked, propose } from "../../../skills/growth/thulolab-website/assets/kit/scripts/lib/release-plan.ts";

const article = (path, slot, others = [], file = path + ".md") => ({ file, path, others, slot });
const request = (articles, more = {}) => ({ articles, routes: ["home"], perDay: 2, perWeek: 2, today: 7, ...more });
const fill = (from = 8) => ({ action: "schedule", from });
const shift = (from, days) => ({ action: "shift", from, days });
const product = (...lists) => lists.reduce((all, list) => all.flatMap((had) => list.map((item) => [...had, item])), [[]]);
const subsets = (list) => list.reduce((all, item) => all.flatMap((had) => [had, [...had, item]]), [[]]);
const landed = (q, m) => m.action === "schedule" ? propose(q, m.from).entries ?? picked(m, q.articles).map(({ file, path }) => ({ file, path, day: m.from })) : picked(m, q.articles).map(({ file, path, slot }) => ({ file, path, day: slot + m.days }));

const bent = (q, m) => {
  const good = landed(q, m), changed = (i, more) => good.map((entry, k) => (k === i ? { ...entry, ...more } : entry));
  return [good, good.slice(1), [...good, ...good.slice(0, 1)], [...good].reverse(), ...good.flatMap((entry, i) => [1, -1, 7, 3650].map((by) => changed(i, { day: entry.day + by }))), ...good.flatMap((_, i) => [changed(i, { path: "other" }), changed(i, { file: "other" })])]
    .map((entries) => ({ q, m, entries }));
};
const plain = (q, m) => ({ q, m, entries: landed(q, m) });

const limits = () => product([-1, 0, 1, 2, 3], [-1, 0, 1, 2, 3], [0, 1, 2, 3]).map(([perDay, perWeek, n]) => plain(request(["a", "b", "c"].slice(0, n).map((path) => article(path, "queue")), { perDay, perWeek }), fill()));

const moves = () => [
  ...product([6, 7, 8, 9], ["queue", 8, null]).map(([from, slot]) => plain(request([article("a", slot)]), fill(from))),
  ...product([7, 8, 9, 15, 20], [-3651, -3650, -13, -12, -8, -7, -1, 0, 1, 7, 3650, 3651], [8, 15, 20]).map(([from, days, slot]) => plain(request([article("a", slot), article("b", 15)]), shift(from, days))),
];

const names = () => {
  const slots = ["queue", 3, 9, 16, null];
  const two = product(subsets(["a", "b", "home", "lost"]), subsets(["a", "b"]), slots, slots, [fill(), shift(9, 7)]).map(([one, other, s, t, m]) => plain(request([article("a", s, one), article("b", t, other)]), m));
  const three = product(subsets(["b", "c"]), subsets(["a", "c"]), subsets(["a", "b"]), [1, 2, 3]).map(([a, b, c, perDay]) => plain(request([article("a", "queue", a), article("b", "queue", b), article("c", "queue", c)], { perDay }), fill()));
  const twice = product(["a", "b"], ["a.md", "b.md"]).map(([path, file]) => plain(request([article("a", "queue"), article(path, 9, [], file)]), fill()));
  return [...two, ...three, ...twice];
};

const pair = (s, t) => [article("a", s, ["b"]), article("b", t, ["a"])];
const entries = () => [
  ...product(["queue", 8, 10, 16], ["queue", 8, 12], [1, 2]).flatMap(([s, t, perDay]) => bent(request([...pair(s, t), article("c", "queue")], { perDay }), fill())),
  ...product([9, 10, 16], [10, 15, 17], [-7, -1, 1, 7], [1, 2]).flatMap(([s, t, days, perDay]) => bent(request([...pair(16, 16), article("c", s), article("d", t)], { perDay, perWeek: 2 }), shift(15, days))),
];

const mixed = () => {
  let seed = 20270101;
  const pick = (list) => list[(seed = (seed * 48271) % 2147483647) % list.length];
  const groups = [["a"], ["b", "b2"], ["c"], ["d", "d2", "d3"], ["e"]];
  return Array.from({ length: 6000 }, () => {
    const slots = pick([["queue"], ["queue", 9], ["queue", "queue", 8, 11, 15, 21], [8, 9, 15, 16, 22, 30], [3, 7, 8, 14, 15]]);
    const articles = groups.slice(0, pick([2, 3, 4, 5])).flatMap((group) => { const together = pick(slots); return group.map((path) => article(path, pick([true, true, false]) ? together : pick(slots), group.filter((name) => name !== path))); });
    const q = request(articles, { perDay: pick([1, 2, 3, 4]), perWeek: pick([1, 2, 3]) });
    return plain(q, pick([fill(pick([8, 10, 14])), fill(8), shift(pick([8, 15]), pick([-7, -1, 1, 6, 7, 14]))]));
  });
};

export const allCases = () => [...limits(), ...moves(), ...names(), ...entries(), ...mixed()];
