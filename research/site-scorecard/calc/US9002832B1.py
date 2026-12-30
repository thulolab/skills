"""Executable forms of the US9002832B1 link quality algorithms.

Figure 2 comes from the patent. Every score, count and boundary used elsewhere is INVENTED.
"""
import math


def diversify(candidates, keep=lambda n: 1):
    groups = {}
    for site, score in candidates:
        groups.setdefault(site, []).append(score)
    return [(site, s) for site, scores in groups.items() for s in sorted(scores, reverse=True)[:keep(len(scores))]]


def drop_boilerplate(resources):
    return [r for r in resources if any(place != "boilerplate" for place in r["placements"])]


def assign(score, bounds):
    for name, low, high in bounds:
        if low <= score < high:
            return name
    raise ValueError(score)


def weighted_denominator(vital, good, bad, weight):
    total = weight * vital + good + bad
    return None if total == 0 else (weight * vital + good) / total


def raw_denominator(vital, good, bad, weight):
    total = vital + good + bad
    return None if total == 0 else (weight * vital + good) / total


def low_quality(ratio, threshold):
    return ratio is not None and ratio < threshold


def demote(score, ratio, kind):
    return score * {"sqrt": math.sqrt(ratio), "log": math.log(ratio), "identity": ratio}[kind]


def check(label, condition):
    assert condition, label
    print("ok", label)


figure_two = [("A", .4), ("A", .6), ("B", .5), ("C", .2), ("C", .9), ("D", .3), ("D", .1), ("E", .7)]
check("FIG. 2 eight linking resources (invented scores) collapse to five", len(figure_two) == 8 and len(diversify(figure_two)) == 5)
check("highest score represents site C", dict(diversify(figure_two))["C"] == .9)
check("sqrt(N) variant keeps 2 of 4 from one site (invented)", len(diversify([("X", i / 10) for i in range(4)], lambda n: int(math.sqrt(n)))) == 2)
pages = [{"id": 1, "placements": ["boilerplate"]}, {"id": 2, "placements": ["boilerplate", "body"]}]
check("boilerplate-only resource dropped, mixed resource kept (invented)", [r["id"] for r in drop_boilerplate(pages)] == [2])
bounds = [("bad", 0, .3), ("good", .3, .7), ("vital", .7, 1.01)]
check("group assignment with invented ranges", [assign(q, bounds) for q in (.1, .5, .9)] == ["bad", "good", "vital"])
weighted, raw = weighted_denominator(1, 3, 6, 5), raw_denominator(1, 3, 6, 5)
check(f"invented 1/3/6 w=5: claim 22 gives {weighted:.3f}, claim 3 gives {raw:.3f}", round(weighted, 3) == .571 and raw == .8)
check("raw denominator exceeds 1 (invented 3/0/1 w=10)", raw_denominator(3, 0, 1, 10) == 7.5)
check("weighted denominator stays in [0,1] for every small count", all(0 <= weighted_denominator(v, g, b, w) <= 1 for v in range(5) for g in range(5) for b in range(5) for w in (5, 10, 15, 20) if v + g + b))
check("zero resources has no disclosed value", weighted_denominator(0, 0, 0, 5) is None and raw_denominator(0, 0, 0, 5) is None)
flags = [low_quality(weighted_denominator(1, 0, 40, 5), t) for t in (.05, .10, .15, .20)]
check("same site flips with threshold choice (invented 1/0/40)", flags == [False, False, True, True])
check("rating exactly at threshold is not below it", not low_quality(.10, .10))
check("sqrt demotion lowers a score", demote(100, .25, "sqrt") == 50)
check("literal log variant gives a negative score", demote(100, .25, "log") < 0)
