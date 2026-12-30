"""Sampling, normalization and update rules of US8442984B1. Inputs marked invented are not from the patent."""


def normalize_as_printed(value, maximum, minimum):
    if maximum == minimum:
        return None
    return value / (maximum - minimum)


def indicator(site_signals, ranges):
    values = [normalize_as_printed(v, ranges[k][1], ranges[k][0]) for k, v in site_signals.items()]
    return sum(v for v in values if v is not None)


def stratum(score, low, high):
    return "low" if score < low else "high" if score > high else "middle"


def rater_group_valid(scores, low, high):
    return {stratum(s, low, high) for s in scores} == {"low", "middle", "high"}


def distribution_valid(counts):
    return counts["low"] < counts["middle"] and counts["high"] < counts["middle"]


def keep_for_training(rated):
    return [site for site, category in rated if category not in {"spam", "obscene", "did not load"}]


def needs_update(old, new, fraction=0.10):
    return old != 0 and abs(new - old) / old >= fraction - 1e-12


def check(name, condition, detail):
    assert condition, name
    print(f"ok {name}: {detail}")


counts = {"low": 100, "high": 100, "middle": 800}
check("patent sample totals 1000", sum(counts.values()) == 1000 and distribution_valid(counts), counts)
check("printed fraction leaves 0 to 1 (invented 10..20)", normalize_as_printed(15, 20, 10) == 1.5, 1.5)
check("printed fraction is in range when minimum is 0 (invented)", normalize_as_printed(15, 20, 0) == 0.75, 0.75)
check("zero range undefined", normalize_as_printed(5, 5, 5) is None, "not disclosed")
check("summed indicator (invented)", indicator({"subs": 5, "pr": 2}, {"subs": (0, 10), "pr": (0, 4)}) == 1.0, 1.0)
check("rater group needs all three strata (invented)", rater_group_valid([0.5, 2, 4.5], 1, 4) and not rater_group_valid([2, 3], 1, 4), "low 1, high 4")
check("category filter (invented)", keep_for_training([("a", "valid"), ("b", "spam"), ("c", "did not load")]) == ["a"], ["a"])
check("10 percent trigger (invented 5.0 to 5.5)", needs_update(5.0, 5.5), True)
