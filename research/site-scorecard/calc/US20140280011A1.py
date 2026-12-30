"""Phrase model of US20140280011A1: fitting (FIG. 2) and prediction (FIG. 3). All inputs below are invented."""
import bisect
from statistics import mean


def relative_frequency(pages, gram):
    return sum(gram in page for page in pages) / len(pages)


def bucket_of(value, buckets):
    return min(int(value * buckets), buckets - 1)


def fit(site_frequencies, baseline, buckets, min_sites):
    model = {}
    for gram, by_site in site_frequencies.items():
        if len(by_site) < min_sites:
            continue
        grouped = {}
        for site, frequency in by_site.items():
            if site in baseline:
                grouped.setdefault(bucket_of(frequency, buckets), []).append(baseline[site])
        model[gram] = {bucket: mean(values) for bucket, values in grouped.items()}
    return model


def drop_neutral(model, neutral, tolerance):
    return {g: b for g, b in model.items() if not all(abs(v - neutral) <= tolerance * neutral for v in b.values())}


def top_share(weights, top_n):
    ordered = sorted(weights, reverse=True)
    return sum(ordered[:top_n]) / sum(ordered)


def smooth(aggregate, neutral, alpha):
    return aggregate * alpha + neutral * (1 - alpha)


def predict(model, frequencies, buckets, neutral, top_n, threshold, alpha, minimum):
    scores, weights = [], []
    for gram, frequency in frequencies.items():
        score = model.get(gram, {}).get(bucket_of(frequency, buckets))
        if score is not None:
            scores.append(score)
            weights.append(frequency)
    if not scores or len(scores) < minimum:
        return None
    aggregate = sum(s * w for s, w in zip(scores, weights)) / sum(weights)
    share = top_share(weights, top_n)
    return smooth(aggregate, neutral, alpha) if share > threshold else aggregate


def check(name, condition, detail):
    assert condition, name
    print(f"ok {name}: {detail}")


site = [{"a b"}, {"a b"}, {"a b"}, {"a b"}] + [set()] * 6
check("relative frequency (invented 4 of 10)", relative_frequency(site, "a b") == 0.4, 0.4)
frequencies = {"good phrase": {"s1": 0.4, "s2": 0.41, "s3": 0.9}, "on the": {"s1": 0.4, "s2": 0.4, "s3": 0.4}}
baseline = {"s1": 0.8, "s2": 0.6}
model = fit(frequencies, baseline, 20, 2)
check("unscored site excluded from bucket mean", abs(model["good phrase"][8] - 0.7) < 1e-9 and 18 not in model["good phrase"], model["good phrase"])
check("neutral phrase exclusion", "good phrase" not in drop_neutral({"good phrase": {1: 0.701}}, 0.7, 0.01), "0.701 within 1% of 0.7")
check("smoothing equation", abs(smooth(0.9, 0.5, 0.75) - 0.8) < 1e-9, smooth(0.9, 0.5, 0.75))
check("abstain below minimum", predict(model, {"good phrase": 0.4}, 20, 0.5, 10, 0.3, 0.8, 3) is None, "1 match, minimum 3")
once = predict(model, {"good phrase": 0.4, "on the": 0.4}, 20, 0.5, 1, 0.3, 0.8, 2)
check("single smoothing pass", abs(once - (0.7 * 0.8 + 0.5 * 0.2)) < 1e-9, round(once, 4))
check("quotient unchanged by score smoothing", top_share([0.4, 0.4], 1) == 0.5, "repeat-until in [0034] cannot terminate")
