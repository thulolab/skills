"""Executable form of the US9195944B1 visit duration site score.

Cap settings come from the patent. All durations, types, weights and floors are INVENTED.
"""
from statistics import geometric_mean, harmonic_mean, mean, median, mode

PATENT_CAPS_SECONDS = [minutes * 60 for minutes in (5, 10, 20, 30, 60)]


def site_score(visits, statistic=median, floor=0, cap=None, weights=None, suspicious=lambda v: False,
               dominant=None, weight_before_cap=False):
    weights = weights or {}
    values = []
    for visit in visits:
        if suspicious(visit) or visit["seconds"] < floor:
            continue
        value = visit["seconds"]
        weight = weights.get(visit["type"], 1)
        if weight_before_cap:
            value = value * weight
            value = value if cap is None else min(value, cap)
        else:
            value = value if cap is None else min(value, cap)
            value = value * weight
        values.append(value)
    if not values:
        return None
    score = statistic(values)
    if dominant:
        kind, proportion, factor, resources = dominant
        if sum(t == kind for t in resources) / len(resources) > proportion:
            score *= factor
    return score


def check(label, condition):
    assert condition, label
    print("ok", label)


def visits(*seconds, kind="text"):
    return [{"seconds": s, "type": kind} for s in seconds]


check("patent cap settings in seconds", PATENT_CAPS_SECONDS == [300, 600, 1200, 1800, 3600])
base = visits(5, 20, 200)
check("invented 5/20/200: median 20, mean 75", site_score(base) == 20 and site_score(base, mean) == 75)
check(f"geometric {geometric_mean([5, 20, 200]):.2f} and harmonic {harmonic_mean([5, 20, 200]):.2f} also differ",
      round(site_score(base, geometric_mean), 2) == 27.14 and round(site_score(base, harmonic_mean), 2) == 11.76)
check("mode variant (invented)", site_score(visits(10, 10, 90), mode) == 10)
check("floor of 10 s removes the 5 s visit and raises the median", site_score(base, floor=10) == 110)
check("cap of 300 s limits a never-returned 4000 s visit", site_score(visits(5, 20, 4000), mean, cap=300) == 325 / 3)
media = visits(200, kind="media")
check("weight after cap and before cap disagree",
      site_score(media, cap=300, weights={"media": 2}) == 400 and site_score(media, cap=300, weights={"media": 2}, weight_before_cap=True) == 300)
check("larger media weight widens the media lead", site_score(media, weights={"media": 2}) / 40 > 200 / 40)
check("dominant type factor applies above the proportion only",
      site_score(base, dominant=("image", .5, 1.5, ["image", "image", "text"])) == 30 and
      site_score(base, dominant=("image", .5, 1.5, ["image", "text"])) == 20)
check("suspicious visits dropped", site_score(base, suspicious=lambda v: v["seconds"] == 200) == 12.5)
check("no surviving visits has no disclosed value", site_score(visits(1), floor=10) is None)
