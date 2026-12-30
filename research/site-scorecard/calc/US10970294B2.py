"""Recalculation of the numeric content of US10970294B2.

Functions follow the disclosed aggregation rules. Reconstructions that the
patent does not state are labelled "reconstruction". Inputs labelled
"invented" are test inputs, not patent data.
"""


def weighted_sum(pairs):
    return sum(score * weight for score, weight in pairs)


def normalized_sum(pairs):
    total = sum(weight for _, weight in pairs)
    if total == 0:
        raise ZeroDivisionError("no weight")
    return weighted_sum(pairs) / total


def boolean_share(values):
    return sum(values) / len(values)


def points_to_gain(leaf_percent, ancestor_weights):
    product = 1.0
    for weight in ancestor_weights:
        product *= weight
    return (100 - leaf_percent) * product


def mean(values):
    return sum(values) / len(values)


def check(name, value, expected, places):
    got = round(value + 1e-9, places)
    assert got == expected, (name, value, expected)
    print(f"ok {name}: {value:.6f} -> {got}")


def differs(name, value, shown, places):
    got = round(value + 1e-9, places)
    assert got != shown, (name, value, shown)
    print(f"no match {name}: {value:.6f} -> {got}, shown {shown}")


def figures_4_to_9():
    quality = boolean_share([1, 1])
    usability = boolean_share([0, 1])
    check("fig4 quality", quality, 1.0, 2)
    check("fig4 usability", usability, 0.5, 2)
    check("fig4 node", weighted_sum([(quality, 0.8), (usability, 0.2)]), 0.9, 3)
    check("fig5 external", weighted_sum([(0, 0.7), (1, 0.3)]), 0.3, 3)
    server = boolean_share([0, 1, 0, 0])
    domain = boolean_share([1, 1])
    check("fig6 server", server, 0.25, 3)
    check("fig6 technical", weighted_sum([(server, 0.6), (domain, 0.4)]), 0.55, 3)
    seo = [(0.9, 0.3), (0.3, 0.2), (0.55, 0.3)]
    check("fig7 weight sum", sum(w for _, w in seo), 0.8, 3)
    check("fig7 raw SEO", weighted_sum(seo), 0.495, 6)
    check("fig7 normalized SEO (reconstruction)", normalized_sum(seo), 0.61875, 5)
    dci = [(0.495, 0.4), (0.8, 0.2), (0.9, 0.4)]
    check("fig8 weight sum", sum(w for _, w in dci), 1.0, 6)
    check("fig8 DCI", weighted_sum(dci), 0.718, 3)


def figure_14b():
    potential = weighted_sum([(0.98, 0.3), (0.62, 0.3), (0, 0.4)])
    check("fig14B potential misspellings", potential, 0.48, 2)
    freshness = weighted_sum([(1.0, 0.6), (0.97, 0.3), (0.98, 0.1)])
    check("fig14B freshness", freshness, 0.99, 2)
    broken = weighted_sum([(0.74, 0.3), (0.56, 0.3), (0, 0.4)])
    check("fig14B broken links", broken, 0.39, 2)
    check("fig14B documents", mean([0.97, 0.98]), 0.98, 2)
    differs("fig14B UX, printed weights .8 (1) (1) normalized",
            normalized_sum([(0.39, 0.8), (0.99, 1), (0.98, 1)]), 0.51, 2)
    ux = weighted_sum([(0.39, 0.8), (0.99, 0.1), (0.98, 0.1)])
    check("fig14B UX, weights .8 .1 .1 (reconstruction)", ux, 0.51, 2)
    qa = weighted_sum([(0.48, 0.35), (0.99, 0.1), (0.51, 0.45), (1.0, 0.1)])
    check("fig14B QA", qa, 0.6, 1)


def figure_12b():
    broken_pages = weighted_sum([(100, 0.1), (93.1, 0.3), (92, 0.6)])
    check("fig12B pages with broken links", broken_pages, 93.1, 1)
    images = mean([99.8, 99.3])
    check("fig12B image size (mean, undisclosed)", images, 99.6, 1)
    ux = weighted_sum([(93.1, 0.5), (98.2, 0.35), (99.6, 0.1), (100, 0.05)])
    check("fig12B UX with fig16 weights", ux, 95.9, 1)
    fresh = weighted_sum([(100, 0.6), (97.7, 0.3), (99.5, 0.1)])
    check("fig12B freshness with fig14B weights", fresh, 99.3, 1)
    content = weighted_sum([(100, 0.9), (6.8, 0.1)])
    check("fig12B content quality with fig14B weights", content, 90.7, 1)
    differs("fig12B content quality with fig16 .75/.25",
            weighted_sum([(100, 0.75), (6.8, 0.25)]), 90.7, 1)
    top = [90.7, 99.3, 100, 95.9]
    check("fig12B QA with fig16 weights",
          weighted_sum(zip(top, [0.15, 0.05, 0.10, 0.70])), 95.7, 1)
    differs("fig12B QA with col13 and fig14B weights",
            weighted_sum(zip(top, [0.35, 0.10, 0.10, 0.45])), 95.7, 1)


def gains():
    check("gain L3+ broken links", points_to_gain(92, [0.6, 0.5, 0.7]), 1.68, 2)
    check("gain L2 broken links", points_to_gain(93.1, [0.3, 0.5, 0.7]), 0.72, 2)
    check("gain difficult to read", points_to_gain(6.8, [0.6, 0.1, 0.15]), 0.84, 2)
    check("gain long sentences", points_to_gain(6.8, [0.4, 0.1, 0.15]), 0.56, 2)
    check("gain broken links overall", points_to_gain(98.2, [0.35, 0.7]), 0.44, 2)
    check("fixed unsafe domains QA", points_to_gain(0, [0.7, 0.1]), 7.0, 2)
    check("fixed homepage misspellings", points_to_gain(0, [0.4, 0.9, 0.15]), 5.4, 2)
    check("fixed page misspellings", points_to_gain(0, [0.3, 0.9, 0.15]), 4.05, 2)
    check("fixed L1 broken links", points_to_gain(0, [0.1, 0.5, 0.7]), 3.5, 2)
    check("fixed unsafe domains SEO (reconstruction)",
          points_to_gain(0, [0.7, 0.1, 0.45]), 3.15, 2)
    value = points_to_gain(49.2, [0.5, 0.3, 0.25])
    assert abs(value - 1.90) <= 0.0051
    print(f"ok gain duplicate titles, two children: {value:.6f} within display rounding of 1.90")
    differs("gain duplicate titles, three children",
            points_to_gain(49.2, [1 / 3, 0.3, 0.25]), 1.9, 2)


def dashboard():
    equal = mean([87.9, 95.7, 74.4])
    check("UI DCI, equal thirds", equal, 86.0, 1)
    differs("UI DCI with fig8 weights",
            weighted_sum([(87.9, 0.2), (95.7, 0.4), (74.4, 0.4)]), 86.0, 1)
    for name, gain, shown in [("A multi errors", 5.13, 1.71), ("mixed https", 4.08, 1.36),
                              ("gzip", 3.60, 1.20), ("mobile speed", 2.60, 0.87),
                              ("touch", 2.50, 0.83), ("L3 broken", 1.68, 0.56),
                              ("dup titles", 1.90, 0.63), ("fixed unsafe", 7.0, 2.33),
                              ("fixed homepage", 5.4, 1.80), ("fixed pages", 4.05, 1.35),
                              ("fixed L1", 3.5, 1.17), ("fixed seo unsafe", 3.15, 1.05)]:
        check(f"DCI gain {name} = gain/3", gain / 3, shown, 2)
    check("reach accessibility", 87.9 + 5.13, 93.0, 1)
    check("reach QA", 95.7 + 1.68, 97.4, 1)
    check("reach SEO", 74.4 + 4.08, 78.5, 1)
    differs("reach DCI shown 91.1", 86.0 + 5.13 / 3, 91.1, 1)
    check("91.1 equals DCI plus unscaled gain", 86.0 + 5.13, 91.1, 1)
    differs("level A 97.2 against all errors 96.7", 97.2, 96.7, 1)
    differs("fig1 plain mean of sub-scores against 62", mean([87, 45, 62]), 62, 0)


def seo_views():
    descriptions = mean([7.8, 99.1, 99.8, 93.6])
    titles = mean([100, 100, 68.6, 53.5])
    check("meta descriptions (mean, undisclosed)", descriptions, 75.1, 1)
    check("meta titles (mean, undisclosed)", titles, 80.5, 1)
    basics = weighted_sum([(80.5, 0.8), (75.1, 0.2)])
    check("basics / Meta Content", basics, 79.4, 1)
    unique = mean([90.3, 49.2])
    check("uniqueness, two children", unique, 69.8, 1)
    content = weighted_sum([(76.6, 0.5), (69.8, 0.3), (79.4, 0.2)])
    check("content score", content, 75.1, 1)
    check("links node about mean of two", mean([99.5, 100]), 99.8, 1)
    check("readability", mean([6.8, 11.6]), 9.2, 1)
    check("fig17 top weights sum", 0.45 + 0.25 + 0.1 + 0.15, 0.95, 6)
    check("col12 weights sum", 0.45 + 0.25 + 0.1 + 0.2, 1.0, 6)
    parts = [71.52, 75.14, 85.45, 74.5]
    check("SEO overall with mobile .20", weighted_sum(zip(parts, [0.45, 0.25, 0.1, 0.2])), 74.41, 2)
    differs("SEO overall with mobile .15 raw",
            weighted_sum(zip(parts, [0.45, 0.25, 0.1, 0.15])), 74.42, 2)
    check("SEO overall with mobile .15 normalized",
          normalized_sum(list(zip(parts, [0.45, 0.25, 0.1, 0.15]))), 74.41, 2)
    check("mobile leaf, weight .20 over 8", 100 * 0.2 / 8, 2.5, 3)
    check("mobile leaf, weight .15 over 8", 100 * 0.15 / 8, 1.875, 3)
    check("mobile points lost at .20", (100 - 74.5) * 0.2, 5.1, 2)
    check("speed plus touch gains", 2.60 + 2.50, 5.1, 2)


def figure_trees():
    tables = {
        "16 top": [0.15, 0.05, 0.10, 0.70], "16 content": [0.75, 0.25], "16 security": [0.7, 0.3],
        "16 ux": [0.5, 0.35, 0.1, 0.05], "16 levels": [0.1, 0.3, 0.6],
        "17A top": [0.1, 0.1, 0.5, 0.3], "17A quality": [0.7, 0.3], "17A server": [0.3, 0.2, 0.4, 0.1],
        "17A index": [0.30, 0.05, 0.20, 0.25, 0.2], "17B top": [0.5, 0.3, 0.2],
        "17B quality": [0.15, 0.1, 0.35, 0.15, 0.25], "17B basics": [0.8, 0.2], "17C": [0.6, 0.1, 0.3],
        "14B qa": [0.35, 0.1, 0.45, 0.1], "14B content": [0.65, 0.25, 0.1], "14B three": [0.3, 0.3, 0.4],
        "14B freshness": [0.6, 0.3, 0.1], "14B security": [0.7, 0.3],
    }
    for name, weights in tables.items():
        check(f"sum fig{name}", sum(weights), 1.0, 6)
    check("sum fig14B UX as printed", 0.8 + 1 + 1, 2.8, 6)
    check("col15 accessibility weights", 0.5 + 0.3 + 0.1 + 0.1, 1.0, 6)


def invented_edge_cases():
    check("invented: unavailable leaf scored zero", weighted_sum([(1, 0.5), (0, 0.5)]), 0.5, 3)
    check("invented: unavailable leaf dropped", normalized_sum([(1, 0.5)]), 1.0, 3)
    try:
        normalized_sum([])
    except ZeroDivisionError:
        print("ok invented: empty node has no defined score in this reconstruction")


if __name__ == "__main__":
    for step in [figures_4_to_9, figure_14b, figure_12b, gains, dashboard,
                 seo_views, figure_trees, invented_edge_cases]:
        step()
