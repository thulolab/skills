"""Disclosed selection rules of US 12,189,697 B2.

The patent gives no relevance function, threshold or size limit, so every
input below is invented and labelled so.
"""


def pages_to_send(ranked_urls, top=3):
    return ranked_urls[:top]


def prioritized_supply(instant_answer, ranked_pages, top=3):
    answer_units = [instant_answer] if instant_answer else []
    return answer_units, ranked_pages[:top]


def trim_prompt(items, limit, min_score=None):
    """items are (name, size, score) ordered oldest first."""
    kept = [item for item in items if min_score is None or item[2] >= min_score]
    while kept and sum(item[1] for item in kept) > limit:
        kept = kept[1:]
    return kept


def trim_lowest_score(items, limit):
    kept = list(items)
    while kept and sum(item[1] for item in kept) > limit:
        kept.remove(min(kept, key=lambda item: item[2]))
    return kept


def within_token_budget(token_count, budget=7000):
    return token_count <= budget


def model_for_size(token_count, threshold):
    return "first" if token_count < threshold else "nth"


def cascade(small_outputs_acceptable):
    return "small" if any(small_outputs_acceptable) else "large"


def check(label, condition):
    assert condition, label
    print("ok:", label)


invented_pages = ["p1", "p2", "p3", "p4", "p5"]
check("top three example keeps ranks 1 to 3", pages_to_send(invented_pages) == ["p1", "p2", "p3"])
for n in (3, 5, 10):
    check(f"N = {n} keeps at most {n} pages", len(pages_to_send(invented_pages, n)) == min(n, 5))
check("invented rank 4 page is never supplied at top 3", "p4" not in prioritized_supply("answer", invented_pages)[1])

invented_items = [("old", 40, 0.9), ("weak", 40, 0.1), ("new", 40, 0.5)]
names = lambda rows: [row[0] for row in rows]
check("first in first out drops the oldest", names(trim_prompt(invented_items, 80)) == ["weak", "new"])
check("lowest score eviction drops the weak item", names(trim_lowest_score(invented_items, 80)) == ["old", "new"])
check("threshold then age drops weak before old", names(trim_prompt(invented_items, 80, 0.3)) == ["old", "new"])
check("three disclosed policies can keep different sets", names(trim_prompt(invented_items, 80)) != names(trim_lowest_score(invented_items, 80)))

check("7000 tokens fits the example budget", within_token_budget(7000))
check("7001 tokens exceeds the example budget", not within_token_budget(7001))
check("below threshold uses the first model", model_for_size(999, 1000) == "first")
check("at threshold uses the nth model", model_for_size(1000, 1000) == "nth")
check("cascade escalates only when no small output passes", (cascade([False, False]), cascade([False, True])) == ("large", "small"))
