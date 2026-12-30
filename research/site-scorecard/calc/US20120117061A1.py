"""US20120117061A1 rules in the form disclosed.

The patent gives no lexicon entries, ratings, weights, smoothing factor or
level thresholds. All ratings, levels, factors and timestamps below are
invented test inputs. The only disclosed number is the 30 minute idle limit.
"""

IDLE_LIMIT_SECONDS = 30 * 60


def rate_text(words, lexicon, combine):
    ratings = [lexicon[word] for word in words if word in lexicon]
    return None if not ratings else combine(ratings)


def mean(values):
    return sum(values) / len(values)


def exponentially_weighted(old_level, new_level, alpha):
    if old_level is None:
        return new_level
    if new_level is None:
        return old_level
    return alpha * new_level + (1 - alpha) * old_level


def split_sessions(timestamps):
    sessions = []
    for stamp in sorted(timestamps):
        if sessions and stamp - sessions[-1][-1] < IDLE_LIMIT_SECONDS:
            sessions[-1].append(stamp)
        else:
            sessions.append([stamp])
    return sessions


def check(name, condition):
    assert condition, name
    print("ok", name)


lexicon = {"amyotrophic": 0.9, "lateral": 0.7, "sclerosis": 0.8, "disease": 0.2}
technical = ["amyotrophic", "lateral", "sclerosis"]
lay = ["lou", "gehrig's", "disease"]
check("invented ratings: technical query rates above lay query",
      rate_text(technical, lexicon, mean) > rate_text(lay, lexicon, mean))
check("average and maximum give different levels", abs(rate_text(technical, lexicon, mean) - rate_text(technical, lexicon, max)) > 0.05)
check("no lexicon word gives no level, patent silent", rate_text(["baking"], lexicon, mean) is None)
check("exponential update, invented alpha 0.3", abs(exponentially_weighted(0.8, 0.2, 0.3) - 0.62) < 1e-12)
check("no prior level uses the new one", exponentially_weighted(None, 0.4, 0.3) == 0.4)
check("30 minutes idle ends a session, 29 does not",
      [len(s) for s in split_sessions([0, 29 * 60, 59 * 60])] == [2, 1])
page_words = technical * 5
check("repeating page words leaves the mean unchanged, invented", abs(rate_text(page_words, lexicon, mean) - rate_text(technical, lexicon, mean)) < 1e-12)
