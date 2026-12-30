"""Claim 1 pipeline of US9767157B2: per-phrase holder averages, aggregate, then ranking. All inputs are invented."""
from statistics import mean


def page_share(pages, gram):
    return sum(gram in page for page in pages) / len(pages)


def holder_average(shares_by_site, baseline, share, width):
    band = lambda value: min(int(value / width), int(1 / width) - 1)
    return mean(baseline[s] for s, v in shares_by_site.items() if s in baseline and band(v) == band(share))


def predict(new_pages, corpus, baseline, width):
    if len(new_pages) < 2:
        return None
    found = sorted(set().union(*new_pages) & set(corpus))
    return mean(holder_average(corpus[g], baseline, page_share(new_pages, g), width) for g in found) if found else None


def rank(resources, baseline, predicted):
    score = lambda item: baseline.get(item[1], predicted.get(item[1]))
    return [name for name, site in sorted(resources, key=score, reverse=True)]


def check(name, condition, detail):
    assert condition, name
    print(f"ok {name}: {detail}")


baseline = {"s1": 0.9, "s2": 0.3}
corpus = {"x y": {"s1": 0.5, "s2": 1.0}, "y z": {"s1": 1.0, "s2": 0.5}}
pages = [{"x y", "y z"}, {"y z"}]
value = predict(pages, corpus, baseline, 0.05)
check("aggregate of per-phrase holder averages", abs(value - 0.9) < 1e-9, value)
check("single page site not scored", predict(pages[:1], corpus, baseline, 0.05) is None, "claim needs a plurality of pages")
order = rank([("low", "s2"), ("new", "n"), ("top", "s1")], baseline, {"n": 0.5})
check("ranking mixes baseline and predicted", order == ["top", "new", "low"], order)
