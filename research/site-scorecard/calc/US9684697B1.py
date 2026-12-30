"""US9684697B1 algorithms in the form disclosed.

The patent discloses no sigmoid coefficients, no value for P or Q and no worked
numeric example. Every concrete number used below, other than the parameter
illustrations the text itself lists (base values, T1 0.65, T2 10, a, b, c,
duration caps), is an invented test input.
"""
import math


def invented_sigmoid(value, base, midpoint, slope):
    return base + (1 - base) / (1 + math.exp(-slope * (value - midpoint)))


def count_unique_and_repeat(clicks, session_gap):
    seen_users = set()
    repeat_users = set()
    history = {}
    for user, group, resource, query, time in sorted(clicks, key=lambda c: c[4]):
        seen_users.add((user, group))
        earlier = history.setdefault((user, group, resource, query), [])
        if any(time - then > session_gap for then in earlier):
            repeat_users.add((user, group))
        earlier.append(time)
    return len(seen_users), len(repeat_users)


def count_repeat_claim_one(clicks):
    seen = set()
    repeat_users = set()
    for user, group, resource, query, time in sorted(clicks, key=lambda c: c[4]):
        if (user, group, resource) in seen:
            repeat_users.add((user, group))
        seen.add((user, group, resource))
    return len(repeat_users)


def repeat_click_fraction(repeat, unique):
    return None if unique == 0 else repeat / unique


def deliberate_visit_fraction(deliberate, search_result):
    return None if search_result <= 0 else deliberate / search_result


def blend_average(s_rcf, s_dvf):
    return (s_rcf + s_dvf) / 2


def blend_weighted(s_rcf, s_dvf, w):
    return min(w * s_rcf + (1 - w) * s_dvf, 1)


def blend_weighted_with_second_sigmoid(s_rcf, s_dvf, s1_rcf, w):
    return min(w * s_rcf + (1 - w) * s_dvf + w * s1_rcf, 1)


def capped_duration(seconds_to_return, cap):
    return cap if seconds_to_return is None else min(seconds_to_return, cap)


def group_query_metric(s, q, a, b, c):
    return None if q == 0 else max(s - a, 0) * b / q ** c


def modification_factor(m_rcf_dvf, protection):
    return m_rcf_dvf + protection


def first_factor(initial, m, t1):
    return (t1 + (initial - t1) * m) / initial


def smoothing(f1, p, q):
    return 1 if f1 <= q else (1 - f1) / (1 - p)


def second_factor(initial, f1, t2, p, q):
    product = math.log(initial, t2) * smoothing(f1, p, q)
    return f1 if product < 1 else f1 / product


def resource_factor(navigational, initial, m, t1, t2, p, q):
    if navigational or initial < t1:
        return 1
    f1 = first_factor(initial, m, t1)
    if initial < t2:
        return f1
    return second_factor(initial, f1, t2, p, q)


def check(name, condition):
    assert condition, name
    print("ok", name)


DAY = 86400
clicks = [
    ("u1", "site", "/a", "x", 0), ("u1", "site", "/a", "x", 2 * DAY), ("u1", "site", "/a", "x", 4 * DAY),
    ("u2", "site", "/a", "x", 0), ("u2", "site", "/a", "y", 2 * DAY),
    ("u3", "site", "/a", "x", 0), ("u3", "site", "/b", "x", 2 * DAY),
    ("u4", "site", "/a", "x", 0), ("u4", "site", "/a", "x", 60),
]
unique, repeat = count_unique_and_repeat(clicks, DAY)
check("description rule, invented log: 4 unique users, 1 repeat user", (unique, repeat) == (4, 1))
check("claim 1 wording, same log, needs no query match or session gap: 3 repeat users", count_repeat_claim_one(clicks) == 3)
check("RCF 1/4", repeat_click_fraction(repeat, unique) == 0.25)
check("RCF undefined with no unique clicks, patent silent", repeat_click_fraction(0, 0) is None)
check("DVF may exceed 1, invented 30 direct over 10 search", deliberate_visit_fraction(30, 10) == 3)
check("DVF undefined at SRV 0, claims require SRV above zero", deliberate_visit_fraction(5, 0) is None)
check("average blend", blend_average(0.2, 0.8) == 0.5)
check("weighted blend stays at or below 1", blend_weighted(1, 1, 0.7) <= 1)
w, t = 0.0, 0.5
check("counterexample: at w 0 the second sigmoid term vanishes, so the RCF above T guarantee can fail",
      blend_weighted_with_second_sigmoid(1, 0.2, 100, w) == 0.2)
check("duration cap for a user who never returns", capped_duration(None, 600) == 600)
check("GS floor at zero", group_query_metric(5, 100, 10, 1000, 0.8) == 0)
check("GS undefined at q 0, patent silent", group_query_metric(50, 0, 10, 1000, 0.8) is None)
gs = group_query_metric(110, 1000, 10, 1000, 0.8)
print("note invented GS(s 110, q 1000, a 10, b 1000, c 0.8) =", round(gs, 3))
check("GS not scale free: tenfold s and q does not keep the value", group_query_metric(1100, 10000, 10, 1000, 0.8) > gs)
check("M can exceed 1 because PF is added with no cap", modification_factor(0.9, 0.5) > 1)
check("M above 1 turns f1 into a boost", first_factor(5, 1.4, 0.65) > 1)
T1, T2 = 0.65, 10
check("factor is 1 at IS equal to T1", abs(resource_factor(False, T1, 0.2, T1, T2, 0.9, 0.9) - 1) < 1e-12)
check("navigational query leaves score alone", resource_factor(True, 50, 0.05, T1, T2, 0.9, 0.9) == 1)
check("IS below T1 unchanged", resource_factor(False, 0.3, 0.05, T1, T2, 0.9, 0.9) == 1)
check("continuous at T2 when f1 is at most Q",
      abs(resource_factor(False, T2, 0.2, T1, T2, 0.9, 0.9) - first_factor(T2, 0.2, T1)) < 1e-12)
check("fallback f2 equals f1 when product below 1", second_factor(10, 1, T2, 0.9, 0.9) == 1)
check("f1 falls as IS rises when M below 1", first_factor(5, 0.2, T1) > first_factor(8, 0.2, T1))
low = 10 * resource_factor(False, 10, 0.02, T1, T2, 0.9, 0.9)
high = 11 * resource_factor(False, 11, 0.02, T1, T2, 0.9, 0.9)
check("invented edge: at M 0.02 a higher initial score ends lower just above T2", high < low)
check("f2 can fall below the sigmoid base value, invented IS 1000 M 0.05",
      resource_factor(False, 1000, 0.05, T1, T2, 0.9, 0.9) < 0.05)
check("invented sigmoid stays between base and 1", 0.1 <= invented_sigmoid(0, 0.1, 0.5, 10) <= invented_sigmoid(1, 0.1, 0.5, 10) <= 1)
