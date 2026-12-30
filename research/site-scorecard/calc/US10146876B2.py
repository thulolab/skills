"""Checks for the numbers disclosed in US10146876B2.

The patent discloses no scoring formula, no model and no calibration method.
This script therefore recomputes only the numbers shown in the text and figures,
tests the FIG. 3 score to rank relation on approximately digitized points and
records the claim 1 step order with caller supplied (invented) scorers.
FIG. 3 pixel positions are approximate readings of the scanned chart.
"""
from statistics import mean

FIG3_AXIS_TICKS = [(268, 0.35), (324, 0.33), (380, 0.31), (436, 0.29), (491, 0.25), (547, 0.23), (603, 0.21), (658, 0.19), (714, 0.17), (769, 0.15)]

FIG3_DIGITIZED_RANK_AND_PIXEL_Y = [
    (1.2, 271), (2.6, 310), (4.1, 311), (5.5, 329), (6.9, 369), (7.8, 350), (8.4, 408), (9.3, 388), (10.5, 409), (10.5, 364),
    (11.2, 443), (12.1, 506), (12.3, 418), (12.5, 467), (13.5, 545), (13.7, 458), (14.3, 507), (15.7, 546), (16.8, 565), (18.2, 566),
    (19.6, 584), (21.0, 623), (21.1, 567), (22.0, 604), (22.2, 542), (23.5, 565), (25.0, 604), (25.6, 574), (26.7, 605), (27.1, 563),
    (28.5, 566), (29.2, 515), (31.0, 512), (32.4, 515), (32.5, 552), (33.0, 485), (34.4, 524), (35.1, 486), (36.5, 525), (37.3, 491),
    (38.5, 467), (38.5, 512), (39.2, 546), (40.1, 607), (40.3, 521), (40.5, 570), (41.7, 560), (42.2, 608), (44.8, 612), (45.1, 574),
    (46.4, 565), (46.9, 613), (47.7, 593), (48.1, 555), (49.9, 594),
]


def probability_from_pixel(pixel_y):
    for (top_y, top_value), (low_y, low_value) in zip(FIG3_AXIS_TICKS, FIG3_AXIS_TICKS[1:]):
        if top_y <= pixel_y <= low_y:
            return top_value + (low_value - top_value) * (pixel_y - top_y) / (low_y - top_y)
    return FIG3_AXIS_TICKS[0][1] if pixel_y < FIG3_AXIS_TICKS[0][0] else FIG3_AXIS_TICKS[-1][1]


def claim_one_method(site_variables, competitor_variables, user_changes, score_variable, combine, competition_of, estimate_rank):
    if not any(kind == "technical" for kind, _ in site_variables.values()):
        raise ValueError("claim 1 requires at least one technical variable")
    individual = {name: score_variable(name, value) for name, (_, value) in site_variables.items()}
    overall = combine(individual)
    competitor_individual = [{name: score_variable(name, value) for name, (_, value) in site.items()} for site in competitor_variables]
    competition = competition_of(competitor_individual)
    changed = {name: (kind, user_changes.get(name, value)) for name, (kind, value) in site_variables.items()}
    updated = {name: score_variable(name, value) for name, (_, value) in changed.items()}
    updated_overall = combine(updated)
    return overall, updated_overall, competition, estimate_rank(updated_overall, competition)


def check(label, condition, detail):
    assert condition, label + ": " + detail
    print("ok  " + label + ": " + detail)


ticks = [value for _, value in FIG3_AXIS_TICKS]
steps = [round(a - b, 2) for a, b in zip(ticks, ticks[1:])]
spacings = [b - a for (a, _), (b, _) in zip(FIG3_AXIS_TICKS, FIG3_AXIS_TICKS[1:])]
check("FIG3 axis label step", steps.count(0.04) == 1 and max(spacings) - min(spacings) <= 2, f"label steps {steps} on evenly spaced gridlines, 0.27 is missing")

bands = {name: mean(probability_from_pixel(y) for x, y in FIG3_DIGITIZED_RANK_AND_PIXEL_Y if low <= x < high) for name, low, high in [("1-10", 0, 10), ("10-20", 10, 20), ("20-30", 20, 30), ("30-40", 30, 40), ("40-50", 40, 51)]}
check("FIG3 rank bands not monotone", bands["30-40"] > bands["20-30"], ", ".join(f"{k} {v:.3f}" for k, v in bands.items()))
points = [(x, probability_from_pixel(y)) for x, y in FIG3_DIGITIZED_RANK_AND_PIXEL_Y]
pairs = [(a, b) for i, a in enumerate(points) for b in points[i + 1:] if a[0] != b[0]]
inverted = sum(1 for a, b in pairs if (a[0] < b[0]) != (a[1] > b[1]) and a[1] != b[1])
check("FIG3 score order disagrees with rank order", inverted > 0, f"{inverted} of {len(pairs)} pairs ({inverted / len(pairs):.0%}), digitized approximation")
check("FIG3 mark count", len(points) == 55, "55 marks detected over ranks 1 to 50")

check("text example 234 to 360", 360 - 234 == 126 and 32 - 30 == 2, "score +126 (+53.8%), rank improves 2 places")

fig5_ranks = {"X": 30, "Y": 31, "U": 32, "Z": 33}
check("FIG5 ranks", sorted(fig5_ranks.values()) == [30, 31, 32, 33], "four adjacent results, U is third of the four")

fig8_rank_rows = {"Credit card": (10, 8), "Offers": (7, 4), "Rewards": (1, 3), "Benefit": (240, 120), "Billing": (240, 120)}
check("FIG8 rank can worsen as score rises", fig8_rank_rows["Rewards"][1] > fig8_rank_rows["Rewards"][0], "every row score 28 to 88, Rewards rank 1 to 3")
check("FIG8 traffic and conversion deltas", 16215 - 14567 == 1648 and 7631 - 4444 == 3187, f"traffic +1648 ({1648 / 14567:.1%}), conversion +3187 ({3187 / 4444:.1%}) drawn with a down arrow")
check("FIG8 identical traffic at every rank", len({rank for rank, _ in fig8_rank_rows.values()}) > 1, f"current traffic 14567 at ranks 1 to 240, conversion rate {4444 / 14567:.1%} to {7631 / 16215:.1%}")

old_density, new_density, density_rows = 4, 6, 7
check("FIG9A density rows", new_density - old_density == 2, f"{density_rows} rows all 04 to 06, sum 28 to 42, shown tab score 34 matches neither")
competitor_ranks = [1, 3, 5, 5]
check("FIG9A competitor ranks", len(set(competitor_ranks)) < len(competitor_ranks), "competitor density popup 1, 3, 5, 5 with a tie at 5 and one shared URL path")

page_size_current, page_size_standard, page_size_target = 750, 650, 645
check("FIG9C page size", page_size_target < page_size_standard < page_size_current, f"750 to 645 KB is {(750 - 645) / 750:.1%} smaller, 5 KB under the standard")

fig9d = {"facebook likes": (204, 300), "facebook shares": (122, 150), "facebook comments": (98, 120), "linkedin shares": (24, 50), "tweets": (44, 70), "google plus": (64, 100)}
current_total = sum(a for a, _ in fig9d.values())
target_total = sum(b for _, b in fig9d.values())
check("FIG9D totals", current_total == 556, f"current {current_total}, target {target_total} if the tweets target is 70, {target_total - 50} if it is 20 (scan ambiguous)")

fig9e = {"on-page": (44, 62), "off-page": (18, 31), "technical": (34, 18), "social": (64, 83)}
current_mean = mean(a for a, _ in fig9e.values())
new_mean = mean(b for _, b in fig9e.values())
check("FIG9E deltas", [b - a for a, b in fig9e.values()] == [18, 13, -16, 19], "technical score falls although FIG9C targets only improve")
check("FIG9E no plain aggregation to 44", current_mean == 40 and new_mean == 48.5, f"unweighted mean current {current_mean}, new {new_mean}, header shows 44")

invented_site = {"sitemap": ("technical", 0), "title_density": ("on-page", 4)}
result = claim_one_method(invented_site, [{"sitemap": ("technical", 1), "title_density": ("on-page", 6)}], {"sitemap": 1}, lambda name, value: value, lambda scores: sum(scores.values()), lambda sites: max(sum(s.values()) for s in sites), lambda own, rival: 1 if own > rival else 2)
check("claim 1 order with invented scorers", result == (4, 5, 7, 2), "every scorer, combiner and rank estimator had to be invented")
