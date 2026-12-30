"""Ratios of US9760641B1: the claimed distinct query ratio and the printed forms.

The patent prints no numerical worked example, so all inputs are invented.
"""


class NotComputable(Exception):
    pass


def divide(numerator, denominator):
    if denominator == 0:
        raise NotComputable("zero denominator: behaviour not disclosed")
    return numerator / denominator


def claimed_ratio(site_queries, associated_queries, key, numerator_of=lambda c: c, denominator_of=lambda c: c):
    first = len({key(q) for q in site_queries})
    second = len({key(q) for q in associated_queries})
    return divide(numerator_of(first), denominator_of(second))


def order_sensitive(query):
    return tuple(query.split())


def order_insensitive(query):
    return tuple(sorted(query.split()))


def has_operator_label(query, operator, name):
    return f"{operator}{name}" in query.split()


def printed_threshold_literal(s, u, t):
    return s - divide(t, u)


def intended_threshold(s, u, t):
    return divide(s - t, u)


def full(s, u, t, low, base, power):
    return divide(max(low, s - t), base + u ** power)


def check(name, actual, expected):
    same = abs(actual - expected) < 1e-9 if isinstance(expected, float) else actual == expected
    assert same, f"{name}: {actual!r} != {expected!r}"
    print(f"ok {name}: {actual!r}")


def main():
    site = ["acme shoes", "shoes acme", "acme shoes", "acme login"]
    linked = ["acme shoes", "red shoes", "shoe sizes", "acme login", "shoes acme"]
    check("claims 7, 17, 24 order kept", claimed_ratio(site, linked, order_sensitive), 3 / 5)
    check("claims 6, 16, 23 order ignored", claimed_ratio(site, linked, order_insensitive), 2 / 4)
    check("repeats count once", claimed_ratio(["a"] * 150, ["a", "b"], order_sensitive), 0.5)
    check("numerator may be any function, max(0,c-1)", claimed_ratio(site, linked, order_sensitive, lambda c: max(0, c - 1)), 2 / 5)
    check("operator label", has_operator_label("sizes site:acme.test", "site:", "acme.test"), True)
    check("bare name is not an operator label", has_operator_label("acme sizes", "site:", "acme.test"), False)
    check("printed S-T/U read literally, S=20 U=100 T=5", printed_threshold_literal(20, 100, 5), 19.95)
    check("intended (S-T)/U", intended_threshold(20, 100, 5), 0.15)
    check("full form", full(20, 100, 5, 0, 10, 0.5), 0.75)
    try:
        claimed_ratio(["a"], [], order_sensitive)
    except NotComputable:
        print("ok zero associated queries: not computable")
    else:
        raise AssertionError("zero denominator")


if __name__ == "__main__":
    main()
