"""US20230394086A1: the two weighted aggregates and the claimed closeness inference.

All weights, scores, thresholds and factors below are invented; the patent gives only the example
comment weights 0.4 and 0.6. Range normalization is not implemented because no method is disclosed.
"""
from math import isclose


def first_aggregate(emoji, other, a, b):
    return a * emoji + b * other


def second_aggregate(first, translated, c):
    return first + c * translated


def query_emoji_matches(match_by_emoji, closeness_by_pair, query_emoji, high_match, high_closeness):
    return any(
        factor >= high_match and closeness_by_pair.get((query_emoji, other), 0) >= high_closeness
        for other, factor in match_by_emoji.items()
    )


def check(name, ok):
    print(("ok   " if ok else "FAIL ") + name)
    assert ok, name


a, b, c = 0.5, 0.3, 0.2
p = first_aggregate(0.9, 0.4, a, b)
s = second_aggregate(p, 0.8, c)
check("patent example comment weights 0.4 and 0.6 sum to 1", isclose(0.4 + 0.6, 1.0))
check("invented: S equals the expanded three term sum", isclose(s, a * 0.9 + b * 0.4 + c * 0.8))
check("invented: with all factors 1, P is 0.8 and S is 1.0", isclose(first_aggregate(1, 1, a, b), 0.8) and isclose(second_aggregate(first_aggregate(1, 1, a, b), 1, c), 1.0))
metadata = {"thumbs_up": 0.9}
closeness = {("smile", "thumbs_up"): 0.8, ("frown", "thumbs_up"): 0.1}
check("invented: close emoji inherits the match", query_emoji_matches(metadata, closeness, "smile", 0.7, 0.7))
check("invented: opposite emoji does not", not query_emoji_matches(metadata, closeness, "frown", 0.7, 0.7))
