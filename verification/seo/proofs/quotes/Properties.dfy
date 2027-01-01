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

  lemma QTE01_NoUseInsideTheLimitsCostsMoreThanTheYes(q: Quote, asOf: int, requests: int, rows: int)
    requires Acceptable(q, asOf)
    requires 0 <= requests <= q.scope.requests && 0 <= rows <= q.scope.rows
    ensures q.approval.Approval? && Cost(requests, rows, q.price) <= q.total <= q.approval.total
  {
    assert Holds(PriceSound, q, asOf) && Holds(TotalAdds, q, asOf) && Holds(Approved, q, asOf) && Holds(TotalCovered, q, asOf);
    var s, p := q.scope, q.price;
    Scaled(requests, s.requests, p.perRequest);
    Scaled(requests, s.requests, rows);
    Scaled(rows, s.rows, s.requests);
    Scaled(requests * rows, s.requests * s.rows, p.perRow);
  }

  lemma QTE02_NoYesNoPaidLookup(q: Quote, asOf: int)
    requires q.approval.NoApproval? || q.approval.person == ""
    ensures !Acceptable(q, asOf)
  {
    assert !Holds(Approved, q, asOf);
  }

  lemma QTE03_TheYesCoversTheWholeScope(q: Quote, asOf: int, target: string)
    requires Acceptable(q, asOf) && target in q.scope.targets
    ensures q.approval.Approval? && target in q.approval.scope.targets
    ensures q.scope.provider == q.approval.scope.provider && q.scope.lookup == q.approval.scope.lookup
    ensures q.scope.country == q.approval.scope.country && q.scope.language == q.approval.scope.language
    ensures q.scope.requests <= q.approval.scope.requests && q.scope.rows <= q.approval.scope.rows
  {
    assert Holds(Approved, q, asOf) && Holds(ScopeCovered, q, asOf);
  }

  lemma QTE04_TheYesCameAfterAFreshPrice(q: Quote, asOf: int)
    requires Acceptable(q, asOf)
    ensures q.approval.Approval? && q.price.read <= q.approval.on <= asOf <= q.approval.on + 30 && q.approval.on <= q.price.read + 30
  {
    assert Holds(Approved, q, asOf) && Holds(ApprovalCurrent, q, asOf);
  }

  lemma QTE05_TheScopeIsNamedAndBounded(q: Quote, asOf: int)
    requires Acceptable(q, asOf)
    ensures q.scope.targets != [] && "" !in q.scope.targets && q.scope.provider != "" && q.scope.lookup != ""
    ensures q.scope.country != "" && q.scope.language != ""
    ensures q.scope.requests >= 1 && q.scope.rows >= 1 && q.price.currency == "USD" && q.total >= 1
  {
    assert Holds(ScopeNamed, q, asOf) && Holds(LimitsSet, q, asOf) && Holds(PriceSound, q, asOf) && Holds(TotalAdds, q, asOf);
    var s, p := q.scope, q.price;
    assert s.requests * s.rows >= 1;
    assert s.requests * p.perRequest >= p.perRequest;
    assert s.requests * s.rows * p.perRow >= p.perRow;
  }

  lemma QTE06_AnExactYesIsAccepted(s: Scope, p: Price, person: string, on: int, asOf: int)
    requires s.provider != "" && s.lookup != "" && s.country != "" && s.language != "" && s.targets != [] && "" !in s.targets
    requires s.requests >= 1 && s.rows >= 1 && person != ""
    requires p.currency == "USD" && p.perRequest >= 0 && p.perRow >= 0 && p.perRequest + p.perRow > 0
    requires p.read <= on <= p.read + 30 && on <= asOf <= on + 30
    ensures Acceptable(Quote(s, p, Cost(s.requests, s.rows, p), Approval(person, on, "USD", Cost(s.requests, s.rows, p), s)), asOf)
  {
  }
}
