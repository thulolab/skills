"""Mechanics of the US20240338396A1 claim 1 flow, with invented inputs.

The claimed model is undisclosed; the scorer is passed in. new_share is an
invented stand-in. The description's set update and element example are run
from the parent script's forms.
"""


def new_share(presented, candidate):
    return len(candidate - presented) / len(candidate)


def follow_up(first_content, second_content, third_content, scorer):
    assert second_content != third_content, "claim 1 needs third content different from second"
    second = scorer(first_content, second_content)
    third = scorer(first_content, third_content)
    return ("second", second, third) if second >= third else ("third", second, third)


def flagged_inputs(first, second, third):
    return [(first, "previously presented"), (second, "not presented"), (third, "not presented")]


def view(unviewed, viewed, document):
    return [d for d in unviewed if d != document], viewed + [document]


def check(name, condition):
    assert condition, name
    print("ok", name)


first = {"cause_1", "cause_2"}
check("follow up picks the content with the new cause", follow_up(first, {"cause_2"}, {"cause_2", "cause_3"}, new_share)[0] == "third")
check("endpoints of invented share", new_share(first, {"cause_1"}) == 0 and new_share(first, {"cause_3"}) == 1)
check("claim 7 flags", [flag for _, flag in flagged_inputs("a", "b", "c")] == ["previously presented", "not presented", "not presented"])
u, v = view([1, 2, 3, 4], [], 1)
u, v = view(u, v, 2)
check("FIG4 state", (u, v) == ([3, 4], [1, 2]))
check("[0070] element set difference", {"cause_2", "cause_3"} - first == {"cause_3"})
check("same candidate scores differently for another session", new_share({"cause_3"}, {"cause_2", "cause_3"}) == 0.5 and new_share(first, {"cause_2", "cause_3"}) == 0.5 and new_share({"cause_2", "cause_3"}, {"cause_2", "cause_3"}) == 0)
library = {
    1: {"sw_a", "sw_b"},
    2: {"sw_a", "sw_b", "sw_app"},
    3: {"sw_a", "hw_a", "hw_b"},
    4: {"hw_c", "hw_d", "hw_e"},
}
shares = {d: new_share(library[1], library[d]) for d in (2, 3, 4)}
check("[0045] order under invented share", shares[2] < shares[3] < shares[4])
check("[0057] document 4 is next after document 1", max(shares, key=shares.get) == 4)
