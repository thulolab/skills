"""Algorithms disclosed in US20260390542A1, run on the patent examples and invented inputs."""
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


def matches(response, source, threshold):
    distance = normalized_distance(response, source)
    return distance is not None and distance <= threshold


def choose_source(probabilities):
    return max(probabilities, key=probabilities.get)


def candidate_subset(scores, threshold, count):
    return [name for name, score in scores.items() if score >= threshold][:count]


def truncate_alphanumerics(text, limit):
    seen = 0
    for index, char in enumerate(text):
        seen += char.isalnum()
        if seen == limit:
            return text[:index + 1]
    return text


def check(name, ok):
    assert ok, name
    print("ok", name)


SOURCE = "organize the worlds information and make it universally accessible and useful"
ANSWER = "organizing the worlds information and make it universally accessible and useful"

check("example segment has 67 alphanumerics, patent says 80", alphanumerics(SOURCE) == 67)
check("with spaces it has 77, still not 80", len(SOURCE) == 77)
check("identical segments give 0.0", normalized_distance(SOURCE, SOURCE) == 0)
check("organizing versus organize needs 3 edits", edit_count(ANSWER, SOURCE) == 3)
check("patent quotient 3/80 is 0.0375", 3 / 80 == 0.0375)
check("actual distance is 3/67 = 0.0448", round(normalized_distance(ANSWER, SOURCE), 4) == 0.0448)
segments = word_segments("prima facie case of patent ineligible subject matter", 6)
check("six-word windows match the three quoted", [s.split()[0] for s in segments] == ["prima", "facie", "case"])
check("punctuation rule splits an apostrophe (example omits it)", normalize("World's info.") == "world s info")
check("invented: threshold 0.04 rejects what 0.05 accepts", not matches(ANSWER, SOURCE, 0.04) and matches(ANSWER, SOURCE, 0.05))
check("invented: distance can exceed 1", normalized_distance("abcdefgh", "ab") > 1)
check("invented: empty source has no distance", normalized_distance("abc", "...") is None)
check("invented: highest probability source wins", choose_source({"blog": 0.2, "paper": 0.7, "news": 0.1}) == "paper")
check("invented: quality pre-filter drops a matching page", candidate_subset({"a": 0.9, "mine": 0.3, "b": 0.8}, 0.5, 2) == ["a", "b"])
check("invented: truncation counts only alphanumerics", truncate_alphanumerics("ab, cd ef", 3) == "ab, c")
