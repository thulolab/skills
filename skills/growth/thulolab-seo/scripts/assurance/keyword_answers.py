PROPERTY = {
    "PhrasesKept": "SEO-KEY-001",
    "PhraseOnce": "SEO-KEY-001",
    "SourcesKept": "SEO-KEY-002",
    "RowsKept": "SEO-KEY-002",
    "ReadingsReal": "SEO-KEY-003",
    "DemandKept": "SEO-KEY-003",
    "DecisionFollows": "SEO-KEY-004",
    "ResultsSupport": "SEO-KEY-005",
    "AbsenceHeld": "SEO-KEY-006",
    "PagesConsidered": "SEO-KEY-007",
    "PurposeDistinct": "SEO-KEY-007",
    "ReasonGiven": "SEO-KEY-008",
    "Judged": "SEO-KEY-008",
    "LookupCovered": "SEO-KEY-009",
    "LookupWithinYes": "SEO-KEY-009",
    "WindowSound": "SEO-KEY-010",
    "RecurringShown": "SEO-KEY-010",
    "ReviewSet": "SEO-KEY-011",
}
BY_GROUP = ("DecisionFollows", "ResultsSupport", "AbsenceHeld", "PurposeDistinct", "ReasonGiven", "ReviewSet")
BY_SOURCE = ("RowsKept", "WindowSound", "LookupCovered", "Judged")


def told(text):
    return text.VerbatimString(False)


def subject(rule, at, request, evidence, record):
    sources = evidence["sources"]
    if rule in BY_GROUP:
        return f"Group {record['groups'][at]['id']}"
    if rule == "LookupCovered" and at >= len(sources):
        return f"Results page {evidence['results'][at - len(sources)]['id']}"
    if rule == "Judged" and at > len(sources):
        return f"Results page {evidence['results'][at - len(sources) - 1]['id']}"
    if rule in BY_SOURCE or (rule == "SourcesKept" and at < len(sources)):
        return f"Source {sources[at]['id']}" if at < len(sources) else "The record"
    if rule == "LookupWithinYes":
        return f"Quote {evidence['quotes'][at]['id']}"
    place = at - len(sources) if rule == "SourcesKept" else at
    return f"The phrase {told(request.phrases[place].text)!r}" if place < len(request.phrases) else "The record"


def explain(rule, at, request, claim, evidence, record, as_of):
    who = subject(rule, at, request, evidence, record)
    group = record["groups"][at] if rule in BY_GROUP else {}
    return PROPERTY[rule], {
        "PhrasesKept": f"{who} needs one line in decisions.json, in the order of phrases.csv, with a group of the same country and language. There are {len(request.phrases)} phrases and {len(claim.lines)} lines.",
        "PhraseOnce": f"{who} is listed twice.",
        "SourcesKept": f"{who} needs a source of its own market, dated on or before {as_of}. A rival row names the page that ranks and its position, and a thread has the day it was posted.",
        "RowsKept": f"{who} says how many rows it gave, and phrases.csv holds another number. Put the missing rows back, or correct the count from the export.",
        "ReadingsReal": f"{who} has a reading of zero. Leave the value empty when nobody measured it: unknown is not zero.",
        "DemandKept": f"{who} claims demand its sources do not show. Only a Search Console row is observed, every other number is an estimate, and no number is unknown.",
        "WindowSound": f"{who} needs 28 days, or 1 to 12 whole months, that ended before the day it was exported.",
        "RecurringShown": f"{who} is called recurring. That takes readings in three separate whole months, with the same search type and filters.",
        "AbsenceHeld": f"{who} makes a claim about our pages that its evidence cannot carry. Pages must be in coverage.json, once each. No page is shown by a coverage.json of the last 30 days with nothing unread, never by an export that is cut, filtered or hides queries. Otherwise write unknown.",
        "DecisionFollows": f"{who} is decided as {group.get('decision')}. Its own facts (fit, served, missing, needs and demand) lead to another decision. COVERAGE.md has the table.",
        "PagesConsidered": f"{who} already stands in the title, h1 or description of a page. List that page under considered and say why it does not serve the need, or improve it.",
        "ResultsSupport": f"{who} makes a new page without support: a results page from the last 30 days, searched with its own question or one of its own phrases, in the same market, with three different sites and at least one result of the kind it wants to make.",
        "PurposeDistinct": f"{who} repeats the need or the address of another group, or its new page has no address or one that exists.",
        "ReasonGiven": f"{who} needs the question it answers and a reason for its decision.",
        "Judged": f"{who}: name who judged the groups, on a day when every source, results page and coverage.json had been read, and not after {as_of}. Look at what is newer, then write that day.",
        "LookupCovered": f"{who} has a cost nobody approved. A free one says quote null and charged 0. A paid one names a quote of the same provider, lookup and market, spelled as in the quote, with its rival or its search among the targets, run within 30 days after the yes and inside its rows.",
        "LookupWithinYes": f"{who} was used for more than the owner approved. Quotes with the same approval share one yes, whatever their id, and a bill nobody knows counts in full. Tell the owner the real amount.",
        "ReviewSet": f"{who} needs its next action and a review date. Work on a page also needs a measure, and its review comes 28 days or more after {as_of}.",
    }[rule]
