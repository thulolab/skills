"""US12536233B1: the only computable content is a threshold gate and one claimed condition.

No score formula, weights or threshold value are disclosed, so every number below is
an invented input chosen to show boundary behavior.
"""


def shows_generated_page_link(landing_page_score, threshold_value):
    return landing_page_score > threshold_value


def forced_above_threshold(has_product_filter):
    return True if not has_product_filter else None


def check(name, condition):
    assert condition, name
    print(f"ok {name}")


INVENTED_THRESHOLD = 0.5
check("invented score above threshold adds the link", shows_generated_page_link(0.51, INVENTED_THRESHOLD))
check("invented score equal to threshold adds no link (claim says exceeding)", not shows_generated_page_link(0.5, INVENTED_THRESHOLD))
check("invented score below threshold adds no link", not shows_generated_page_link(0.49, INVENTED_THRESHOLD))
check("claim 13: no product filter forces exceedance", forced_above_threshold(False) is True)
check("claim 13 says nothing when a filter exists", forced_above_threshold(True) is None)
INVENTED_GOOD_PAGE = {"conversion_rate": 0.20, "has_product_filter": False}
check(
    "invented high converting page without a filter still triggers under claims 7 and 13 together",
    forced_above_threshold(INVENTED_GOOD_PAGE["has_product_filter"]) is True,
)
