"""US9691083B2: the few computable rules and the FIG. 4 and FIG. 7 numbers.

No forecast, cost, value or click curve function exists here because the patent discloses none.
Threshold inputs in the last block are invented.
"""

FIG4 = [
    (15.00, 4, 2, 50.0, 20), (16.00, 16, 3, 18.8, 30), (16.14, 32, 6, 18.8, 60), (16.21, 10, 6, 60.0, 60),
    (18.07, 29, 10, 34.5, 100), (18.43, 27, 9, 33.3, 90), (22.79, 12, 1, 8.3, 10), (23.79, 467, 132, 28.3, 1320),
    (25.29, 63, 21, 33.3, 210), (27.29, 491, 149, 30.3, 1490), (30.07, 2, 0, 0.0, 0), (31.21, 3, 0, 0.0, 0),
    (43.14, 4, 3, 75.0, 30), (57.07, 5, 2, 40.0, 20), (83.57, 9, 2, 22.2, 20), (None, 1, 0, 0.0, 0),
    (None, 1, 0, 0.0, 0), (None, 5, 1, 20.0, 10), (None, 2, 0, 0.0, 0), (None, 1, 1, 100.0, 10),
    (None, 1, 1, 100.0, 10), (None, 4, 1, 25.0, 10), (None, 1, 0, 0.0, 0), (None, 1, 0, 0.0, 0),
    (None, 1, 0, 0.0, 0),
]
FIG7_WEEKS = [
    (11, 75, 25, 33.3, 250), (11, 77, 27, 35.1, 270), (11, 68, 16, 23.5, 160), (11, 26, 6, 23.1, 60),
    (27, 20, 5, 25.0, 50), (28, 7, 2, 28.6, 20), (27, 12, 4, 33.3, 40),
]
UNIT_VALUE_INFERRED = 10


def conversion_rate(conversions, visits):
    return None if visits == 0 else conversions / visits


def investigation_flag(score_condition_met, rate, value, rate_threshold, value_threshold):
    return score_condition_met and (rate >= rate_threshold or value >= value_threshold)


def paid_search_trigger(entity_rank, rival_rank, first_threshold_rank, second_threshold_rank):
    return rival_rank <= first_threshold_rank and entity_rank > second_threshold_rank


def check(name, ok):
    print(("ok   " if ok else "FAIL ") + name)
    assert ok, name


def check_rows(name, rows):
    check(name + " row count", len(rows) in (25, 7))
    for _, visits, conversions, shown_rate, shown_value in rows:
        assert round(100 * conversion_rate(conversions, visits), 1) == shown_rate
        assert conversions * UNIT_VALUE_INFERRED == shown_value
    check(name + " rates and values", True)


check_rows("FIG. 4", FIG4)
check_rows("FIG. 7 weeks", FIG7_WEEKS)
visits = sum(r[1] for r in FIG4)
conversions = sum(r[2] for r in FIG4)
print(f"     FIG. 4 page 2 totals: {visits} visits, {conversions} conversions, pooled {100 * conversions / visits:.2f}%")
check("FIG. 7 pooled rate 31.81%", round(100 * conversion_rate(139, 437), 2) == 31.81)
check("FIG. 7 value 1390", 139 * UNIT_VALUE_INFERRED == 1390)
check("FIG. 7 unshown weeks are 152 visits and 54 conversions",
      (437 - sum(r[1] for r in FIG7_WEEKS), 139 - sum(r[2] for r in FIG7_WEEKS)) == (152, 54))
check("23.79 is consistent with 14 integer weekly ranks averaged without weights", round(333 / 14, 2) == 23.79)
weighted_seven = sum(r[0] * r[1] for r in FIG7_WEEKS) / sum(r[1] for r in FIG7_WEEKS)
print(f"     first seven weeks: mean rank {sum(r[0] for r in FIG7_WEEKS) / 7:.2f}, visit weighted {weighted_seven:.2f}")
check("FIG. 4 and FIG. 7 disagree for the same keyword", (467, 132) != (437, 139))
check("invented: poor score and high rate is flagged", investigation_flag(True, 0.30, 5, 0.20, 100))
check("invented: good score is not flagged", not investigation_flag(False, 0.90, 999, 0.20, 100))
check("invented: rival rank 3, entity rank 25, thresholds 10 and 20 targets paid", paid_search_trigger(25, 3, 10, 20))
check("invented: zero visits has no rate", conversion_rate(0, 0) is None)
