"""Numeric rules disclosed in US12783591B1, run against its printed numbers.

Functions follow the disclosed form. Inputs marked invented are test values,
not data from the patent.
"""
from math import comb, factorial, sqrt

W_RANK_BASIS = {0: 0.001, 1: 0.01, 2: 0.10, 3: 0.25, 4: 0.50, 5: 1, 6: 2, 7: 4, 8: 6, 9: 8, 10: 10}


def check(label, condition):
    assert condition, label
    print("ok   " + label)


def printed_level_formula(x, k):
    return (factorial(x) - factorial(x - k)) // factorial(k)


def site_rank(page_values, top=32):
    return sum(sorted(page_values, reverse=True)[:top])


def page_site_product(page_probability, site_probability):
    return page_probability * site_probability


def market_value_partition(usd):
    for floor, label in ((1e12, "10"), (5e11, "9++"), (2e11, "9+"), (1e11, "9"), (1e10, "8"),
                         (1e9, "7+"), (5e8, "7"), (2e8, "6+"), (1e8, "6")):
        if usd > floor:
            return label
    return None


def hot_or_cold(w_change):
    if w_change < 5:
        return "COLD"
    if w_change > 6:
        return "HOT"
    return None


TABLES = {
    "Ax": (6, {305: 10**12, 100: 1192052400, 70: 131115985, 50: 15890700, 40: 3838380, 30: 593775, 20: 38760, 15: 5005}),
    "IV1": (5, {99: 75287520, 69: 11238513, 49: 1906884, 39: 575757, 29: 118775, 19: 11628, 14: 2002}),
    "IV2": (4, {98: 3612280, 68: 814385, 48: 194580, 38: 73815, 28: 20475, 18: 3060, 13: 715}),
    "IV3": (3, {97: 147440, 67: 47905, 47: 16215, 37: 7770, 27: 2925, 17: 680, 12: 220}),
    "IV5": (1, {95: 95, 65: 65, 45: 45, 35: 35, 25: 25, 15: 15, 10: 10}),
}

for name, (k, rows) in TABLES.items():
    wrong = {x: (printed, comb(x, k)) for x, printed in rows.items() if x != 305 and comb(x, k) != printed}
    print(f"     table {name}: k={k}, rows differing from C(x,{k}): {wrong or 'none'}")
check("C(305,6) is near 1.064 trillion, printed as 1 trillion", 1.0e12 < comb(305, 6) < 1.1e12)
check("IV1 first row is C(100,5), not C(99,5) as the printed formula implies",
      comb(100, 5) == 75287520 and comb(99, 5) == 71523144)
check("printed form x!-(x-6)!/6! is not the printed value for x=15", printed_level_formula(15, 6) != 5005)
check("rule 128 first count 1,192,052,040 differs from the Ax table by 360",
      comb(100, 6) - 1192052040 == 360)
check("rule 128 second count 150,511 is not C(98,4)=3,612,280", comb(98, 4) == 3612280 != 150511)
check("rule 129 count 4,560 equals C(96,2)", comb(96, 2) == 4560)
check("rule 129 final count 95 equals C(95,1)", comb(95, 1) == 95)
root1 = sqrt(1192052040)
print(f"     sqrt chain of 1,192,052,040: {root1:.0f}, {sqrt(root1):.1f}, {sqrt(sqrt(root1)):.1f}; printed 34,511, 185, 14")
check("first square root is 34,526, printed 34,511", round(root1) == 34526)
check("2^7 is 128, printed as one hundred", 2**7 == 128)

check("W_Rank basis rises with page rank", list(W_RANK_BASIS.values()) == sorted(W_RANK_BASIS.values()))
check("partition 6 has a gain above 1 although prose says gain is above 6", W_RANK_BASIS[6] > 1)

thirty_two_average = site_rank([W_RANK_BASIS[5]] * 32)
one_excellent = site_rank([W_RANK_BASIS[10]])
print(f"     invented: 32 pages at rank 5 score {thirty_two_average}, one page at rank 10 scores {one_excellent}")
check("invented: top-32 sum favours page count over page quality", thirty_two_average > one_excellent)
check("invented: page x site product", abs(page_site_product(0.8, 0.5) - 0.4) < 1e-12)

check("market value of 150 million USD gives partition 6", market_value_partition(1.5e8) == "6")
check("market value under 100 million USD has no disclosed partition", market_value_partition(5e7) is None)
check("W_CHANGE 5 and 6 have no disclosed state", hot_or_cold(5) is None and hot_or_cold(6) is None)

SUPERSET_BY_ENVIRONMENT = {1e3: 20, 1e4: 32, 1e5: 64, 1e6: 100, 1e7: 128, 1e8: 200, 1e9: 256,
                           1e10: 316, 1e11: 512, 1e12: 1024, 1e14: 2048, 1e16: 4096}
differs = [size for size, superset in SUPERSET_BY_ENVIRONMENT.items() if abs(sqrt(size) - superset) > 1]
print(f"     rules 45 to 58: superset size differs from sqrt(environment) at {len(differs)} of {len(SUPERSET_BY_ENVIRONMENT)} sizes")
check("size tables do not follow the square root rule 35", len(differs) > 0)
