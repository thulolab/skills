"""US7533092B2: PageRank, TrustRank, Inverse PageRank, effective mass and farm topologies.

The equations are the patent's. The graph, seeds, page names, m values and eta are all INVENTED.
"""
DAMPING_RANGE = (0.7, 0.8, 0.85, 0.9)


def solve(nodes, edges, teleport, c, iterations=600):
    outdegree = {node: 0 for node in nodes}
    for source, _ in edges:
        outdegree[source] += 1
    x = dict.fromkeys(nodes, 0.0)
    for _ in range(iterations):
        nxt = {node: (1 - c) * teleport.get(node, 0.0) for node in nodes}
        for source, target in edges:
            nxt[target] += c * x[source] / outdegree[source]
        x = nxt
    return x


def pagerank(nodes, edges, c):
    return solve(nodes, edges, {node: 1 / len(nodes) for node in nodes}, c)


def trustrank(nodes, edges, seeds, c):
    return solve(nodes, edges, {seed: 1 / len(seeds) for seed in seeds}, c)


def inverse_pagerank(nodes, edges, c):
    return pagerank(nodes, [(target, source) for source, target in edges], c)


def effective_mass(p, t, c):
    n = len(p)
    return {node: n * (p[node] - t[node]) / (c * (1 - c)) for node in p}


def detect(p, mass, eta, top):
    ranked = sorted(mass, key=mass.get, reverse=True)[:top]
    return [node for node in ranked if mass[node] / p[node] >= eta]


def invented_graph(m=10):
    edges = [("seed", "good1"), ("seed", "good2"), ("good1", "good2"), ("good2", "seed")]
    edges += [(f"simple{i}", "s_simple") for i in range(m)]
    edges += [(f"back{i}", "s_back") for i in range(m)] + [("s_back", f"back{i}") for i in range(m)]
    edges += [(f"fan{i}", "popular") for i in range(6)]
    nodes = sorted({node for edge in edges for node in edge} | {"isolated"})
    return nodes, edges


def check(label, condition):
    assert condition, label
    print("ok", label)


def close(a, b):
    return abs(a - b) < 1e-9


M_SIZE = 10
for c in DAMPING_RANGE:
    nodes, edges = invented_graph(M_SIZE)
    n = len(nodes)
    p, t = pagerank(nodes, edges, c), trustrank(nodes, edges, ["seed"], c)
    mass = effective_mass(p, t, c)
    static = (1 - c) / n
    boost_simple = p["s_simple"] - static
    check(f"c={c} Eqn 1 residual is zero at every node",
          all(close(p[k], (1 - c) / n + c * sum(p[a] / sum(e[0] == a for e in edges) for a, b in edges if b == k)) for k in nodes))
    check(f"c={c} Eqn 3 exact for FIG. 3A: m c(1-c)/n", close(boost_simple, M_SIZE * c * (1 - c) / n))
    eqn4 = M_SIZE * c * (1 - c) / ((1 - c ** 2) * n)
    check(f"c={c} FIG. 3B full solution is Eqn 4 plus static term divided by (1-c^2)", close(p["s_back"], eqn4 + static / (1 - c ** 2)))
    check(f"c={c} Eqn 2 with separate (1-c)/n is not exact for FIG. 3B", not close(p["s_back"], eqn4 + static))
    check(f"c={c} Eqn 6 on FIG. 3A gives m + 1/c = {mass['s_simple']:.3f} for m=10", close(mass["s_simple"], M_SIZE + 1 / c))
    check(f"c={c} Eqn 6 on FIG. 3B gives (m + 1/c)/(1-c^2) = {mass['s_back']:.3f} for m=10", close(mass["s_back"], (M_SIZE + 1 / c) / (1 - c ** 2)))
    unreached = [k for k in nodes if t[k] == 0]
    check(f"c={c} M/p equals n/(c(1-c)) = {n / (c * (1 - c)):.0f} for every seed-unreached page, even isolated",
          "isolated" in unreached and all(close(mass[k] / p[k], n / (c * (1 - c))) for k in unreached))
    check(f"c={c} seed gets a negative effective mass", mass["seed"] < 0)

c = 0.85
nodes, edges = invented_graph()
p, t = pagerank(nodes, edges, c), trustrank(nodes, edges, ["seed"], c)
mass = effective_mass(p, t, c)
flagged = detect(p, mass, eta=2, top=4)
check(f"steps A to E flag the legitimate invented page 'popular' too: {flagged}", {"s_simple", "s_back", "popular"} <= set(flagged))
check("eta=2 flags even the isolated page when the whole list is kept", "isolated" in detect(p, mass, 2, len(nodes)))

leaked = edges + [("good2", "s_simple")]
mass_leak = effective_mass(pagerank(nodes, leaked, c), trustrank(nodes, leaked, ["seed"], c), c)
check(f"one trusted leak link turns farm mass {mass['s_simple']:.1f} into {mass_leak['s_simple']:.1f}", mass_leak["s_simple"] < 0)

relative = {k: (p[k] - t[k]) / p[k] for k in nodes}
check("invented alternative (p-t)/p is 1 for unreached pages, so it still cannot separate 'popular' from a farm",
      close(relative["popular"], 1) and close(relative["s_simple"], 1))

inv = inverse_pagerank(nodes, edges, c)
reverse_residual = all(close(inv[j], (1 - c) / len(nodes) + c * sum(inv[i] / sum(e[1] == i for e in edges) for a, i in edges if a == j)) for j in nodes)
check("Eqn 7 with U_ij = 1/indeg(i) equals PageRank on reversed links", reverse_residual)

chain = ["hub", "a", "b", "wide", "x", "y", "z", "d1", "d2", "d3"]
links = [("hub", "a"), ("a", "b"), ("b", "d1"), ("hub", "d2"), ("wide", "x"), ("wide", "y"), ("wide", "z")]
links += [(f"d{i}", "x") for i in (1, 2, 3)] + [("d1", "y"), ("d2", "y"), ("d3", "z")]
outlinks = {node: sum(s == node for s, _ in links) for node in chain}
by_inverse = inverse_pagerank(chain, links, c)
check("claim 4 outlink count and description Inverse PageRank pick different top seeds (invented)",
      max(chain, key=outlinks.get) == "wide" and max(chain, key=by_inverse.get) != "wide")
