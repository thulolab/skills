"""Algorithms disclosed in US10055467B1, with the patent's example constants.

The patent names sigmoid functions but gives no functional form, so every
sigmoid here is an invented stand-in. Click logs, scores and counts are invented.
Thresholds 0.65 and 10, constant ranges a, b, c and base values are the
patent's illustrations.
"""
import math


def invented_sigmoid(value, base, midpoint, slope):
    return base + (1 - base) / (1 + math.exp(-slope * (value - midpoint)))


def count_unique_and_repeat_clicks(clicks, session_gap):
    """clicks: (time, user, query, resource) for one group, in any order."""
    unique_users, repeat_users, earlier = set(), set(), {}
    for time, user, query, resource in sorted(clicks):
        unique_users.add(user)
        key = (user, query, resource)
        if key in earlier and time - earlier[key] > session_gap:
            repeat_users.add(user)
        earlier[key] = time
    return len(unique_users), len(repeat_users)


def fraction(numerator, denominator):
    return None if denominator == 0 else numerator / denominator


def average_duration(durations, cap):
    return sum(min(d, cap) for d in durations) / len(durations)


def query_metric(s, q, a, b, c):
    return None if q == 0 else max(s - a, 0) * b / q ** c


def combine_mean(s_rcf, s_dvf):
    return (s_rcf + s_dvf) / 2


def combine_weighted(s_rcf, s_dvf, w):
    return min(w * s_rcf + (1 - w) * s_dvf, 1)


def combine_protected(s_rcf, s_dvf, w, s_rcf_second):
    return min(w * s_rcf + (1 - w) * s_dvf + w * s_rcf_second, 1)


def group_factor(combined, protection):
    return combined + protection


def first_factor(score, t1, factor):
    return (t1 + (score - t1) * factor) / score


def third_factor_as_printed_in_summary(score, t1, factor):
    return t1 * (score - t1) * factor / score


def smoothing(value, q, p):
    return 1 if value <= q else (1 - value) / (1 - p)


def second_factor(first, score, t2, q, p):
    denominator = math.log(score, t2) * smoothing(first, q, p)
    return first if denominator < 1 else first / denominator


def resource_factor(navigational, score, t1, t2, factor, q, p):
    """Branch order and 'below' wording of FIG. 6."""
    if navigational or score < t1:
        return 1
    first = first_factor(score, t1, factor)
    return first if score < t2 else second_factor(first, score, t2, q, p)


def check(name, condition):
    assert condition, name
    print("ok", name)


clicks = [(0, "u1", "q", "r"), (100, "u1", "q", "r"), (200, "u1", "q", "r"),
          (0, "u2", "q", "r"), (5, "u2", "q", "r"),
          (0, "u3", "q", "r"), (100, "u3", "other", "r"),
          (0, "u4", "q", "r"), (100, "u4", "q", "r2")]
unique, repeat = count_unique_and_repeat_clicks(clicks, 30)
check("one repeat click per user; same session, other query or other resource do not count", (unique, repeat) == (4, 1))
check("RCF = RC/UC", fraction(repeat, unique) == 0.25)
check("zero unique clicks undefined, patent silent", fraction(0, 0) is None)
check("DVF can exceed 1", fraction(300, 100) == 3)
check("duration cap of 300 s bounds a non returning click", average_duration([20, 40, 9999], 300) == 120)

check("GS is zero at or below a", query_metric(10, 100, 10, 1000, 0.8) == 0)
check("GS with invented s=110 q=32 c=0.8", math.isclose(query_metric(110, 32, 10, 1000, 0.8), 100 * 1000 / 32 ** 0.8))
check("zero clicked queries undefined, patent silent", query_metric(20, 0, 10, 1000, 0.8) is None)

s_rcf = invented_sigmoid(0.25, 0.1, 0.3, 20)
s_dvf = invented_sigmoid(0.5, 0.1, 1.0, 4)
check("invented sigmoids stay between base and 1", all(0.1 <= v <= 1 for v in (s_rcf, s_dvf)))
check("weighted form at w = 0.5 equals the mean", math.isclose(combine_weighted(s_rcf, s_dvf, 0.5), combine_mean(s_rcf, s_dvf)))
check("second sigmoid large enough forces combined factor to 1", combine_protected(0.4, 0.3, 0.5, 2.0) == 1)
check("M = combined + PF can reach 2, no cap disclosed", group_factor(1, 1) == 2)

t1, t2 = 0.65, 10
check("f1 equals 1 at IS = T1", math.isclose(first_factor(t1, t1, 0.4), 1))
check("f1 falls with IS when M < 1", first_factor(8, t1, 0.4) < first_factor(2, t1, 0.4))
check("f1 rises with IS when M > 1", first_factor(8, t1, 1.5) > first_factor(2, t1, 1.5))
check("modified score is T1 + (IS - T1) * M", math.isclose(8 * first_factor(8, t1, 0.4), t1 + (8 - t1) * 0.4))
check("factor floor stays above M", first_factor(1e9, t1, 0.1) >= 0.1)
check("summary f3 without the plus gives 0 at IS = T1, unlike f1",
      third_factor_as_printed_in_summary(t1, t1, 0.4) == 0)
check("g is continuous at Q only if P = Q",
      math.isclose(smoothing(0.6000001, 0.6, 0.6), 1, abs_tol=1e-5) and not math.isclose(smoothing(0.6000001, 0.6, 0.2), 1, abs_tol=1e-2))
check("f2 = f1/2 at IS = 100 with T2 = 10 and f1 <= Q", math.isclose(second_factor(0.4, 100, t2, 0.5, 0.5), 0.2))
check("f1 = 1 gives zero product, so f2 = f1", second_factor(1, 100, t2, 0.5, 0.5) == 1)
check("with f1 above Q the denominator shrinks and f2 = f1", second_factor(0.9, 20, t2, 0.5, 0.5) == 0.9)

check("navigational query unchanged", resource_factor(True, 8, t1, t2, 0.4, 0.5, 0.5) == 1)
check("score below T1 unchanged", resource_factor(False, 0.5, t1, t2, 0.4, 0.5, 0.5) == 1)
check("score in band uses f1", resource_factor(False, 8, t1, t2, 0.4, 0.5, 0.5) == first_factor(8, t1, 0.4))
check("score at T2 uses the f2 branch and is continuous when f1 <= Q",
      math.isclose(resource_factor(False, t2, t1, t2, 0.4, 0.5, 0.5), first_factor(t2, t1, 0.4)))
