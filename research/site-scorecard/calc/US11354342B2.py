"""Mechanics disclosed in US11354342B2 (information gain), with invented inputs.

The patent discloses no scoring formula. new_share and new_count are invented
stand-ins used only to show what the text leaves open. Element sets are invented.
"""


def view(unviewed, viewed, document):
    return [d for d in unviewed if d != document], viewed + [document]


def seen_elements(library, viewed):
    return set().union(*[library[d] for d in viewed]) if viewed else set()


def new_elements(library, viewed, document):
    return library[document] - seen_elements(library, viewed)


def new_count(library, viewed, document):
    return len(new_elements(library, viewed, document))


def new_share(library, viewed, document):
    return new_count(library, viewed, document) / len(library[document])


def rerank(library, unviewed, viewed, score):
    if not viewed:
        return list(unviewed)
    return sorted(unviewed, key=lambda d: -score(library, viewed, d))


def pad_input(viewed_features, new_features, n, m):
    first = list(viewed_features)[:n]
    second = list(new_features)[:m]
    return first + [0] * (n - len(first)) + second + [0] * (m - len(second))


def check(name, condition):
    assert condition, name
    print("ok", name)


unviewed, viewed = [1, 2, 3, 4], []
unviewed, viewed = view(unviewed, viewed, 1)
check("FIG4 after document 1", (unviewed, viewed) == ([2, 3, 4], [1]))
unviewed, viewed = view(unviewed, viewed, 2)
check("FIG4 after document 2", (unviewed, viewed) == ([3, 4], [1, 2]))

library = {
    1: {"sw_a", "sw_b"},
    2: {"sw_a", "sw_b", "sw_app"},
    3: {"sw_a", "hw_a", "hw_b"},
    4: {"hw_c", "hw_d", "hw_e"},
}
check("col 10-11 order under new share", new_share(library, [1], 2) < new_share(library, [1], 3) < new_share(library, [1], 4))
check("col 13 document 4 is next after document 1", rerank(library, [2, 3, 4], [1], new_share)[0] == 4)
check("cold state keeps incoming order", rerank(library, [1, 2, 3, 4], [], new_share) == [1, 2, 3, 4])

long_and_short = {
    "seen": {f"o{i}" for i in range(30)},
    "long": {f"n{i}" for i in range(10)} | {f"o{i}" for i in range(30)},
    "short": {"y", "z"},
}
share_order = rerank(long_and_short, ["long", "short"], ["seen"], new_share)
count_order = rerank(long_and_short, ["long", "short"], ["seen"], new_count)
check("share and count proxies both fit the text but rank differently", share_order == ["short", "long"] and count_order == ["long", "short"])
check("score endpoints of share proxy", new_share(library, [1], 4) == 1.0 and new_share({1: {"a"}, 2: {"a"}}, [1], 2) == 0.0)

errors = {"a": {"cause_1", "cause_2"}, "b": {"cause_2", "cause_3"}}
check("col 16 only the third cause is spoken", new_elements(errors, ["a"], "b") == {"cause_3"})

check("n+m padding", pad_input([0.2], [0.5, 0.6], 3, 2) == [0.2, 0, 0, 0.5, 0.6])

subject = {"mine": {"a", "b", "c"}, "rival_one": {"a"}, "rival_two": {"b"}}
check("gain depends on which rivals were seen", new_count(subject, ["rival_one"], "mine") == 2 and new_count(subject, ["rival_one", "rival_two"], "mine") == 1)
