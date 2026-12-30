"""Recalculation of US20200394200A1 (Siteimprove website scoring application).

Disclosed forms: Figure 2 hierarchy, worked trees of Figures 4 to 9, and the
weight trees of Figures 14B, 16 and 17A to 17D. Checks labelled INFERRED test
relations that the screenshots satisfy but the publication never states.
Checks labelled INVENTED use inputs made up here.
"""


def mean(values):
    return sum(values) / len(values)


def weighted(pairs):
    return sum(score * weight for score, weight in pairs)


def normalized(pairs):
    return weighted(pairs) / sum(weight for _, weight in pairs)


def gain_points(score_percent, *path_weights):
    points = 100 - score_percent
    for weight in path_weights:
        points *= weight
    return points


def check(name, got, expected, tolerance=0.005):
    ok = abs(got - expected) <= tolerance + 1e-9
    print(f"{'ok  ' if ok else 'FAIL'} {name}: got {got:.5f} expected {expected}")
    assert ok, name


def differs(name, got, printed, tolerance=0.05):
    assert abs(got - printed) > tolerance, name
    print(f"ok   {name}: got {got:.5f}, does NOT reproduce printed {printed}")


quality4 = mean([1, 1])
usability4 = mean([0, 1])
content = weighted([(quality4, 0.8), (usability4, 0.2)])
check("Fig4 quality", quality4, 1)
check("Fig4 usability", usability4, 0.5)
check("Fig4 content SEO", content, 0.9)
external = weighted([(0, 0.7), (1, 0.3)])
check("Fig5 external", external, 0.3)
server = mean([0, 1, 0, 0])
domain = mean([1, 1])
technical = weighted([(server, 0.6), (domain, 0.4)])
check("Fig6 server", server, 0.25)
check("Fig6 technical", technical, 0.55)
seo_pairs = [(content, 0.3), (external, 0.2), (technical, 0.3)]
check("Fig7 weight sum", sum(w for _, w in seo_pairs), 0.8, 0)
check("Fig7 SEO raw", weighted(seo_pairs), 0.495, 0.0001)
check("Fig7 SEO normalized", normalized(seo_pairs), 0.61875, 0.0001)
dci_raw = weighted([(weighted(seo_pairs), 0.4), (0.8, 0.2), (0.9, 0.4)])
check("Fig8 and Fig9 DCI raw", dci_raw, 0.718, 0.0001)
dci_norm = weighted([(normalized(seo_pairs), 0.4), (0.8, 0.2), (0.9, 0.4)])
check("Whole tree with Fig7 node normalized", dci_norm, 0.7675, 0.0001)
leaf_weight_fig7 = {"content": 0.3, "external": 0.2, "technical": 0.3}
for name, weight in leaf_weight_fig7.items():
    check(f"share of SEO for {name} after normalizing", weight / 0.8, {"content": 0.375, "external": 0.25, "technical": 0.375}[name], 0)

sums = {
    "17 root drawn (0.45,0.25,0.1,0.15)": ([0.45, 0.25, 0.10, 0.15], 0.95),
    "17 root per description (mobile 0.20)": ([0.45, 0.25, 0.10, 0.20], 1.00),
    "17A technical children": ([0.3, 0.1, 0.1, 0.5], 1.0),
    "17A indexability": ([0.30, 0.05, 0.20, 0.25, 0.2], 1.0),
    "17A technical quality": ([0.7, 0.3], 1.0),
    "17A server": ([0.3, 0.2, 0.4, 0.1], 1.0),
    "17B content children": ([0.5, 0.3, 0.2], 1.0),
    "17B quality": ([0.15, 0.1, 0.35, 0.15, 0.25], 1.0),
    "17B basics": ([0.8, 0.2], 1.0),
    "17C user experience": ([0.6, 0.1, 0.3], 1.0),
    "16 top": ([0.15, 0.05, 0.10, 0.70], 1.0),
    "16 content quality": ([0.75, 0.25], 1.0),
    "16 user experience": ([0.50, 0.35, 0.10, 0.05], 1.0),
    "16 page level": ([0.10, 0.30, 0.60], 1.0),
    "16 security": ([0.70, 0.30], 1.0),
    "14B top": ([0.35, 0.1, 0.45, 0.1], 1.0),
    "14B content quality": ([0.65, 0.25, 0.1], 1.0),
    "14B misspellings": ([0.3, 0.3, 0.4], 1.0),
    "14B freshness": ([0.6, 0.3, 0.1], 1.0),
    "14B user experience as printed": ([0.8, 1, 1], 2.8),
    "14B security": ([0.7, 0.3], 1.0),
    "description accessibility (A, AA, AAA, code)": ([0.5, 0.3, 0.1, 0.1], 1.0),
    "description QA categories": ([0.35, 0.1, 0.45, 0.1], 1.0),
}
for name, (weights, expected) in sums.items():
    check(f"weight sum {name}", sum(weights), expected, 1e-9)

misspell = weighted([(0, 0.4), (0.62, 0.3), (0.98, 0.3)])
check("14B potential misspellings", misspell, 0.48)
freshness14 = weighted([(1, 0.6), (0.97, 0.3), (0.98, 0.1)])
check("14B freshness", freshness14, 0.99)
broken = weighted([(0, 0.4), (0.74, 0.3), (0.56, 0.3)])
check("14B broken links", broken, 0.39)
ux14 = weighted([(broken, 0.8), (0.99, 0.1), (0.98, 0.1)])
check("14B INFERRED ux with image and document weights 0.1", ux14, 0.51)
differs("14B ux with printed weights normalized", normalized([(broken, 0.8), (0.99, 1), (0.98, 1)]), 0.51)
qa14 = weighted([(0.48, 0.35), (freshness14, 0.1), (ux14, 0.45), (1, 0.1)])
check("14B qa total", qa14, 0.6)
differs("14B qa with Fig16 top weights", weighted([(0.48, 0.15), (0.99, 0.05), (0.51, 0.70), (1, 0.1)]), 0.6, 0.015)
differs("14B INFERRED qa.content equals its only listed child, not weight 0.25 of it", 0.25 * 0.48, 0.48)

content12 = weighted([(100, 0.65), (100, 0.25), (6.8, 0.1)])
check("12B content quality (14B weights, unlisted child at 100)", content12, 90.7, 0.05)
differs("12B content quality with Fig16 0.75/0.25", weighted([(100, 0.75), (6.8, 0.25)]), 90.7)
differs("12B content quality renormalizing without unlisted child", normalized([(100, 0.65), (6.8, 0.1)]), 90.7)
freshness12 = weighted([(100, 0.6), (97.7, 0.3), (99.5, 0.1)])
check("12B freshness", freshness12, 99.3, 0.05)
page_level = weighted([(100, 0.1), (93.1, 0.3), (92, 0.6)])
check("12B page level", page_level, 93.1, 0.05)
images = mean([99.8, 99.3])
check("12B image size", images, 99.6, 0.0501)
ux12 = weighted([(page_level, 0.5), (98.2, 0.35), (images, 0.1), (100, 0.05)])
check("12A user experience with Fig16 weights", ux12, 95.9, 0.05)
qa12 = weighted([(90.7, 0.15), (99.3, 0.05), (95.9, 0.70), (100, 0.1)])
check("12A QA with Fig16 top weights", qa12, 95.7, 0.05)
differs("12A QA with description 35/10/45/10", weighted([(90.7, 0.35), (99.3, 0.1), (95.9, 0.45), (100, 0.1)]), 95.7)

gains = [
    ("12A level 3+ broken links", gain_points(92, 0.6, 0.5, 0.7), 1.68),
    ("12A level 2 broken links", gain_points(93.1, 0.3, 0.5, 0.7), 0.72),
    ("12A difficult to read", gain_points(6.8, 0.6, 0.1, 0.15), 0.84),
    ("12A long sentences", gain_points(6.8, 0.4, 0.1, 0.15), 0.56),
    ("12A broken links overall", gain_points(98.2, 0.35, 0.7), 0.44),
    ("12A fixed unsafe domains", gain_points(0, 0.7, 0.1), 7.00),
    ("12A fixed homepage misspellings", gain_points(0, 0.4, 0.9, 0.15), 5.40),
    ("12A fixed pages with misspellings", gain_points(0, 0.3, 0.9, 0.15), 4.05),
    ("12A fixed homepage broken links", gain_points(0, 0.1, 0.5, 0.7), 3.50),
    ("10B fixed no new pages", gain_points(0, 0.6, 0.05) / 3, 1.00),
    ("10B fixed personal id", gain_points(0, 0.3, 0.1) / 3, 1.00),
]
for name, got, printed in gains:
    check(f"INFERRED gain {name}", got, printed, 0.0051)

thirds = [
    (5.13, 1.71), (4.08, 1.36), (3.60, 1.20), (3.05, 1.02), (2.60, 0.87), (2.50, 0.83), (1.90, 0.63),
    (1.68, 0.56), (1.52, 0.51), (1.01, 0.34), (7.00, 2.33), (5.40, 1.80), (4.05, 1.35), (3.50, 1.17), (3.15, 1.05),
]
for sub, dci in thirds:
    check(f"INFERRED 10B DCI gain is one third of {sub}", sub / 3, dci, 0.0051)
check("INFERRED 10A DCI 86.0 is plain mean of sub-scores", mean([87.9, 95.7, 74.4]), 86.0, 0.05)
differs("10A DCI with Fig8 weights 0.4/0.2/0.4", weighted([(74.4, 0.4), (87.9, 0.2), (95.7, 0.4)]), 86.0)
check("10A dashboard target DCI 91.1 adds the undivided accessibility gain", 86.0 + 5.13, 91.1, 0.05)
differs("10A dashboard target DCI 91.1 against one third of the gain", 86.0 + 1.71, 91.1)
check("10A target accessibility", 87.9 + 5.13, 93.0, 0.05)
check("10A target QA", 95.7 + 1.68, 97.4, 0.05)
check("10A target SEO", 74.4 + 4.08, 78.5, 0.05)

seo20 = weighted([(71.52, 0.45), (75.14, 0.25), (85.45, 0.10), (74.5, 0.20)])
check("11A SEO with mobile 0.20", seo20, 74.4, 0.05)
check("11C SEO 74.42 with mobile 0.20 (inputs rounded)", seo20, 74.42, 0.01)
seo15n = normalized([(71.52, 0.45), (75.14, 0.25), (85.45, 0.10), (74.5, 0.15)])
upper15 = normalized([(71.525, 0.45), (75.145, 0.25), (85.455, 0.10), (74.55, 0.15)])
print(f"info 11C SEO with mobile 0.15 normalized: {seo15n:.4f}, upper bound under input rounding {upper15:.4f}")
differs("11C SEO with mobile 0.15 unnormalized", weighted([(71.52, 0.45), (75.14, 0.25), (85.45, 0.10), (74.5, 0.15)]), 74.42)
check("INFERRED 11 mobile score from two gains at 0.20", 100 - (2.60 + 2.50) / 0.20, 74.5, 0.001)
differs("11 mobile score from two gains at 0.15", 100 - (2.60 + 2.50) / 0.15, 74.5)
check("INFERRED one of eight equal mobile checks at 0.20 is 2.5 points", 100 * 0.20 / 8, 2.5, 1e-9)

descriptions = mean([7.8, 99.1, 99.8, 93.6])
titles = mean([100, 100, 68.6, 53.5])
check("11B meta descriptions", descriptions, 75.1, 0.05)
check("11B meta titles", titles, 80.5, 0.05)
basics = weighted([(titles, 0.8), (descriptions, 0.2)])
check("11B meta content", basics, 79.4, 0.05)
unique = mean([90.3, 49.2])
check("11B uniqueness", unique, 69.8, 0.0501)
check("11B readability is an unweighted mean", mean([6.8, 11.6]), 9.2, 0.001)
check("11B content with 17B weights", weighted([(79.4, 0.2), (69.8, 0.3), (76.6, 0.5)]), 75.1, 0.05)
check("INFERRED 11 duplicate titles gain", gain_points(49.2, 0.5, 0.3, 0.25), 1.90, 0.0051)
check("INFERRED 13A multiple-error block 0.30", gain_points(69.5, 0.30), 5.13 + 3.05 + 0.96, 0.02)
differs("13A accessibility from description weights with warnings and multiple errors", weighted([(97.2, 0.5), (98.8, 0.3), (78.7, 0.1), (69.5, 0.1)]), 87.9)
differs("FIG1 SEO 62 from unweighted mean of 87, 45, 62", mean([87, 45, 62]), 62)

print("info INVENTED: leaves 0.90, 0.50 at weights 0.6, 0.3, one unavailable leaf weight 0.1")
available = [(0.90, 0.6), (0.50, 0.3)]
check("INVENTED unavailable as zero", weighted(available), 0.69, 1e-9)
check("INVENTED unavailable renormalized", normalized(available), 0.76667, 0.00001)
check("INVENTED unavailable as pass", weighted(available + [(1, 0.1)]), 0.79, 1e-9)
print("all checks passed")
