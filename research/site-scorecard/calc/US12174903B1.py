"""Checks for the numbers disclosed in US12174903B1.

The patent discloses a two stage classifier: one model per journalistic
principle producing 0 to 1, then a tree ensemble producing the quality score.
No weights, trees, thresholds or calibration are disclosed, so the structural
function below takes invented detectors and an invented ensemble as arguments.
The FIG. 9 values are read from the original drawing; the type_of_work and
diversity glyphs are degraded and taken as 1 because detector outputs are 0 to 1.
"""
from statistics import mean

FIG9_DOMAIN_TRANSPARENCY = {"leadership": 1, "fact_checking": 0.5, "ethics": 1, "contact_newsroom": 1, "policy_accessibility": 0.5, "sources": 1, "ownership": 0.5, "author_info": 0, "corrections": 1, "mission": 0.5, "type_of_work": 1, "diversity": 1}
FIG9_DOMAIN_OVERALL = 0.7
FIG9_ARTICLE_DETECTORS = {"incoherence": 0.2, "obituary": 0, "subjectivity": 0, "clickbait": 0, "ad_hominem": 0.1, "no_byline": 0, "title_exaggeration": 0, "beat_reporting": 0.5}
EXAMPLE_FINAL_SCORE = 1.6
CLAIMED_FACTORS = ["byline", "title exaggeration", "subjectivity", "clickbait", "personal attack", "site disclosure"]


def claim_one_scoring(content, detectors, ensemble, political_lean):
    factors = {name: detector(content) for name, detector in detectors.items()}
    return {"factors": factors, "quality": ensemble(factors, content), "political_lean": political_lean(content)}


def check(label, condition, detail):
    assert condition, label + ": " + detail
    print("ok  " + label + ": " + detail)


prefixed_mean = mean(FIG9_DOMAIN_TRANSPARENCY.values())
check("FIG9 transparency overall is not the plain mean", abs(prefixed_mean - FIG9_DOMAIN_OVERALL) > 0.049, f"mean of {len(FIG9_DOMAIN_TRANSPARENCY)} items {prefixed_mean:.3f}, printed {FIG9_DOMAIN_OVERALL}")
with_beat = mean([*FIG9_DOMAIN_TRANSPARENCY.values(), FIG9_ARTICLE_DETECTORS["beat_reporting"]])
check("FIG9 alternative grouping", round(with_beat, 1) == FIG9_DOMAIN_OVERALL, f"adding the unprefixed beat_reporting gives {with_beat:.3f}, which rounds to 0.7 (speculative)")
violations = {k: v for k, v in FIG9_ARTICLE_DETECTORS.items() if k not in ("obituary", "beat_reporting")}
check("FIG9 violations are near zero", max(violations.values()) <= 0.2, f"largest violation {max(violations.values())}, text reports final score {EXAMPLE_FINAL_SCORE} for this article")
check("claimed factor list omits title body incoherence", not any("incoherence" in f for f in CLAIMED_FACTORS), ", ".join(CLAIMED_FACTORS))

invented_detectors = {"subjectivity": lambda c: c["subjectivity"], "clickbait": lambda c: c["clickbait"]}


def invented_two_tree_ensemble(factors, content):
    subjectivity_tree = 0.0 if content["type"] == "opinion" else -4.0 * factors["subjectivity"]
    clickbait_tree = -3.0 if factors["clickbait"] > 0.5 else 0.0
    return 8.0 + subjectivity_tree + clickbait_tree


opinion = claim_one_scoring({"type": "opinion", "subjectivity": 0.9, "clickbait": 0.1}, invented_detectors, invented_two_tree_ensemble, lambda c: "none")
breaking = claim_one_scoring({"type": "news", "subjectivity": 0.9, "clickbait": 0.1}, invented_detectors, invented_two_tree_ensemble, lambda c: "none")
check("invented tree shows the disclosed interaction", opinion["quality"] > breaking["quality"], f"same detector outputs, opinion {opinion['quality']:.1f}, news {breaking['quality']:.1f}")
