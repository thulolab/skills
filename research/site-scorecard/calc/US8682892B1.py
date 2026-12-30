"""Algorithms disclosed in US8682892B1, kept in printed form, with labelled invented inputs.

Every number below is invented. The patent discloses no numerical example,
no threshold value and no coefficient.
"""
import math
import statistics


def count_independent_links(links, source_group, related_groups, per_source_group):
    """links: (source_url, target_url). per_source_group maps a count n to the credit."""
    tallies = {}
    for source, target in links:
        source_name, target_name = source_group(source), source_group(target)
        if source_name == target_name:
            continue
        if frozenset((source_name, target_name)) in related_groups:
            continue
        tallies[(source_name, target_name)] = tallies.get((source_name, target_name), 0) + 1
    credit = {}
    for (_, target_name), count in tallies.items():
        credit[target_name] = credit.get(target_name, 0) + per_source_group(count)
    return credit


def count_reference_queries(queries):
    """queries: (user_identifier, group). One per identifier and group."""
    credit = {}
    for user, group in set(queries):
        credit[group] = credit.get(group, 0) + 1
    return credit


def initial_factor(independent_links, reference_queries):
    if reference_queries == 0:
        return None
    return independent_links / reference_queries


def normalized_as_printed(factor, statistic):
    return factor - statistic / statistic


def normalized_parenthesized_interpretation(factor, statistic):
    return (factor - statistic) / statistic


def first_factor_as_printed(score, first_threshold, factor):
    return first_threshold + (score - first_threshold) * factor / score


def first_factor_parenthesized_interpretation(score, first_threshold, factor):
    return (first_threshold + (score - first_threshold) * factor) / score


def smoothing_as_printed(first, q, p):
    return 1 if first <= q else (1 - first) / 1 - p


def smoothing_fraction_interpretation(first, q, p):
    return 1 if first <= q else (1 - first) / (1 - p)


def second_factor(first, score, second_threshold, q, p, smoothing):
    denominator = math.log(score, second_threshold) * smoothing(first, q, p)
    if denominator < 1:
        return first
    return first / denominator


def resource_factor(navigational, score, first_threshold, second_threshold, factor, q, p, first_function):
    """Branch order of FIG. 5. Boundaries follow the figure wording 'below'."""
    if navigational:
        return 1
    if score < first_threshold:
        return 1
    first = first_function(score, first_threshold, factor)
    if score < second_threshold:
        return first
    return second_factor(first, score, second_threshold, q, p, smoothing_fraction_interpretation)


def check(name, condition):
    assert condition, name
    print("ok", name)


def host(url):
    return url.split("/")[2]


links = [("http://a.example/1", "http://t.example/x"), ("http://a.example/2", "http://t.example/y"),
         ("http://b.example/1", "http://t.example/x"), ("http://t.example/z", "http://t.example/x"),
         ("http://sister.example/1", "http://t.example/x")]
related = {frozenset(("sister.example", "t.example"))}
check("invented links, at most one per source group gives 2",
      count_independent_links(links, host, related, lambda n: 1)["t.example"] == 2)
check("invented links, total count variant gives 3",
      count_independent_links(links, host, related, lambda n: n)["t.example"] == 3)
check("invented links, 1 + log variant gives 2 + ln 2",
      math.isclose(count_independent_links(links, host, related, lambda n: 1 + math.log(n))["t.example"], 2 + math.log(2)))
check("bare log variant credits a single-link source group with zero", math.log(1) == 0)

check("invented queries, repeat identifier counted once",
      count_reference_queries([("u1", "g"), ("u1", "g"), ("u2", "g")])["g"] == 2)

check("M = IL/RQ with invented 30 and 100", initial_factor(30, 100) == 0.3)
check("zero reference queries is undefined, patent silent", initial_factor(5, 0) is None)

invented = [0.1, 0.2, 0.3, 0.4, 2.0]
median = statistics.median(invented)
check("printed NM equals M - 1 whatever the statistic",
      all(math.isclose(normalized_as_printed(m, median), m - 1) for m in invented))
check("parenthesized NM is negative below the statistic", normalized_parenthesized_interpretation(0.1, median) < 0)

t1, t2 = 1.0, 10.0
check("printed f1 RISES with score, contradicting the text",
      first_factor_as_printed(8, t1, 0.3) > first_factor_as_printed(2, t1, 0.3))
check("parenthesized f1 falls with score when M < 1",
      first_factor_parenthesized_interpretation(8, t1, 0.3) < first_factor_parenthesized_interpretation(2, t1, 0.3))
check("printed f1 at IS = T1 equals T1, so continuity with factor 1 needs T1 = 1",
      first_factor_as_printed(5, 5, 0.3) == 5)
check("parenthesized f1 at IS = T1 equals 1 for any T1",
      first_factor_parenthesized_interpretation(5, 5, 0.3) == 1)

check("printed g is 1 - f - P", math.isclose(smoothing_as_printed(0.9, 0.5, 0.2), -0.1))
check("fraction g with P = Q is continuous at Q",
      math.isclose(smoothing_fraction_interpretation(0.5000001, 0.5, 0.5), 1, abs_tol=1e-5))
check("g at f = 1 is zero under the fraction reading", smoothing_fraction_interpretation(1, 0.5, 0.5) == 0)
check("f2 falls back to f1 when the denominator is below one",
      second_factor(1, 100, t2, 0.5, 0.5, smoothing_fraction_interpretation) == 1)
check("f2 = f1 at IS = T2 when f1 <= Q",
      math.isclose(second_factor(0.4, t2, t2, 0.5, 0.5, smoothing_fraction_interpretation), 0.4))
check("f2 halves f1 at IS = T2 squared when f1 <= Q",
      math.isclose(second_factor(0.4, t2 ** 2, t2, 0.5, 0.5, smoothing_fraction_interpretation), 0.2))

args = (t1, t2, 0.3, 0.5, 0.5, first_factor_parenthesized_interpretation)
check("navigational query is never modified", resource_factor(True, 50, *args) == 1)
check("score below T1 is never modified", resource_factor(False, 0.5, *args) == 1)
check("middle band uses f1", math.isclose(resource_factor(False, 4, *args), (1 + 3 * 0.3) / 4))
check("upper band uses f2", resource_factor(False, 100, *args) < first_factor_parenthesized_interpretation(100, t1, 0.3))
