"""Site quality score variants of US9031929B1 as disclosed, run on invented inputs.

The patent prints no numerical worked example. Every number here is invented,
except the parameter values taken from the ranges listed in cols 5 and 6.
"""


class NotComputable(Exception):
    pass


def divide(numerator, denominator):
    if denominator == 0:
        raise NotComputable("zero denominator: behaviour not disclosed")
    return numerator / denominator


def basic_ratio(s, u):
    return divide(s, u)


def thresholded(s, u, threshold):
    return divide(s - threshold, u)


def floored(s, u, threshold, lower):
    return divide(max(lower, s - threshold), u)


def damped(s, u, power):
    return divide(s, u ** power)


def based(s, u, base, power):
    return divide(s, base + u ** power)


def full(s, u, threshold, lower, base, power):
    return divide(max(lower, s - threshold), base + u ** power)


def query_key(query, order_matters, ignore_label_position, user=None):
    terms = query.split()
    labels = sorted(t for t in terms if t.startswith("site:"))
    words = [t for t in terms if not t.startswith("site:")]
    if not order_matters:
        key = tuple(sorted(terms))
    elif ignore_label_position:
        key = tuple(words) + tuple(labels)
    else:
        key = tuple(terms)
    return (user, key)


def refers_to_site(query, site_names, known_terms, navigational_queries):
    padded = f" {query} "
    labelled = any(f" site:{name} " in padded for name in site_names)
    aliased = any(f" {term} " in padded for term in known_terms)
    return labelled or aliased or query in navigational_queries


def is_navigational(site_selections, all_selections, share_threshold):
    return divide(site_selections, all_selections) >= share_threshold


def unique_query_counts(log, in_site, refers, key):
    site_queries = {key(event["query"]) for event in log if refers(event["query"])}
    associated = {key(e["query"]) for e in log if any(in_site(url) for url in e["selected"])}
    return len(site_queries), len(associated)


def selection_counts(log, in_site, refers):
    from_site_queries = sum(len(e["selected"]) for e in log if refers(e["query"]))
    on_site = sum(1 for e in log for url in e["selected"] if in_site(url))
    return from_site_queries, on_site


def check(name, actual, expected):
    same = abs(actual - expected) < 1e-9 if isinstance(expected, float) else actual == expected
    assert same, f"{name}: {actual!r} != {expected!r}"
    print(f"ok {name}: {actual!r}")


def main():
    s, u, t, low, b, n = 20, 100, 5, 0, 10, 0.5
    print("invented inputs S=20 U=100 T=5 L=0 B=10 n=0.5")
    check("V1 S/U", basic_ratio(s, u), 0.2)
    check("V2 (S-T)/U", thresholded(s, u, t), 0.15)
    check("V3 max(L,S-T)/U", floored(s, u, t, low), 0.15)
    check("V4 S/U^n", damped(s, u, n), 2.0)
    check("V5 S/(B+U^n)", based(s, u, b, n), 1.0)
    check("V6 full", full(s, u, t, low, b, n), 0.75)
    check("V2 goes negative when S<T", thresholded(2, 100, 5), -0.03)
    check("V3 floors the same case", floored(2, 100, 5, 0), 0.0)
    check("ratio can exceed 1 when site queries get no site click", basic_ratio(30, 10), 3.0)
    check("same 20% share, U=100, n=0.5", damped(20, 100, 0.5), 2.0)
    check("same 20% share, U=10000, n=0.5", damped(2000, 10000, 0.5), 20.0)
    check("base keeps U=0 computable", based(3, 0, 10, 0.5), 0.3)
    for label, call in (("V1 U=0", lambda: basic_ratio(3, 0)), ("V4 U=0", lambda: damped(3, 0, 0.5))):
        try:
            call()
        except NotComputable:
            print(f"ok {label}: not computable")
        else:
            raise AssertionError(label)

    a = "san francisco site:example.com"
    r = "francisco san site:example.com"
    front = "site:example.com san francisco"
    check("order ignored merges", len({query_key(q, False, False) for q in (a, r)}), 1)
    check("order kept separates", len({query_key(q, True, False) for q in (a, r)}), 2)
    check("label position ignored", len({query_key(q, True, True) for q in (a, front)}), 1)
    check("two users count twice", len({query_key(a, True, False, who) for who in ("u1", "u2")}), 2)

    refers = lambda q: refers_to_site(q, {"sf.example.com"}, {"example sf", "esf"}, {"invented nav query"})
    check("alias term", refers("esf restaurant reviews"), True)
    check("navigational listed", refers("invented nav query"), True)
    check("generic query", refers("restaurant reviews"), False)
    check("navigational rule at invented share 0.8", is_navigational(80, 100, 0.8), True)

    on = "https://sf.example.com/a"
    off = "https://other.test/x"
    log = [
        {"query": "esf news", "selected": [on]},
        {"query": "esf news", "selected": [on, off]},
        {"query": "example sf map", "selected": []},
        {"query": "restaurant reviews", "selected": [on]},
    ]
    in_site = lambda url: url.startswith("https://sf.example.com/")
    key = lambda q: query_key(q, True, False)
    check("unique counts (S,U)", unique_query_counts(log, in_site, refers, key), (2, 2))
    check("selection counts (site query, on site)", selection_counts(log, in_site, refers), (3, 3))


if __name__ == "__main__":
    main()
