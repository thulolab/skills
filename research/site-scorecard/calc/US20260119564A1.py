"""Disclosed rules of US20260119564A1 and checks of its worked figures.

The publication gives no embedding, distance, clustering algorithm or threshold,
so those are parameters here. Every input marked INVENTED is not from the patent.
FIG. 1G coordinates are visual estimates in page-image pixels.
"""
from math import dist


def select_documents(ranked_results, top_x):
    return ranked_results[:top_x]


def breadth_trigger(breadth, threshold):
    if breadth > threshold:
        return True
    if breadth < threshold:
        return False
    return None


def show_themes(theme_count, threshold):
    return theme_count > threshold


def representative_by_centroid(points):
    centre = tuple(sum(axis) / len(points) for axis in zip(*points.values()))
    return min(points, key=lambda name: dist(points[name], centre))


def representative_by_similarity(scores):
    return max(scores, key=scores.get)


def distinct_documents(cluster):
    return len({document for documents in cluster.values() for document in documents})


def rank_by_prominence(clusters):
    return sorted(clusters, key=lambda name: -distinct_documents(clusters[name]))


def assign_documents(clusters):
    return {name: sorted({d for documents in cluster.values() for d in documents}) for name, cluster in clusters.items()}


def sub_query(first_query, label):
    return f"{first_query} {label}"


def check(name, condition, detail):
    assert condition, name
    print(f"ok {name}: {detail}")


FIG_1H = {
    "172-1": {"166-1": [9, 10], "166-2": [1], "166-3": [5]},
    "172-2": {"166-4": [1, 8, 10], "166-5": [8]},
    "172-3": {"166-6": [2], "166-7": [5], "166-8": [2], "166-9": [7]},
}

FIG_1G = {
    "172-1": ((406, 431), {"166-1": (355, 416), "166-2": (501, 387), "166-3": (364, 303)}, "166-3"),
    "172-2": ((791, 308), {"166-4": (719, 265), "166-5": (811, 343)}, "166-4"),
    "172-3": ((756, 627), {"166-6": (727, 522), "166-7": (693, 620), "166-8": (817, 589), "166-9": (747, 693)}, "166-6"),
}

counts = {name: distinct_documents(cluster) for name, cluster in FIG_1H.items()}
check("fig1h distinct documents", counts == {"172-1": 4, "172-2": 3, "172-3": 3}, counts)
check("text claim of five results is wrong", counts["172-1"] != 5, "[0091] says 5, figure gives 4")
check("fig1i order", rank_by_prominence(FIG_1H) == ["172-1", "172-2", "172-3"], "tie at 3 kept in input order, patent gives no tie rule")
by_descriptions = sorted(FIG_1H, key=lambda name: -len(FIG_1H[name]))
check("counting descriptions differs", by_descriptions[0] == "172-3", by_descriptions)
overlap = set(assign_documents(FIG_1H)["172-1"]) & set(assign_documents(FIG_1H)["172-3"])
check("one document in two themes", overlap == {5}, overlap)
check("shares over themes exceed one", sum(counts.values()) > len(set().union(*assign_documents(FIG_1H).values())), f"{sum(counts.values())} memberships")

for group, (centre, boxes, named) in FIG_1G.items():
    distances = {name: round(dist(point, centre), 1) for name, point in boxes.items()}
    nearest = min(distances, key=distances.get)
    check(f"fig1g {group}", named != nearest and max(distances, key=distances.get) == named, f"text names {named}, nearest drawn is {nearest}, {distances}")

shown = [3, 2, 5, 4, 2]
check("fig20a not in count order", shown != sorted(shown, reverse=True), shown)
more = [3, 3, 2, 0]
check("fig22 totals", [n + 1 for n in more] == [4, 4, 3, 1], "lead result plus stated extras")
check("figure result sizes are listed X values", {20, 100} <= {10, 15, 20, 50, 100}, "[0064]")

invented_results = [f"doc{n}" for n in range(1, 31)]
check("INVENTED top X", len(select_documents(invented_results, 20)) == 20, "20 of 30")
check("INVENTED top X larger than set", len(select_documents(invented_results, 100)) == 30, "no padding")
check("INVENTED breadth", (breadth_trigger(0.8, 0.5), breadth_trigger(0.2, 0.5), breadth_trigger(0.5, 0.5)) == (True, False, None), "equality is undisclosed")
check("INVENTED suppression", (show_themes(2, 2), show_themes(3, 2)) == (False, True), "equal to threshold is hidden")
invented_points = {"a": (0.0, 0.0), "b": (1.0, 0.0), "c": (5.0, 0.0)}
check("INVENTED centroid pick", representative_by_centroid(invented_points) == "b", "centre 2.0")
check("INVENTED similarity pick can disagree", representative_by_similarity({"a": 0.2, "b": 0.4, "c": 0.9}) == "c", "variant in [0090]")
check("INVENTED sub-query", sub_query("moving to Denver", "neighborhoods") == "moving to Denver neighborhoods", "concatenation is one possible form")
