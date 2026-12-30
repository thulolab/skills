"""US12298986B2 co-occurrence equations and ranking rules, run on invented inputs.

The patent gives no numerical co-occurrence example, so every count below is invented.
Choices the patent leaves open (page level counting, None for a zero denominator) are ours.
"""


def equation_1(both, entity, corpus_size):
    probability_entity = entity / corpus_size
    if probability_entity == 0:
        return None
    return (both / corpus_size) / probability_entity


def equation_2(both, entity, related):
    union = entity + related - both
    if union == 0:
        return None
    return both / union


def page_counts(pages, entity, related):
    with_entity = sum(entity in page for page in pages)
    with_related = sum(related in page for page in pages)
    with_both = sum(entity in page and related in page for page in pages)
    return with_both, with_entity, with_related


def range_intent(heights, minimum):
    return sorted((h for h in heights if h >= minimum), reverse=True)


def many_to_many(ranking_property, cooccurrence):
    return ranking_property * cooccurrence


def check(label, condition):
    assert condition, label
    print("ok:", label)


corpus = 1000
entity_a = dict(both=30, entity=40, related=500)
entity_b = dict(both=200, entity=600, related=500)
a1 = equation_1(entity_a["both"], entity_a["entity"], corpus)
b1 = equation_1(entity_b["both"], entity_b["entity"], corpus)
a2 = equation_2(entity_a["both"], entity_a["entity"], entity_a["related"])
b2 = equation_2(entity_b["both"], entity_b["entity"], entity_b["related"])
check(f"invented: eq1 is P(related|entity) A={a1:.3f} B={b1:.3f}", abs(a1 - 30 / 40) < 1e-9)
check(f"invented: eq2 A={a2:.3f} B={b2:.3f}", abs(a2 - 30 / 510) < 1e-9)
check("invented: eq1 and eq2 order A and B oppositely", a1 > b1 and a2 < b2)
check("invented: eq1 changes when arguments swap", equation_1(30, 40, corpus) != equation_1(30, 500, corpus))
check("invented: eq2 is symmetric", equation_2(30, 40, 500) == equation_2(30, 500, 40))
check("zero counts have no value (not disclosed by patent)", equation_1(0, 0, corpus) is None and equation_2(0, 0, 0) is None)
check("invented: mention style counts can push eq2 above 1", equation_2(9, 5, 6) > 1)

brand_sample = [{"brand", "topic"}, {"brand"}, {"brand", "topic"}, {"brand"}]
both, entity, related = page_counts(brand_sample, "brand", "topic")
check("invented: on a corpus collected by brand, eq2 collapses to eq1",
      equation_2(both, entity, related) == equation_1(both, entity, len(brand_sample)) == 0.5)
topic_sample = [{"brand", "topic"}, {"topic"}, {"topic"}, {"topic"}]
both, entity, related = page_counts(topic_sample, "brand", "topic")
check("invented: on a corpus collected by topic, eq1 is forced to 1",
      equation_1(both, entity, len(topic_sample)) == 1.0)

check("invented heights: range intent keeps 5000 and above, tallest first",
      range_intent([4800, 8849, 5000, 5895], 5000) == [8849, 5895, 5000])
check("invented: N:N property times co-occurrence", many_to_many(10, 0.25) == 2.5)
fig6 = [815, 605, 510, 495, 480, 445, 435, 430]
check("FIG. 6 estimated bar heights descend", all(x > y for x, y in zip(fig6, fig6[1:])))
check("FIG. 5 visible grid is 3 x 6 of 2354 results", 3 * 6 == 18 < 2354)
