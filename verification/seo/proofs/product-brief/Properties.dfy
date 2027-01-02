include "../../specifications/product-brief/Policy.dfy"

module BriefProperties {
  import opened BriefPolicy

  ghost predicate SoundComparison(c: Comparison, judged: int)
    requires c.Compares?
  {
    c.disclosure != "" && c.test != "" && c.rivals != [] && (c.first ==> c.evidence != "") && forall r :: r in c.rivals ==> r.name != "" && r.source != "" && r.better != "" && r.seen <= judged
  }

  lemma BRF01_NothingIsLeftBlank(q: Request, b: Brief)
    requires Acceptable(q, b)
    ensures b.page != "" && b.reader != "" && b.takeaway != "" && b.query != "" && b.country != "" && b.language != "" && b.next != "" && b.measure != ""
  {
    assert Holds(FieldsFilled, q, b);
  }

  lemma BRF02_EveryCapabilityIsShownAndOut(q: Request, b: Brief, i: int)
    requires Acceptable(q, b) && 0 <= i < |b.capabilities|
    ensures b.capabilities[i].claim != "" && b.capabilities[i].evidence != ""
    ensures b.capabilities[i].seen <= b.judged && b.capabilities[i].released <= b.live
  {
    assert Holds(CapabilitiesShown, q, b);
    assert Shown(b.capabilities[i], b);
  }

  lemma BRF02_APageNamesACapability(q: Request, b: Brief)
    requires Acceptable(q, b)
    ensures b.capabilities != []
  {
    assert Holds(CapabilitiesShown, q, b);
  }

  lemma BRF03_ANewPageWasDecided(q: Request, b: Brief)
    requires Acceptable(q, b) && (b.isNew || b.at !in q.pages)
    ensures exists d :: d in q.decisions && d.creates && d.page == b.page && b.query in d.phrases && d.country == b.country && d.language == b.language && d.on <= b.judged
  {
    assert Holds(NewPageDecided, q, b);
    var i :| 0 <= i < |q.decisions| && Allows(q.decisions[i], b);
    assert q.decisions[i] in q.decisions;
  }

  lemma BRF03_AnExistingPageStandsOnAListOrWasDecided(q: Request, b: Brief)
    requires Acceptable(q, b) && forall d :: d in q.decisions ==> d.page != b.page
    ensures !b.isNew && b.at in q.pages
  {
    assert Holds(NewPageDecided, q, b);
  }

  lemma BRF08_ThePageLiesOnTheSite(q: Request, b: Brief)
    requires Acceptable(q, b)
    ensures b.at.host == q.site && q.site != "" && b.at.path != ""
  {
    assert Holds(OnTheSite, q, b);
  }

  lemma BRF04_SomebodyElseFoundItUseful(q: Request, b: Brief)
    requires Acceptable(q, b)
    ensures b.useful && b.judge != "" && b.writer != "" && b.judge != b.writer && b.judged <= q.asOf && b.judged <= b.live
  {
    assert Holds(JudgedByAnother, q, b) && Holds(ReviewDue, q, b);
  }

  lemma BRF05_TheReviewFollowsFourWeeks(q: Request, b: Brief, day: int)
    requires Acceptable(q, b) && b.live <= day < b.live + 28
    ensures b.review > day
  {
    assert Holds(ReviewDue, q, b);
  }

  lemma BRF07_AComparisonSaysWhoWeAreAndHowWeTested(q: Request, b: Brief)
    requires Acceptable(q, b) && b.comparison.Compares?
    ensures b.comparison.disclosure != "" && b.comparison.test != "" && b.comparison.rivals != []
  {
    assert Holds(ComparisonFair, q, b);
  }

  lemma BRF07_EveryRivalIsReadAndCredited(q: Request, b: Brief, r: Rival)
    requires Acceptable(q, b) && b.comparison.Compares? && r in b.comparison.rivals
    ensures r.name != "" && r.source != "" && r.better != "" && r.seen <= b.judged
  {
    assert Holds(ComparisonFair, q, b);
    var i :| 0 <= i < |b.comparison.rivals| && b.comparison.rivals[i] == r;
    assert ReadFairly(b.comparison.rivals[i], b);
  }

  lemma BRF07_FirstPlaceNeedsEvidence(q: Request, b: Brief)
    requires Acceptable(q, b) && b.comparison.Compares? && b.comparison.first
    ensures b.comparison.evidence != ""
  {
    assert Holds(ComparisonFair, q, b);
  }

  lemma BRF06_ASoundBriefIsAccepted(q: Request, b: Brief)
    requires Holds(FieldsFilled, q, b) && |b.capabilities| > 0 && forall c :: c in b.capabilities ==> c.claim != "" && c.evidence != "" && c.seen <= b.judged && c.released <= b.live
    requires Holds(OnTheSite, q, b) && !b.isNew && b.at in q.pages && b.useful && b.judge != "" && b.writer != "" && b.judge != b.writer && b.judged <= q.asOf
    requires b.judged <= b.live && b.review >= b.live + 28
    requires b.comparison.NoComparison? || SoundComparison(b.comparison, b.judged)
    ensures Acceptable(q, b)
  {
    if b.comparison.Compares? {
      forall i | 0 <= i < |b.comparison.rivals| ensures ReadFairly(b.comparison.rivals[i], b) {
        assert b.comparison.rivals[i] in b.comparison.rivals;
      }
    }
    forall i | 0 <= i < |b.capabilities| ensures Shown(b.capabilities[i], b) {
      assert b.capabilities[i] in b.capabilities;
    }
  }
}
