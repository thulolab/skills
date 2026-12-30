"""Checks for US11720576B1.

The patent names a Wilson score and prints no formula, no z value and no
minimum sample size. The function below is the standard Wilson score lower
bound from statistics, not anything printed in the patent. The example counts
are from cols 11 to 12; the z values are chosen here.
"""
from math import sqrt


def wilson_lower(successes, trials, z):
    if trials == 0:
        return None
    p = successes / trials
    centre = p + z * z / (2 * trials)
    margin = z * sqrt(p * (1 - p) / trials + z * z / (4 * trials * trials))
    return (centre - margin) / (1 + z * z / trials)


def check(label, condition, detail):
    assert condition, label + ": " + detail
    print("ok  " + label + ": " + detail)


shown_a, clicks_a, plays_a = 100, 50, 25
shown_b, clicks_b, plays_b = 100, 2, 2
check("game B stated rate is plays over clicks", plays_b / clicks_b == 1.0, "2 of 2 is 100 percent")
check("game A plays over clicks", plays_a / clicks_a == 0.5, "25 of 50 is 50 percent, but the text calls it 50 successes")
check("game A text count does not match its own definition", plays_a != 50 and clicks_a == 50, "50 is the click count, 25 the play count")

for z in (1.0, 1.644854, 1.959964, 2.575829):
    a, b = wilson_lower(plays_a, clicks_a, z), wilson_lower(plays_b, clicks_b, z)
    print(f"ok  plays over clicks z={z:.3f}: A {a:.4f} B {b:.4f} higher={'A' if a > b else 'B'}")

low, high = 1.0, 3.0
for _ in range(60):
    mid = (low + high) / 2
    if wilson_lower(plays_a, clicks_a, mid) > wilson_lower(plays_b, clicks_b, mid):
        high = mid
    else:
        low = mid
check("ranking of the worked example depends on the undisclosed z", 1.6449 < high < 1.96, f"A passes B only above z={high:.3f}")
check("plays over impressions always favours A", all(wilson_lower(25, 100, z) > wilson_lower(2, 100, z) for z in (0, 1, 1.96, 2.58)), "25 of 100 against 2 of 100")
check("standard bound at z zero is the raw rate", wilson_lower(plays_b, clicks_b, 0) == 1.0, "no penalty without z")
check("no trials has no value", wilson_lower(0, 0, 1.96) is None, "the patent assigns an unquantified default instead")
check("scale example", 9 / 10 == 0.9, "similarity 9 on 0 to 10 becomes 0.9 on 0 to 1")

first, second, eighth = 60, 25, 7
minimum_total = first + second + 6 * eighth
check("sampling example probabilities cannot be monotone", minimum_total > 100, f"ranks 1 to 8 would need at least {minimum_total} percent")
