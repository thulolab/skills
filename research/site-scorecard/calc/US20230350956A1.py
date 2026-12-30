"""Disclosed arithmetic of US20230350956A1, its worked examples and labelled invented probes."""
import math

EDGES = {301: (330, 332), 302: (330, 334), 303: (330, 336), 304: (332, 334), 305: (334, 338),
         306: (334, 340), 307: (332, 338), 308: (338, 340), 309: (334, 342), 310: (336, 342),
         311: (342, 344), 312: (336, 344), 313: (336, 346)}


def description_weight(count):
    return 1 + math.log(count)


def claim_weight(count):
    return math.log(count)


def link_score(weight, neighbour_score):
    return weight * neighbour_score


def reliability(pairs):
    total = sum(weight for weight, _ in pairs)
    if total == 0:
        return None
    return sum(link_score(weight, score) for weight, score in pairs) / total


def propagate(neighbours, seeds, rounds):
    scores = {node: seeds.get(node, 0.0) for node in neighbours}
    for _ in range(rounds):
        step = {}
        for node, edges in neighbours.items():
            value = reliability([(weight, scores[other]) for other, weight in edges])
            step[node] = seeds[node] if node in seeds else (scores[node] if value is None else value)
        scores = step
    return scores


def check(label, condition):
    print(("PASS " if condition else "FAIL ") + label)
    assert condition, label


def main():
    print("Patent examples")
    check("para 0061, vertex 342 first iteration = 0.3", abs(reliability([(3, 1), (5, 0), (2, 0)]) - 0.3) < 1e-12)
    second = reliability([(3, 1), (5, 0.5), (2, 0)])
    check(f"FIG 5 shows 0.5 for vertex 342, stated weights give {second:.2f}", abs(second - 0.55) < 1e-12)
    check("para 0066, 0.7 x 5 = 3.5", abs(link_score(5, 0.7) - 3.5) < 1e-12)
    check("para 0071, -0.5 x 5 = -2.5", link_score(5, -0.5) == -2.5)
    check("para 0044, 1+ln2, 1+ln9, 1+ln1", [round(description_weight(n), 4) for n in (2, 9, 1)] == [1.6931, 3.1972, 1.0])
    check("para 0044, 10 hyperlinks + 5 user edges x 0.5 = 12.5, weight 1+ln12.5", abs(description_weight(10 + 5 * 0.5) - 3.5257) < 1e-4)
    check("FIG 5 vertex 346 = its only neighbour's previous 0.5", reliability([(1, 0.5)]) == 0.5)
    bound = 2 * 0.3 / (2 + 4)
    check(f"FIG 5 vertex 334 = 0.2 is unreachable with w309 = 2 and other weights at least 1, bound {bound:.2f}", bound < 0.2)

    print("Claim wording against description")
    check("claims 3 (second) and 11: ln(1) = 0 for a single edge", claim_weight(1) == 0)
    check("all single edges under claim wording give a zero denominator", reliability([(claim_weight(1), 1), (claim_weight(1), 1)]) is None)

    print("Invented probes")
    check("invented: one user edge discounted to 0.25 gives a negative weight", description_weight(0.25) < 0)
    check("invented: one comment link discounted to count 0.001 gives a negative weight", description_weight(0.001) < 0)
    check("invented: one link from a seed scores 1.0", reliability([(1, 1.0)]) == 1.0)
    fifty = reliability([(description_weight(1), 1.0)] * 50)
    check("invented: fifty seed links also score 1.0, count is not rewarded", abs(fifty - 1.0) < 1e-12)
    diluted = reliability([(1, 1.0)] + [(1, 0.0)] * 9)
    check("invented: nine unscored inbound links cut a high score from 1.0 to 0.1", abs(diluted - 0.1) < 1e-12)
    low_before = reliability([(1, 1.0)])
    low_after = reliability([(1, 1.0)] + [(1, 0.0)] * 99)
    check("invented: ninety nine clean outbound links cut a low score from 1.0 to 0.01", low_before == 1.0 and abs(low_after - 0.01) < 1e-12)
    check("invented: weights 2 and 1 on scores 0.9 and 0.3 average to 0.7", abs(reliability([(2, 0.9), (1, 0.3)]) - 0.7) < 1e-12)

    graph = {}
    for source, target in EDGES.values():
        graph.setdefault(source, []).append((target, 1))
        graph.setdefault(target, []).append((source, 1))
    final = propagate(graph, {344: 1.0}, 2000)
    check("invented: FIG 3 graph, undirected, unit weights, one fixed seed, every vertex converges to 1.0",
          all(abs(value - 1.0) < 1e-6 for value in final.values()))
    chain = {0: [], **{n: [(n - 1, 1)] for n in range(1, 11)}}
    check("invented: a ten hop directed chain from a seed keeps 1.0 with no distance decay", propagate(chain, {0: 1.0}, 20)[10] == 1.0)
    island = {1: [(2, 1)], 2: [(1, 1)]}
    check("invented: a cycle with no seed stays 0", propagate(island, {}, 50) == {1: 0.0, 2: 0.0})


if __name__ == "__main__":
    main()
