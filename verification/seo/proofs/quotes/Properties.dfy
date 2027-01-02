include "../../specifications/quotes/Policy.dfy"

module QuoteProperties {
  import opened QuotePolicy

  lemma Scaled(few: int, many: int, each: int)
    requires few <= many && each >= 0
    ensures few * each <= many * each
  {
    assert (many - few) * each >= 0;
    assert many * each == few * each + (many - few) * each;
  }

  lemma QTE01_EveryRequestAndRowIsPaidFor(requests: int, rows: int, p: Price)
    ensures Cost(requests, rows + 1, p) == Cost(requests, rows, p) + requests * p.perRow
    ensures Cost(requests, 0, p) == requests * p.perRequest
  {
    assert requests * (rows + 1) * p.perRow == requests * rows * p.perRow + requests * p.perRow by {
      assert requests * (rows + 1) == requests * rows + requests;
    }
  }

  lemma QTE01_NoUseInsideTheLimitsCostsMoreThanTheYes(q: Quote, asOf: int, paid: seq<Paid>, requests: int, rows: int)
    requires Acceptable(q, asOf, paid)
    requires 0 <= requests <= q.scope.requests && 0 <= rows <= q.scope.rows
    ensures q.approval.Approval? && Cost(requests, rows, q.price) <= q.total <= q.approval.total && q.approval.currency == q.price.currency == "USD"
  {
    assert Holds(PriceSound, q, asOf, paid) && Holds(TotalAdds, q, asOf, paid) && Holds(Approved, q, asOf, paid) && Holds(TotalCovered, q, asOf, paid);
    var s, p := q.scope, q.price;
    Scaled(requests, s.requests, p.perRequest);
    Scaled(requests, s.requests, rows);
    Scaled(rows, s.rows, s.requests);
    Scaled(requests * rows, s.requests * s.rows, p.perRow);
  }

  lemma QTE02_NoYesNoPaidLookup(q: Quote, asOf: int, paid: seq<Paid>)
    requires q.approval.NoApproval? || q.approval.person == ""
    ensures !Acceptable(q, asOf, paid)
  {
    assert !Holds(Approved, q, asOf, paid);
  }

  lemma QTE03_TheYesCoversTheWholeScope(q: Quote, asOf: int, paid: seq<Paid>, target: string)
    requires Acceptable(q, asOf, paid) && target in q.scope.targets
    ensures q.approval.Approval? && target in q.approval.scope.targets
    ensures q.scope.provider == q.approval.scope.provider && q.scope.lookup == q.approval.scope.lookup
    ensures q.scope.country == q.approval.scope.country && q.scope.language == q.approval.scope.language
    ensures q.scope.requests <= q.approval.scope.requests && q.scope.rows <= q.approval.scope.rows
  {
    assert Holds(Approved, q, asOf, paid) && Holds(ScopeCovered, q, asOf, paid);
  }

  lemma QTE04_TheYesCameAfterAFreshPrice(q: Quote, asOf: int, paid: seq<Paid>)
    requires Acceptable(q, asOf, paid)
    ensures q.approval.Approval? && q.price.read <= q.approval.on <= asOf <= q.approval.on + 30 && q.approval.on <= q.price.read + 30
  {
    assert Holds(Approved, q, asOf, paid) && Holds(ApprovalCurrent, q, asOf, paid);
  }

  lemma QTE05_TheScopeIsNamedAndBounded(q: Quote, asOf: int, paid: seq<Paid>)
    requires Acceptable(q, asOf, paid)
    ensures q.scope.targets != [] && "" !in q.scope.targets && q.scope.provider != "" && q.scope.lookup != ""
    ensures q.scope.country != "" && q.scope.language != ""
    ensures q.scope.requests >= 1 && q.scope.rows >= 1 && q.price.currency == "USD" && q.total >= 1
  {
    assert Holds(ScopeNamed, q, asOf, paid) && Holds(LimitsSet, q, asOf, paid) && Holds(PriceSound, q, asOf, paid) && Holds(TotalAdds, q, asOf, paid);
    var s, p := q.scope, q.price;
    assert s.requests * s.rows >= 1;
    assert s.requests * p.perRequest >= p.perRequest;
    assert s.requests * s.rows * p.perRow >= p.perRow;
  }

  lemma SpentHoldsEach(paid: seq<Paid>, yes: Approval, i: int, j: int)
    ensures Spent(paid, yes) >= 0
    ensures 0 <= i < |paid| ==> Spent(paid, yes) >= Share(paid[i], yes)
    ensures 0 <= i < j < |paid| ==> Spent(paid, yes) >= Share(paid[i], yes) + Share(paid[j], yes)
  {
    if |paid| > 0 { SpentHoldsEach(paid[..|paid| - 1], yes, i, j); }
  }

  lemma QTE07_ASpentYesDoesNotPayAgain(q: Quote, asOf: int, paid: seq<Paid>, i: int)
    requires Acceptable(q, asOf, paid) && 0 <= i < |paid| && SameYes(paid[i].yes, q.approval)
    ensures q.approval.Approval? && q.total + paid[i].amount <= q.approval.total
    ensures paid[i].amount > 0 ==> q.total + Spent(paid, q.approval) <= q.approval.total
  {
    assert Holds(Approved, q, asOf, paid) && Holds(TotalCovered, q, asOf, paid) && Holds(YesUnspent, q, asOf, paid);
    SpentHoldsEach(paid, q.approval, i, i);
  }

  lemma QTE07_EveryBillOnAYesAddsUp(paid: seq<Paid>, one: Paid, yes: Approval)
    ensures Spent([], yes) == 0
    ensures Spent(paid + [one], yes) == Spent(paid, yes) + if SameYes(one.yes, yes) && one.amount > 0 then one.amount else 0
  {
    assert (paid + [one])[..|paid|] == paid;
  }

  lemma QTE07_AYesIsKnownByWhatItSays(a: Approval)
    requires a.Approval?
    ensures SameYes(a, a)
  {
  }

  lemma QTE06_AnExactYesIsAccepted(s: Scope, p: Price, person: string, on: int, asOf: int)
    requires s.provider != "" && s.lookup != "" && s.country != "" && s.language != "" && s.targets != [] && "" !in s.targets
    requires s.requests >= 1 && s.rows >= 1 && person != ""
    requires p.currency == "USD" && p.perRequest >= 0 && p.perRow >= 0 && p.perRequest + p.perRow > 0
    requires p.read <= on <= p.read + 30 && on <= asOf <= on + 30
    ensures Acceptable(Quote(s, p, Cost(s.requests, s.rows, p), Approval(person, on, "USD", Cost(s.requests, s.rows, p), s)), asOf, [])
  {
  }

  lemma CountedHoldsEach(uses: seq<Use>, asOf: int, at: Moment, i: int) returns (k: int)
    requires 0 <= i < |uses| && Counts(uses[i], asOf, at)
    ensures 0 <= k < |Counted(uses, asOf, at)| && Counted(uses, asOf, at)[k] == uses[i].bill
  {
    var last := |uses| - 1;
    if i == last {
      k := |Counted(uses[..last], asOf, at)|;
    } else {
      assert uses[..last][i] == uses[i];
      k := CountedHoldsEach(uses[..last], asOf, at, i);
    }
  }

  lemma QTE08_TheYesIsGoodOnTheDayOfIssue(q: Quote, asOf: int, today: int, uses: seq<Use>)
    requires Passes(q, asOf, Issue(today), uses)
    ensures q.approval.Approval? && q.approval.on <= today <= q.approval.on + 30
  {
    QTE04_TheYesCameAfterAFreshPrice(q, today, Counted(uses, asOf, Issue(today)));
  }

  lemma QTE08_EveryUseKnownAtTheIssueCounts(q: Quote, asOf: int, today: int, uses: seq<Use>, i: int)
    requires Passes(q, asOf, Issue(today), uses) && 0 <= i < |uses| && SameYes(uses[i].bill.yes, q.approval)
    ensures q.approval.Approval? && q.total + uses[i].bill.amount <= q.approval.total
  {
    var k := CountedHoldsEach(uses, asOf, Issue(today), i);
    QTE07_ASpentYesDoesNotPayAgain(q, asOf, Counted(uses, asOf, Issue(today)), k);
  }

  lemma CountedAtTheIssueIsAll(uses: seq<Use>, asOf: int, other: int, today: int)
    ensures Counted(uses, asOf, Issue(today)) == Counted(uses, other, Issue(today))
  {
  }

  lemma QTE08_AnOlderDayNeverHelps(q: Quote, asOf: int, today: int, uses: seq<Use>)
    requires Passes(q, asOf, Issue(today), uses)
    ensures Passes(q, today, Issue(today), uses)
  {
    CountedAtTheIssueIsAll(uses, asOf, today, today);
  }

  lemma CountedLater(uses: seq<Use>, more: seq<Use>, asOf: int)
    requires forall i :: 0 <= i < |more| ==> more[i].on >= asOf
    ensures Counted(uses + more, asOf, Again) == Counted(uses, asOf, Again)
  {
    if |more| == 0 {
      assert uses + more == uses;
    } else {
      assert (uses + more)[..|uses + more| - 1] == uses + more[..|more| - 1];
      CountedLater(uses, more[..|more| - 1], asOf);
    }
  }

  lemma QTE09_ALaterUseLeavesACertificateAlone(q: Quote, asOf: int, uses: seq<Use>, more: seq<Use>)
    requires Passes(q, asOf, Again, uses) && forall i :: 0 <= i < |more| ==> more[i].on >= asOf
    ensures Passes(q, asOf, Again, uses + more)
  {
    CountedLater(uses, more, asOf);
  }
}
