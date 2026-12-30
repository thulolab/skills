"""Qualitative selection rules of DE212024000601U1 with invented inputs.

No weights, thresholds or formulas are disclosed; every number here is made up.
"""


def choose_highest_source(candidates):
    """Claim 2: pick the candidate tied to the highest rated associated item."""
    rated = {name: q for name, q in candidates.items() if q is not None}
    return max(rated, key=rated.get)


def above_plurality(chosen, others):
    """Claim 23: the chosen score exceeds several other scores, not always all."""
    return sum(chosen > other for other in others) >= 2


def may_rate_higher(a, b):
    """[0034]: more inbound than outbound can rate above the reverse case."""
    return a[0] > a[1] and b[0] < b[1]


def check(label, ok):
    assert ok, label
    print("ok", label)


check("invented: claim 2 picks source rated 0.9", choose_highest_source({"a": 0.4, "b": 0.9, "c": None}) == "b")
check("invented: claim 23 holds while a higher score exists", above_plurality(0.7, [0.2, 0.5, 0.8]))
check("invented: [0034] 30 in 5 out may beat 2 in 40 out", may_rate_higher((30, 5), (2, 40)))
