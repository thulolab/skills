"""EP4841478A1: eligibility rules, similarity measures, thresholds and grouping.

The publication gives no numeric similarity example, threshold or N. Vectors and
thresholds below are invented. The URL strings follow paragraphs [0068] to [0071]
and [0091]. The registrable domain helper is a simplification that keeps the last
two host labels; the publication does not say how to find a second level domain.
"""
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def cosine(a, b):
    denominator = math.sqrt(dot(a, a)) * math.sqrt(dot(b, b))
    return None if denominator == 0 else dot(a, b) / denominator


def jaccard(a, b):
    union = set(a) | set(b)
    return None if not union else len(set(a) & set(b)) / len(union)


def euclidean(a, b):
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def classify(measures_by_group, minimum_level_of_match):
    return {group for group, value in measures_by_group.items() if value >= minimum_level_of_match}


def top_n_urls(measures_by_url, n):
    return sorted(measures_by_url, key=measures_by_url.get, reverse=True)[:n]


def second_level_domain(url):
    host = url.split("//")[-1].split("/")[0]
    return ".".join(host.split(".")[-2:])


def same_domain_eligible(candidate, account_urls):
    return second_level_domain(candidate) in {second_level_domain(u) for u in account_urls}


def phrase_eligible(candidate, phrase):
    return phrase in candidate


def feed_label_eligible(labels, required):
    return set(required) <= set(labels)


def redirect_candidate(search_query_scores, similarity_threshold):
    return any(score > similarity_threshold for score in search_query_scores)


def check(name, condition):
    assert condition, name
    print(f"ok {name}")


ACCOUNT = ["example.com"]
for path in ("/shoes", "/shoes/women", "/shoes/women/hiking books"):
    url = "example.com" + path
    check(f"[0068][0070] {url} eligible by domain and phrase", same_domain_eligible(url, ACCOUNT) and phrase_eligible(url, "shoes"))
for path in ("/toys", "/toys/dolls", "/toys/cards"):
    check(f"[0070] example.com{path} fails the phrase rule", not phrase_eligible("example.com" + path, "shoes"))
check("[0091] invented other domain is rejected", not same_domain_eligible("example.org/shoes", ACCOUNT))
check("[0071] both feed labels required (conjunction is a reading of 'and')", feed_label_eligible({"television", "InStock"}, ["television", "InStock"]) and not feed_label_eligible({"television"}, ["television", "InStock"]))
check("simplified domain rule is wrong for invented co.uk hosts", same_domain_eligible("other.co.uk/x", ["example.co.uk"]))

PAGE, GROUP_A, GROUP_B = [1.0, 1.0, 0.0], [2.0, 2.0, 0.0], [0.0, 1.0, 1.0]
measures = {"A": cosine(PAGE, GROUP_A), "B": cosine(PAGE, GROUP_B)}
check("invented cosine values are 1.0 and 0.5", math.isclose(measures["A"], 1.0) and math.isclose(measures["B"], 0.5))
check("invented threshold 0.8 keeps only group A", classify(measures, 0.8) == {"A"})
check("equality meets the minimum ([0077] meets or exceeds)", "B" in classify(measures, measures["B"]))
check("invented dot product ranks a longer vector higher", dot(PAGE, GROUP_A) > dot(PAGE, PAGE))
check("invented zero vector leaves cosine undefined", cosine(PAGE, [0.0, 0.0, 0.0]) is None)
check("invented empty sets leave Jaccard undefined", jaccard([], []) is None)
check("Euclidean distance is smaller for the identical page, so a minimum threshold would invert", euclidean(PAGE, PAGE) < euclidean(PAGE, GROUP_B))
check("[0078] top N by measure, invented N=2", top_n_urls({"u1": 0.9, "u2": 0.4, "u3": 0.7}, 2) == ["u1", "u3"])
check("[0099] equality does not count as higher than", not redirect_candidate([0.6], 0.6) and redirect_candidate([0.61], 0.6))
