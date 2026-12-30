"""Reference-group classification of US20200050707A1. Only the 0.8 example is from the patent; other inputs are invented."""


def group_by_score(scores, low, high):
    assert high > low
    first = [s for s, q in scores.items() if q < low]
    second = [s for s, q in scores.items() if q > high]
    return first, second


def composite(vectors):
    return [sum(column) / len(vectors) for column in zip(*vectors)]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def classify(similarities, threshold, tolerance=1e-9):
    passing = {name: value for name, value in similarities.items() if value >= threshold}
    if not passing:
        return None
    best = max(passing.values())
    winners = [name for name, value in passing.items() if abs(value - best) <= tolerance]
    return winners[0] if len(winners) == 1 else None


def search_corpus(classes):
    return [site for site, label in classes.items() if label == "second"]


def check(name, condition, detail):
    assert condition, name
    print(f"ok {name}: {detail}")


check("patent example 0.79 and 0.5 against 0.8", classify({"A": 0.79, "B": 0.5}, 0.8) is None, "neither")
check("equality satisfies (house reading)", classify({"A": 0.8, "B": 0.5}, 0.8) == "A", "A")
check("ratio one abstains", classify({"A": 0.9, "B": 0.9}, 0.8) is None, "neither")
first, second = group_by_score({"a": 0.1, "b": 0.5, "c": 0.9}, 0.3, 0.7)
check("middle scores unassigned (invented)", (first, second) == (["a"], ["c"]), (first, second))
low = composite([[1, 0], [0, 1]])
high = composite([[3, 3], [3, 3]])
check("composite mean (invented)", low == [0.5, 0.5] and high == [3, 3], (low, high))
check("raw dot product rewards composite length (invented)", dot([1, 1], high) > dot([1, 1], low) and low[0] / low[1] == high[0] / high[1], (dot([1, 1], low), dot([1, 1], high)))
check("search keeps second group only (invented)", search_corpus({"x": "first", "y": "second", "z": None}) == ["y"], ["y"])
