export const scope = (path, key = path.replace(/^\/fr\//, "/"), deep = path !== "/" && path !== "/fr/") => ({ path, key, deep });
export const group = (id, paths, frozen = 0, opener = "owner", day = 1) => ({ id, scopes: paths.map((p) => (typeof p === "string" ? scope(p) : p)), frozen, opener, day });
export const entry = (owner, url, identity = url, day = 0) => ({ group: owner, identity, url, day });
export const evidence = (more = {}) => ({ indexed: 1, seen: 1, start: 1, end: 2, captured: true, ...more });
export const approval = ({ evidence: seen, ...more } = {}) => ({ group: "a", scopes: ["/a/"], size: 3, previous: 1, day: 3, named: true, version: 1, ...more, evidence: evidence(seen) });
export const state = (more = {}) => ({ groups: [group("a", ["/a/", "/fr/a/"]), group("b", ["/b/"])], entries: [], articles: [], approvals: [], ...more });
export const page = (url, sources = []) => ({ url, sources });
export const request = (more = {}) => ({ today: 9, published: [], pages: [], twins: [], recording: true, earlier: null, ...more });
export const present = (more) => ({ kind: "present", state: state(more) });
const make = (record, asked, limit = 2) => ({ limit, record, request: asked });

const subsets = (list) => list.reduce((all, item) => all.flatMap((had) => [had, [...had, item]]), [[]]);
const product = (...lists) => lists.reduce((all, list) => all.flatMap((had) => list.map((item) => [...had, item])), [[]]);
const ownerOf = (url) => (url.startsWith("/b/") ? "b" : "a");

const sequences = () => {
  const urls = ["/a/1/", "/a/2/", "/fr/a/1/", "/b/1/"];
  const grants = [[], [approval()], [approval({ size: 4, previous: 2 })], [approval({ group: "b", scopes: ["/b/"], size: 9 })]];
  return product(subsets(urls), subsets(urls), grants, [true, false]).map(([had, live, approvals, recording]) =>
    make(present({ entries: had.map((u) => entry(ownerOf(u), u)), approvals }), request({ published: had, pages: live.map((u) => page(u)), twins: [["/a/1/", "/fr/a/1/"]], recording })));
};

const approvals = () => {
  const entries = ["/a/1/", "/a/2/"].map((u) => entry("a", u));
  const counts = product([0, 1, 2, 3], [2, 3, 4], [-1, 0, 2, 3], [0, 1, 2, 3], [true, false], [true, false]).map(([previous, size, indexed, seen, captured, named]) =>
    make(present({ entries, approvals: [approval({ previous, size, named, evidence: { indexed, seen, captured } })] }), request()));
  const days = product([1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3], [0, 1, 2, 3]).map(([start, end, day, today, earlier]) => {
    const first = earlier ? [approval({ day: earlier, evidence: { start: 0, end: 0 } })] : [];
    return make(present({ entries, approvals: [...first, approval({ size: 5, previous: 2, day, evidence: { start, end } })] }), request({ today }));
  });
  const names = product(["a", "b", "x"], subsets(["/a/", "/fr/a/", "/b/"]), [0, 1, 2], [[], ["/a/3/"], ["/b/1/", "/b/2/", "/b/3/"]]).map(([owner, scopes, version, live]) =>
    make(present({ entries: [...entries, entry("b", "/b/1/")], approvals: [approval({ group: owner, scopes, version })] }), request({ pages: live.map((u) => page(u)) })));
  return [...counts, ...days, ...names];
};

const moves = () => {
  const urls = ["/a/1/", "/a/2/", "/b/1/"];
  const ledgers = [[], [entry("a", "/a/1/")], [entry("a", "/a/1/"), entry("b", "/b/1/", "/a/1/")], [entry("a", "/a/1/"), entry("a", "/a/2/")], [entry("a", "/a/1/"), entry("a", "/a/2/", "/a/1/")], [entry("a", "/a/2/", "/a/1/")], [entry("x", "/a/1/")], [entry("a", "/a/1/"), entry("b", "/a/1/", "/a/2/")]];
  const origins = [[], ["/a/1/"], ["/a/2/", "/a/1/"]];
  return product(ledgers, subsets(urls), origins, origins, [1, 2], [true, false]).map(([entries, live, one, two, limit, recording]) =>
    make(present({ entries }), request({ pages: live.map((u, i) => page(u, (i ? two : one).filter((s) => s !== u))), recording }), limit))
    .concat(make(present(), request({ pages: [page("/a/1/"), page("/a/1/", ["/b/1/"])] })));
};

const folders = () => {
  const paths = [scope("/"), scope("/a/"), scope("/a/x/"), scope("/fr/a/"), scope("/fr/"), scope("a", "a", true), scope("/b", "/b", true), scope("", "", true)];
  const urls = ["/", "/p/", "/a/", "/a/x/1/", "/fr/a/1/", "/b/1/", "a"];
  const pairs = product(paths, paths, urls).map(([one, other, url]) => make(present({ groups: [group("a", [one]), group("b", [other])] }), request({ pages: [page(url)], twins: [[url, url]], recording: false })));
  const shapes = product(["", "a", "b"], ["a", "b"], [0, 1, 2], ["/a/1/", "/fr/a/1/", "/b/1/"]).map(([one, other, n, url]) => make(present({ groups: [group(one, ["/a/", "/fr/a/"].slice(0, n)), group(other, ["/b/"])] }), request({ pages: [page(url)] })));
  const twins = product(subsets(["/a/1/", "/fr/a/1/", "/b/1/"]), [["/a/1/", "/b/1/"], ["/fr/a/1/", "/a/1/"], ["/b/1/", "/b/1/"]]).map(([live, pair]) => make(present(), request({ pages: live.map((u) => page(u)), twins: [pair] })));
  return [...pairs, ...shapes, ...twins];
};

const records = () => {
  const urls = ["/a/1/", "/a/2/", "/b/1/"];
  const lost = ["missing", "corrupt"].flatMap((kind) => [true, false].map((recording) => make({ kind }, request({ recording }))));
  const kept = product(subsets(urls), subsets(urls), subsets(urls)).map(([published, had, articles]) => make(present({ entries: had.map((u) => entry(ownerOf(u), u)), articles }), request({ published })));
  const frozen = product([-1, 0, 1, 2, 3], subsets(urls), subsets(urls), [1, 2]).map(([n, had, live, limit]) =>
    make(present({ groups: [group("a", ["/a/"], n, "migrate"), group("b", ["/b/"])], entries: had.map((u) => entry(ownerOf(u), u)) }), request({ pages: live.map((u) => page(u)) }), limit));
  const typed = product([0, 1, 2], [0, 1, 2], ["owner", "migrate"], subsets(urls), [true, false]).map(([n, before, opener, had, known]) =>
    make(present({ groups: [group("a", ["/a/"], n, opener), group("b", ["/b/"])], entries: had.map((u) => entry(ownerOf(u), u)) }), request({ earlier: [group("b", ["/b/"]), ...(known ? [group("a", ["/a/"], before, opener)] : [])] }), 1));
  return [...lost, ...kept, ...frozen, ...typed];
};

const openings = () => {
  const openers = ["", "owner", "other", "migrate"], a = (opener, day) => group("a", ["/a/"], 0, opener, day), b = (opener, day) => group("b", ["/a/x/"], 0, opener, day);
  const before = [null, [], [a("migrate", 1)], [a("owner", 1)], [a("owner", 1), b("owner", 1)], [b("migrate", 2)]];
  return product(openers, openers, [1, 2, 3], before, [true, false]).map(([one, other, day, earlier, recording]) =>
    make(present({ groups: [a(one, 1), b(other, day)] }), request({ today: 2, earlier, recording })));
};

const laterFolders = () => {
  const entries = [entry("a", "/a/1/"), entry("a", "/fr/a/2/"), entry("b", "/b/1/")], urls = ["/a/1/", "/a/3/", "/fr/a/2/", "/fr/a/3/", "/b/1/"];
  const grants = [[["/a/"]], [["/a/", "/fr/a/"]], [["/fr/a/"]], [["/a/", "/fr/a/"], ["/a/"]], [["/a/"], ["/a/", "/fr/a/"]]];
  return product(subsets(entries), grants, subsets(urls), [[], ["/a/1/"], ["/fr/a/2/"], ["/b/1/"]], [true, false]).map(([had, scopes, live, sources, recording]) =>
    make(present({ entries: had, approvals: scopes.map((paths, at) => approval({ scopes: paths, size: 5 + at, previous: 1, day: 3 + at, evidence: { start: 1, end: 2 + 2 * at } })) }), request({ pages: live.map((u) => page(u, sources.filter((s) => s !== u))), recording })));
};

const cohorts = () => {
  const evidenced = product([1, 2, 3, 4], [1, 2, 3, 4], [null, 1, 3], [1, 2, 3], [1, 2, 3], [3, 4]).map(([one, two, moved, start, previous, today]) => {
    const entries = [entry("a", "/a/1/", "/a/1/", one), entry("a", "/a/2/", "/a/2/", two), ...(moved === null ? [] : [entry("a", "/a/3/", "/a/1/", moved)])];
    return make(present({ entries, approvals: [approval({ size: 5, previous, evidence: { start, end: 3 } })] }), request({ today }));
  });
  const frozen = product([1, 2, 3], [1, 2, 3], [0, 1, 2], [1, 2, 3]).map(([one, two, n, day]) =>
    make(present({ groups: [group("a", ["/a/"], n, "migrate", day)], entries: [entry("a", "/a/1/", "/a/1/", one), entry("a", "/a/2/", "/a/2/", two)] }), request()));
  return [...evidenced, ...frozen];
};

export const allCases = () => [...sequences(), ...approvals(), ...moves(), ...folders(), ...openings(), ...laterFolders(), ...cohorts(), ...records()];
