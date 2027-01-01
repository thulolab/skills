include "../../specifications/product-brief/Policy.dfy"

module BriefProperties {
  import opened BriefPolicy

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
    requires Acceptable(q, b) && b.isNew
    ensures exists d :: d in q.decisions && d.creates && d.page == b.page && b.query in d.phrases && d.country == b.country && d.language == b.language && d.on <= b.judged
  {
    assert Holds(NewPageDecided, q, b);
    var i :| 0 <= i < |q.decisions| && Allows(q.decisions[i], b);
    assert q.decisions[i] in q.decisions;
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

  lemma BRF06_ASoundBriefIsAccepted(q: Request, b: Brief)
    requires Holds(FieldsFilled, q, b) && |b.capabilities| > 0 && forall c :: c in b.capabilities ==> c.claim != "" && c.evidence != "" && c.seen <= b.judged && c.released <= b.live
    requires !b.isNew && b.useful && b.judge != "" && b.writer != "" && b.judge != b.writer && b.judged <= q.asOf
    requires b.judged <= b.live && b.review >= b.live + 28
    ensures Acceptable(q, b)
  {
    forall i | 0 <= i < |b.capabilities| ensures Shown(b.capabilities[i], b) {
      assert b.capabilities[i] in b.capabilities;
    }
  }
}
