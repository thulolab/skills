"""Recompute every table, total, percentage and rule shown in US 2013/0046584 A1.

Page values are transcribed from the drawing sheets. Inputs marked invented are test data
made up for this script and do not come from the publication."""


def report(name, ok, detail):
    print(("PASS " if ok else "FAIL ") + name + ": " + detail)
    assert ok, name


def band_total(bands):
    return sum(bands)


def inner_within_total(row):
    a, b, c, total = row
    return a + b + c <= total


def pages_needed(entries, per_page):
    return -(-entries // per_page)


def share(part, whole):
    return None if whole == 0 else round(100 * part / whole, 1)


def total_search_volume(volumes):
    return sum(volumes)


def primary_keyword(rows):
    return max(rows, key=lambda r: r[1])[0]


def order_by(rows, index):
    return sorted(rows, key=lambda r: r[index], reverse=True)


def matches_rules(url, include, exclude, case_sensitive=False):
    value = url if case_sensitive else url.lower()
    fold = (lambda s: s) if case_sensitive else (lambda s: s.lower())
    return any(fold(t) in value for t in include) and not any(fold(t) in value for t in exclude)


def valid_type_name(name, existing):
    return 0 < len(name) <= 50 and name not in existing


def h1_flag(count):
    return count > 2


def text_to_code_flag(ratio_percent):
    return ratio_percent < 10


def close_task(states):
    return all(s == "closed" for s in states)


ALL_PAGES = (66, 4, 2, 107)
FIG4 = (66, 4, 2, 97)
report("fig3 fig5 bands", band_total(ALL_PAGES[:3]) == 72, "66+4+2=72, total 107, remainder 35 implied for 31-100")
report("fig4 total differs", FIG4[:3] == ALL_PAGES[:3] and FIG4[3] != ALL_PAGES[3], "same week and bands, total 97 against 107")

FIG6 = [(9, 5, 5, 35), (9, 1, 2, 22), (9, 2, 9, 29), (9, 4, 8, 28), (9, 0, 7, 27), (9, 0, 5, 25),
        (9, 4, 5, 25), (9, 3, 4, 24), (9, 2, 2, 22), (0, 1, 2, 22), (0, 3, 7, 17), (0, 3, 11, 31),
        (0, 2, 5, 15), (0, 0, 4, 14), (0, 0, 0, 0)]
report("fig6 rows", all(inner_within_total(r) for r in FIG6), "15 rows, inner bands never exceed the 1-100 count")
report("fig6 pager", pages_needed(986, 50) == 20 and len(FIG6) == 15, "986 entries need 20 pages of 50, 5 links and 15 rows drawn")

FIG7 = {"Sports": (25, 18, 22, 92), "Kitchen": (33, 24, 12, 102), "Gardening": (76, 49, 4, 154), "Baby": (74, 5, 24, 107)}
sums = tuple(sum(v[i] for v in FIG7.values()) for i in range(4))
report("fig7 column sums", sums == (208, 96, 62, 455), f"page types sum {sums}, all pages table {ALL_PAGES}")
report("fig7 types exceed site", all(s > a for s, a in zip(sums, ALL_PAGES)), "needs overlapping types or is placeholder data")
report("fig7 rows", all(inner_within_total(v) for v in FIG7.values()), "each type row is internally consistent")

FIG15 = [("/store", 11000, 54, 8, 3, 6), ("/tab", 9300, 65, 4, 2, 5), ("/12345", 9100, 76, 4, 3, 9),
         ("/phrase", 7000, 76, 1, 6, 2), ("/sentence", 5000, 64, 1, 8, 1), ("/3309", 2100, 32, 5, 2, 4)]
FIG17 = [("/store", 3000, 94, 8, 3, 6), ("/tab", 9300, 91, 4, 2, 5), ("/12345", 7100, 89, 4, 3, 9),
         ("/phrase", 4000, 88, 1, 6, 2), ("/sentence", 5000, 76, 1, 8, 1), ("/3309", 2100, 66, 5, 2, 4)]
report("fig15 order", order_by(FIG15, 1) == FIG15, "sorted by search volume")
report("fig17 order", order_by(FIG17, 2) == FIG17, "sorted by page authority")
report("fig15 sums", (sum(r[1] for r in FIG15), sum(r[5] for r in FIG15)) == (43500, 27), "volume 43500, recommendations 27")
report("fig15 fig17 conflict", [r[0] for a, r in zip(FIG15, FIG17) if a[1] != r[1]] == ["/store", "/12345", "/phrase"], "volume differs for three URLs, authority for all six")

KEYWORDS = [("golf", 7000, 8), ("sports", 3000, 19), ("sports apparel", 1000, 33)]
report("fig17a volume", total_search_volume(k[1] for k in KEYWORDS) == 11000, "7000+3000+1000=11000 matches the row total")
report("fig17a primary", primary_keyword(KEYWORDS) == "golf", "highest volume keyword is golf, FIG 24 names sports apparel")

LABELS = {"Page Title": (31, 18), "404 Issues": (25, 17), "Text To Code": (23, 16), "Keyword Stuffing": (12, 11),
          "Meta Description": (12, 11), "302 Issues": (8, 9), "H1 Tag": (7, 9)}
TILES = [31, 25, 23, 12, 12, 12, 8]
report("fig18 tiles", sum(TILES) == 123, "seven category tiles sum to 123 against an All tile of 80")
report("fig18 labels", (sum(v[0] for v in LABELS.values()), sum(v[1] for v in LABELS.values())) == (118, 91), "distinct pie labels count 118 and 91 percent")
report("fig18 percent", [share(v[0], 80) for v in LABELS.values()][0] == 38.8 and share(31, 123) == 25.2 and share(31, 118) == 26.3, "31 is 38.8, 25.2 or 26.3 percent, never the printed 18")
report("fig18 zero", share(1, 0) is None, "invented: zero denominator has no share")

report("fig21 counts", 3 + 1 + 1 + 1 == 6, "category counts match View All (6), FIG 26 shows (9)")
report("fig25 pager", pages_needed(38, 10) == 4, "38 entries need 4 pages, 8 rows and 5 links drawn")
report("fig26 ranks", [1, 2, 3, 5, 6, 7, 8, 8, 9, 10].count(8) == 2, "competitor ranks skip 4 and repeat 8")
report("fig27 rank conflict", 23 != 17 and 35 != 62, "my page rank and authority differ between FIG 26 and FIG 27")

report("rules invented", matches_rules("https://x.test/Golf/a", ["/golf/"], ["/sale/"]) and not matches_rules("https://x.test/Golf/a", ["/golf/"], [], True), "invented URLs: contains rule with exclude and case option")
report("name limit invented", valid_type_name("a" * 50, []) and not valid_type_name("a" * 51, []) and not valid_type_name("Kitchen", ["Kitchen"]), "invented: 50 allowed, 51 and duplicates refused")
report("thresholds invented", not h1_flag(2) and h1_flag(3) and not text_to_code_flag(10) and text_to_code_flag(9.9), "invented boundary inputs for the two printed thresholds")
report("task close invented", not close_task(["closed", "open"]) and close_task(["closed", "closed"]), "invented: task removed only when every grouped recommendation is closed")
