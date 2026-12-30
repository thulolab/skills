"""Checks for US20250315609A1: verbatim spans, quote recitation, filter then rank.

Figure texts were transcribed by hand from zoomed page images and cut to the
passages under test. Tokenizer, threshold values and signal scores are
invented: the publication discloses none of them.
"""
import re

SOURCE = """A system upgrade with DHEC's Office of Vital Statistics has led to delays in cases being reported in a timely fashion by doctors and other medical certifiers who confirm and record case information in South Carolina. DHEC first announced enhancements to the vital statistics system in December. Although the system operated smoothly during trials with the vendors, once the system went live in early January, DHEC's Vital Records became aware of system glitches and immediately contacted the vendor as well as users of the system to have the problems fixed as quickly as possible. While the vendor worked to remedy the issues, DHEC's Office of Vital Records dedicated a 24-hour phone number to assist doctors and others who use the database. The updated vital statistics system is now fully operational. Due to this vital statistics system upgrade issue, today DHEC is announcing 254 confirmed and probable viral outbreak cases for individuals who got sick over the last several weeks."""
UNTUNED_6A = """A system upgrade with the South Carolina Department of Health and Environmental Control's (DHEC) Office of Vital Statistics has led to delays in cases being reported in a timely fashion by doctors and other medical certifiers who confirm and record case information in the state. DHEC first announced enhancements to the vital statistics system in December. Although the system operated smoothly during trials with the vendor, once the system went live in early January, DHEC's Vital Records became aware of system glitches and immediately contracted the vendor as well as users of the system to have the problems fixed as quickly as possible. While the vendor worked to remedy the issues, DHEC's Office of Vital Records dedicated a 24-hour phone number to assist doctors and others who use the database. The updated vital statistics system is now fully operational. Due to this vital statistics system upgrade issue, today DHEC is announcing 254 confirmed and probable viral outbreak cases for individuals who got sick over the last several weeks."""
TUNED_6C = """There were 254 confirmed and probable viral infection cases reported by DHEC Thursday, with the department saying a technical glitch delayed the reporting of the cases over the past several weeks. The technical glitch was the result of an upgrade to DHEC's Office of Vital Statistics database, which is used by doctors and medical certifiers to record case information, the department said. The upgrade was first announced in December, with DHEC saying the system operated smoothly during trials with the vendor but once the system went live early in January, they became aware of glitches. The system is now fully operational, according to DHEC, but the department said the vendor worked on a remedy while DHEC dedicated a 24-hour phone number to assist doctors and others in using the database."""
DRAFT_14 = """The Ministry of Natural Resources and Forestry has implemented a prohibition on open-air burning in the municipality of Sault Ste. Marie. This prohibiton will remain in effect until further notice. Consequently, fire services will not be granting or issuing permits during this period. Any individual found engaging in burning activities during the ban will be liable to face penalties."""
MARKED_14 = """The Ministry of Natural Resources and Forestry has implemented a fire ban across Sault Ste. Marie and surrounding areas, and it will remain in effect until further notice. "Consequently, fire services will not be granting or issuing permits during this period," the statement continues. Any individual found engaging in burning activities during the ban will be liable to face penalties."""
QUOTES_6B = [
    "immediately contacted the vendor as well as users of the system to have the problems fixed as quickly as possible",
    "The updated vital statistics system is noe fully operational",
]
SOURCE_6B = SOURCE.replace("immediately contacted", "immediantly contacted")


def words(text):
    return re.findall(r"[a-z0-9']+", text.lower())


def exact_spans(output, source, minimum):
    out, src = words(output), words(source)
    previous, found = [0] * (len(src) + 1), []
    lengths = []
    for word in out:
        current = [0] * (len(src) + 1)
        for j, other in enumerate(src, 1):
            if word == other:
                current[j] = previous[j - 1] + 1
        lengths.append(max(current))
        previous = current
    for end, size in enumerate(lengths):
        following = lengths[end + 1] if end + 1 < len(lengths) else 0
        if size >= minimum and following != size + 1:
            found.append((end - size + 1, end + 1))
    return found, out


def coverage(output, source, minimum):
    spans, out = exact_spans(output, source, minimum)
    covered = set()
    for start, end in spans:
        covered |= set(range(start, end))
    longest = max((end - start for start, end in spans), default=0)
    return longest, len(covered) / len(out) if out else None


def quote_is_recited(quote, source):
    return " ".join(words(quote)) in " ".join(words(source))


def filter_then_rank(candidates, thresholds, order_key):
    passing = [c for c in candidates if all(c[name] >= floor for name, floor in thresholds.items())]
    if not passing:
        return None
    return max(passing, key=order_key)


def check(label, condition):
    assert condition, label
    print("ok", label)


for n in (7, 9, 11):
    untuned, tuned = coverage(UNTUNED_6A, SOURCE, n), coverage(TUNED_6C, SOURCE, n)
    print(f"N={n}: 6A longest {untuned[0]} words coverage {untuned[1]:.0%}; 6C longest {tuned[0]} coverage {tuned[1]:.0%}")
    check(f"6C copies less than 6A at N={n}", tuned[1] < untuned[1])

spans, marked = exact_spans(MARKED_14, DRAFT_14, 7)
texts = [" ".join(marked[a:b]) for a, b in spans]
for text in texts:
    print("FIG 14 span:", text)
check("tagged penalties sentence is an exact span", any("liable to face penalties" in t for t in texts))
check("untagged permits sentence is also an exact span", any("granting or issuing permits" in t for t in texts))

check("6B quotes are not exact recitations of 6B source", not any(quote_is_recited(q, SOURCE_6B) for q in QUOTES_6B))
check("first 6B quote matches only the corrected spelling", quote_is_recited(QUOTES_6B[0], SOURCE))

short, long = "elephant laid a purple egg", "The New York City mayor's office held a press conference on Tuesday"
print("word counts:", len(words(short)), len(words(long)))
check("fixed 7-word N flags the common sentence but not the unusual one", len(words(long)) >= 7 > len(words(short)))

invented = [dict(id="a", grounding=0.9, attribution=0.4), dict(id="b", grounding=0.8, attribution=0.9)]
floors = dict(grounding=0.7, attribution=0.7)
key = lambda c: c["grounding"]
check("invented input: gate removes the best grounded draft that fails attribution", filter_then_rank(invented, floors, key)["id"] == "b")
check("invented input: empty survivor set has no disclosed result", filter_then_rank(invented, dict(grounding=1.0), key) is None)
