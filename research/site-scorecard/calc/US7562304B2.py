"""Algorithms disclosed in US7562304B2 (website reputation warnings), as parameterised functions.

Every fraction, threshold and fixed amount that the patent leaves undisclosed is a parameter.
Values used to exercise them are INVENTED test inputs and are labelled as such.
"""


def seed_badness_example(badness_a, badness_b, weight=0.5):
    return weight * badness_a + weight * badness_b


def propagate_from_seeds(links, seeds, fraction, rounds, reverse=False):
    edges = [(target, source) for source, target in links] if reverse else list(links)
    scores = dict(seeds)
    for _ in range(rounds):
        incoming = {}
        for source, target in edges:
            if source in scores and target not in scores:
                incoming[target] = incoming.get(target, 0.0) + fraction * scores[source]
        if not incoming:
            break
        scores.update(incoming)
    return scores


def inherit_uniform(linked):
    return sum(linked) / len(linked) if linked else None


def inherit_popularity_weighted(linked, popularity):
    total = sum(popularity)
    return sum(r * p for r, p in zip(linked, popularity)) / total if total else None


def inherit_fixed_if_below(linked, threshold, fixed):
    return fixed if any(r < threshold for r in linked) else None


BAD_CATEGORIES = ("fraudulent", "adware", "malware", "sells personal information", "spammer")


def inherit_fixed_if_bad(categories, fixed):
    return fixed if any(c in BAD_CATEGORIES for c in categories) else None


def acceptable_by_substantial_portion(flags, portion):
    return sum(flags) / len(flags) >= portion if flags else None


def prospect_phrase_score(word_ranks):
    score = 0
    for rank in word_ranks:
        if rank == "*":
            score += 3
        elif rank is not None and rank <= 50:
            score -= 1
        elif rank is not None and rank <= 500:
            score += 2
    return score


def clone_fingerprint_score(bigram, tags, attributes, images):
    return (bigram + tags + attributes + images) / 4


def age_is_favourable(age, predetermined_period):
    return age > predetermined_period


SEVERITY_ACTION = {
    "Unknown": "no warning",
    "OK": "no warning",
    "Certified": "no warning",
    "Adware": "warning bar",
    "Aggressive Marketing": "warning bar",
    "Risky E-Commerce": "warning bar",
    "Fraudulent": "stop loading and show dialog",
}


def redirect_category(chain):
    known = [c for c in chain if c != "Unknown"]
    return known[-1] if known else "Unknown"


def least_trusted(object_categories):
    order = list(SEVERITY_ACTION)
    return max(object_categories, key=order.index)


def check(label, condition):
    assert condition, label
    print("ok", label)


def main():
    check("patent x01: 10 and 20 units with half weights give 15", seed_badness_example(10, 20) == 15)
    check("patent x01: equals the mean for two seeds", seed_badness_example(10, 20) == inherit_uniform([10, 20]))
    three = 0.5 * (10 + 20 + 30)
    check("invented: half weights on three seeds give 30, not the mean 20", three == 30 and inherit_uniform([10, 20, 30]) == 20)
    links = [("A", "C"), ("B", "C"), ("C", "D")]
    forward = propagate_from_seeds(links, {"A": 10, "B": 20}, fraction=0.5, rounds=2)
    check("invented: two rounds forward reach C=15 and D=7.5", forward["C"] == 15 and forward["D"] == 7.5)
    backward = propagate_from_seeds(links, {"D": 8}, fraction=0.5, rounds=2, reverse=True)
    check("invented: reverse direction reaches sites linking to the seed", backward == {"D": 8, "C": 4.0, "A": 2.0, "B": 2.0})
    check("invented: uniform average of linked sites", inherit_uniform([1.0, 0.0]) == 0.5)
    check("invented: popularity weighting moves the average", inherit_popularity_weighted([1.0, 0.0], [9, 1]) == 0.9)
    check("invented: one low site triggers the fixed amount", inherit_fixed_if_below([0.9, 0.1], 0.3, 0.2) == 0.2)
    check("invented: one spammer link triggers the fixed amount", inherit_fixed_if_bad(["OK", "spammer"], 0.2) == 0.2)
    check("invented: no links means no inherited value", inherit_uniform([]) is None)
    check("invented: zero total popularity has no weighted value", inherit_popularity_weighted([1.0], [0]) is None)
    check("invented: portion rule depends on the undisclosed portion", acceptable_by_substantial_portion([1, 1, 0], 0.5) and not acceptable_by_substantial_portion([1, 1, 0], 0.9))
    check("invented: phrase score -1 +2 +3 = 4", prospect_phrase_score([3, 200, "*", 5000]) == 4)
    check("invented: rank 50 counted in the top band by choice", prospect_phrase_score([50]) == -1)
    check("invented: fingerprint mean of four measures", clone_fingerprint_score(1.0, 0.8, 0.6, 0.0) == 0.6)
    check("invented: age must exceed the period", age_is_favourable(2, 1) and not age_is_favourable(1, 1))
    check("disclosed tiers: fraudulent blocks, adware warns, unknown is silent", SEVERITY_ACTION["Fraudulent"].startswith("stop") and SEVERITY_ACTION["Adware"] == "warning bar" and SEVERITY_ACTION["Unknown"] == "no warning")
    check("invented chain: redirector ignored unless destination unknown", redirect_category(["Adware", "OK"]) == "OK" and redirect_category(["Adware", "Unknown"]) == "Adware")
    check("invented: page takes its least trusted object", least_trusted(["OK", "Fraudulent", "Adware"]) == "Fraudulent")


if __name__ == "__main__":
    main()
