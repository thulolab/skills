"""Algorithms disclosed in US12792646B1, run on the patent examples and invented inputs."""
import string


def normalize(text):
    lowered = text.lower()
    spaced = "".join(" " if c in string.punctuation else c for c in lowered)
    return " ".join(spaced.split())


def word_segments(text, size):
    words = normalize(text).split()
    return [" ".join(words[i:i + size]) for i in range(len(words) - size + 1)]


def edit_count(response, source):
    previous = list(range(len(source) + 1))
    for i, x in enumerate(response, 1):
        current = [i]
        for j, y in enumerate(source, 1):
            current.append(min(previous[j] + 1, current[-1] + 1, previous[j - 1] + (x != y)))
        previous = current
    return previous[-1]


def alphanumerics(text):
    return sum(c.isalnum() for c in text)


def normalized_distance(response, source):
    response, source = normalize(response), normalize(source)
    total = alphanumerics(source)
    if total == 0:
        return None
    return edit_count(response, source) / total


SCHEMAS = {"code": ["repository", "literary"], "text": ["literary", "repository"]}


def linked_type(schema, available):
    for kind in SCHEMAS[schema]:
        if kind in available:
            return kind
    return None


def respond(matched, schema, available, response):
    if not matched:
        return response
    kind = linked_type(schema, available)
    return f"{response} [link: {kind}]" if kind else None


def check(name, ok):
    assert ok, name
    print("ok", name)


SOURCE = "organize the worlds information and make it universally accessible and useful"
ANSWER = "organizing the worlds information and make it universally accessible and useful"

check("example segment has 67 alphanumerics, patent says 80", alphanumerics(SOURCE) == 67)
check("identical segments give 0.0", normalized_distance(SOURCE, SOURCE) == 0)
check("three edits", edit_count(ANSWER, SOURCE) == 3)
check("distance is 3/67, not 3/80", round(normalized_distance(ANSWER, SOURCE), 4) == 0.0448)
check("six-word windows", [s.split()[0] for s in word_segments("prima facie case of patent ineligible subject matter", 6)] == ["prima", "facie", "case"])
both = {"repository", "literary"}
check("invented: text schema cites literary work (FIG. 6B)", linked_type("text", both) == "literary")
check("invented: code schema cites repository", linked_type("code", both) == "repository")
check("invented: fallback to second type", linked_type("text", {"repository"}) == "repository")
check("invented: no match leaves the answer alone", respond(False, "text", both, "a") == "a")
check("invented: neither drawn type is undefined here", respond(True, "text", {"forum"}, "a") is None)
