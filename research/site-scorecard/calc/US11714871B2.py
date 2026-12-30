"""Functions 1 and 2 of US11714871B2 exactly as printed, probed with invented inputs only."""
import math
import statistics

CLAIM_5_AS_PRINTED = "raw_score-(1-a)*(f(visitors)-raw_score)*b/std(raw_score)*visitors*c)/(d*10)"
FUNCTION_2_AS_PRINTED = "raw_score-(1-a)*(f(visitors)-raw_score)*b/std(raw_score)*(visitors*c)/(d*10)"


def reference(x, a, b, c):
    return a * math.log(b * x + c)


def function_2(raw_score, visitors, f, std, a, b, c, d):
    return eval(FUNCTION_2_AS_PRINTED, {"__builtins__": {}},
                {"raw_score": raw_score, "visitors": visitors, "f": f, "std": std, "a": a, "b": b, "c": c, "d": d})


def pull(raw_score, visitors, f, spread, a, b, c, d):
    return (1 - a) * b * visitors * c / (spread * d * 10)


def parses(expression):
    try:
        compile(expression, "claim", "eval")
        return True
    except SyntaxError:
        return False


def raises(error, call):
    try:
        call()
    except error:
        return True
    return False


def check(label, condition):
    print(("PASS " if condition else "FAIL ") + label)
    assert condition, label


def main():
    curve = lambda x: reference(x, a=0.2, b=0.01, c=1.0)
    training_raw_invented = [0.2, 0.35, 0.5, 0.65, 0.8]
    spread = statistics.pstdev(training_raw_invented)
    std = lambda _: spread
    params = dict(a=0.5, b=1.0, c=1.0, d=100.0)
    visitors = 1000
    ref = curve(visitors)

    print("Printed text")
    check("Function 2 parses as Python", parses(FUNCTION_2_AS_PRINTED))
    check("claim 5 as printed has an unmatched parenthesis and does not parse", not parses(CLAIM_5_AS_PRINTED))

    print("Sign, invented parameters a=0.5 b=1 c=1 d=100, a<1")
    above, below = ref + 0.05, ref - 0.05
    up = function_2(above, visitors, curve, std, **params)
    down = function_2(below, visitors, curve, std, **params)
    check(f"invented: above the curve raw {above:.3f} becomes {up:.3f}, moving further above", up > above > ref)
    check(f"invented: below the curve raw {below:.3f} becomes {down:.3f}, moving further below", down < below < ref)
    check("invented: on the curve nothing changes", function_2(ref, visitors, curve, std, **params) == ref)
    k = pull(below, visitors, curve, spread, **params)
    check("invented: precedence is raw - k*(f - raw), subtraction applied last", abs(down - (below - k * (ref - below))) < 1e-12)
    flipped = function_2(below, visitors, curve, std, a=1.5, b=1.0, c=1.0, d=100.0)
    check("invented: with a>1 the direction reverses toward the curve", flipped > below)

    print("Size as visitors grows, raw fixed at 0.5 (invented)")
    previous_k = 0
    for count in (1, 10, 100, 1000, 10000, 100000, 1000000):
        gain = pull(0.5, count, curve, spread, **params)
        adjusted = function_2(0.5, count, curve, std, **params)
        print(f"     visitors={count:>7} f={curve(count):.4f} k={gain:.4f} adjusted={adjusted:.4f}")
        assert gain > previous_k
        previous_k = gain
    check("invented: adjustment leaves the 0 to 1 range and is unbounded", function_2(0.5, 10**6, curve, std, **params) < -1000)
    check("invented: the sign flips once the rising curve passes the raw score",
          function_2(0.5, 100, curve, std, **params) > 0.5 > function_2(0.5, 10000, curve, std, **params))

    print("Boundaries")
    check("zero spread divides by zero", raises(ZeroDivisionError, lambda: function_2(0.5, 10, curve, lambda _: 0.0, **params)))
    check("d=0 divides by zero", raises(ZeroDivisionError, lambda: function_2(0.5, 10, curve, std, a=0.5, b=1, c=1, d=0)))
    check("b*x+c not positive has no logarithm", raises(ValueError, lambda: reference(0, 1, 1, 0)))
    check("a multiplies the logarithm, it does not shift the curve vertically",
          abs(reference(50, 2, 1, 1) - 2 * reference(50, 1, 1, 1)) < 1e-12 and reference(0, 7, 1, 1) == 0)

    print("visitors read as a monthly return rate, as claims 5 and 14 say")
    rate = 0.3
    value = function_2(0.5, rate, curve, std, **params)
    check(f"invented: the curve fitted on traffic is then read at 0.3, giving reference {curve(rate):.4f} and nearly any score counts as above it", curve(rate) < 0.01 and value > 0.5)


if __name__ == "__main__":
    main()
