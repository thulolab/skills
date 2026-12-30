"""Recalculation of the numbers disclosed in US12737353B1.

Mass tables (cols 3 to 6), index refinement square roots (cols 17 to 20, 31),
elimination subtractions (cols 19 to 20), gamma factor expression (cols 45 to 46),
super site market value bands (col 52) and site quality removal cut-offs (cols 51 to 53).
Nothing here is a ranking formula: the publication discloses none that is computable.
"""
import math
from math import comb, factorial

BASES = (100, 70, 50, 40, 30, 20, 15)
STATED = {
    0: (1192052400, 131115985, 15890700, 3838380, 593775, 38760, 5005),
    1: (75287520, 11238513, 1906884, 575757, 118775, 11628, 2002),
    2: (3612280, 814385, 194580, 73815, 20475, 3060, 715),
    3: (147440, 47905, 16215, 7770, 2925, 680, 220),
    4: (4560, 2145, 1035, 630, 325, 120, 55),
    5: (95, 65, 45, 35, 25, 15, 10),
}


def report(label, ok, detail=""):
    print(f"{'ok ' if ok else 'NO '} {label} {detail}".rstrip())


def printed_expression(n, k):
    if k == 0:
        return factorial(n) - factorial(n - 6) // factorial(6)
    return (factorial(n - k) - factorial(n - 6)) // factorial(6 - k)


def reading_matches(n, k, value):
    return [m for m in range(n - k - 1, n + 1) if comb(m, 6 - k) == value]


for k, row in STATED.items():
    for n, value in zip(BASES, row):
        found = reading_matches(n, k, value)
        assert printed_expression(n, k) != value
        report(f"IV_{k} base {n} stated {value}", bool(found),
               f"= C({found[0]},{6 - k})" if found else "no binomial reading")

report("Logic_305 is about 1 trillion", abs(comb(305, 6) / 1e12 - 1) < 0.1, str(comb(305, 6)))
report("Logic_6 basis is 1", comb(6, 6) == 1)

chains = {
    "col18 1000000": (1000000, [1000, 32, 6]),
    "col31 200000000": (200000000, [14142]),
    "col31 10000": (10000, [100]),
    "col31 10": (10, [3]),
    "col18 x 2^28": (2 ** 28, [16384, 128, 12]),
    "col19 y 2^24": (2 ** 24, [4096, 64, 8]),
    "col19 z 2^19": (2 ** 19, [725, 27, 6]),
    "col19 w 2^15": (2 ** 15, [181, 14, 4]),
}
for label, (start, stated) in chains.items():
    current = start
    for target in stated:
        root = math.sqrt(current)
        modes = [name for name, value in (("floor", math.floor(root)), ("ceil", math.ceil(root))) if value == target]
        report(f"{label}: sqrt({current}) stated {target}", bool(modes), f"raw {root:.3f} {'/'.join(modes)}")
        current = target

for total, kept, removed in ((2 ** 28, 2 ** 24, 251658240), (2 ** 28, 2 ** 19, 267911168),
                             (2 ** 28, 2 ** 15, 268402688), (2 ** 28, 1, 268435455)):
    report(f"eliminated {total}-{kept}", total - kept == removed, str(total - kept))


def weighted_sample_size(highest_site_rank):
    if highest_site_rank >= 8:
        return 100
    if highest_site_rank >= 6:
        return 10000
    return 1000000


assert [weighted_sample_size(r) for r in (10, 8, 7, 6, 5)] == [100, 100, 10000, 10000, 1000000]
report("sample size by highest site rank (col 17)", True)


def removal_cutoff(searchable):
    for ceiling, cutoff in ((10 ** 3, 3), (10 ** 6, 4), (10 ** 9, 5), (10 ** 12, 6)):
        if searchable <= ceiling:
            return cutoff
    return 7 if searchable >= 10 ** 13 else None


report("cut-off defined between 1 and 10 trillion (rules 74, 75)", removal_cutoff(5 * 10 ** 12) is not None, "gap")
small_sample_cutoff = 3
report("rule 40 and rule 72 agree at 500000", removal_cutoff(500000) == small_sample_cutoff,
       f"rule 40 removes <{small_sample_cutoff}, rule 72 removes <{removal_cutoff(500000)}")


def super_site_floor(market_value_usd):
    bands = ((1e12, "10"), (5e11, "9++"), (2e11, "9+"), (1e11, "9"), (1e10, "8"),
             (1e9, "7+"), (5e8, "7"), (2e8, "6+"), (1e8, "6"))
    return next((grade for floor, grade in bands if market_value_usd > floor), None)


assert super_site_floor(6e11) == "9++" and super_site_floor(1e8) is None
report("market value bands (rules 61 to 69), invented input 600 billion", True, super_site_floor(6e11))


def w_change_state(value):
    if value < 5:
        return "cold"
    if value > 5:
        return "hot"
    return None


report("W_CHANGE state defined at exactly 5 (rules 86, 87)", w_change_state(5) is not None, "undefined")
