include "../../specifications/keyword-decisions/Policy.dfy"

module KeywordLookupProperties {
  import opened KeywordEvidence
  import opened KeywordRecord
  import opened KeywordLookups
  import opened KeywordPolicy
  import Quotes = QuotePolicy

  ghost predicate PaidByAYes(q: Request, c: Cost, market: Market, on: int, rows: int, target: string)
  {
    c.quote.Some? && 0 <= c.quote.value < |q.quotes| && var t := q.quotes[c.quote.value];
      t.approval.Approval? && t.approval.on <= q.asOf && Quotes.Acceptable(t, t.approval.on) && t.approval.on <= on <= t.approval.on + 30
      && c.provider == t.approval.scope.provider && c.lookup == t.approval.scope.lookup
      && t.scope.country == market.country && t.scope.language == market.language && rows <= t.approval.scope.requests * t.scope.rows
      && (target != "" ==> target in t.approval.scope.targets)
  }

  lemma KEY09_ACostIsPaidByAYes(q: Request, e: Record, c: Cost, market: Market, on: int, rows: int, target: string)
    requires Acceptable(q, e) && CostHeld(q, c, market, on, rows, target) && c.charged != Some(0)
    ensures PaidByAYes(q, c, market, on, rows, target)
  {
    assert Holds(LookupCovered, q, e);
    var t := q.quotes[c.quote.value];
    assert Quotes.Acceptable(t, JudgedOn(t, q.asOf));
    assert Quotes.Holds(Quotes.ApprovalCurrent, t, JudgedOn(t, q.asOf)) && Quotes.Holds(Quotes.ScopeCovered, t, JudgedOn(t, q.asOf));
    assert Quotes.Holds(Quotes.LimitsSet, t, JudgedOn(t, q.asOf));
    Scales(t.scope.requests, t.approval.scope.requests, t.scope.rows);
  }

  lemma Scales(few: int, many: int, each: int)
    requires few <= many && each >= 0
    ensures few * each <= many * each
  {
    Grows(many - few, each);
    assert (many - few) * each == many * each - few * each;
  }

  lemma KEY09_APaidLookupHadAYes(q: Request, e: Record, s: int)
    requires Acceptable(q, e) && 0 <= s < |q.sources| && q.sources[s].cost.charged != Some(0)
    ensures var one := q.sources[s]; PaidByAYes(q, one.cost, one.market, one.on, one.rows, if one.kind == Rival then one.site else "")
  {
    var one := q.sources[s];
    assert Holds(LookupCovered, q, e);
    assert LookupHeld(q, one);
    KEY09_ACostIsPaidByAYes(q, e, one.cost, one.market, one.on, one.rows, if one.kind == Rival then one.site else "");
  }

  lemma KEY09_ABoughtResultsPageHadAYes(q: Request, e: Record, r: int)
    requires Acceptable(q, e) && 0 <= r < |q.results| && q.results[r].cost.charged != Some(0)
    ensures var one := q.results[r]; PaidByAYes(q, one.cost, one.market, one.on, |one.sites|, one.target)
  {
    var one := q.results[r];
    assert Holds(LookupCovered, q, e);
    assert PageHeld(q, one);
    KEY09_ACostIsPaidByAYes(q, e, one.cost, one.market, one.on, |one.sites|, one.target);
  }

  lemma KEY09_AYesStaysGoodForTheLookupItPaid(t: Quotes.Quote, asOf: int, later: int)
    requires t.approval.Approval? && t.approval.on <= asOf <= later
    ensures JudgedOn(t, asOf) == JudgedOn(t, later) == t.approval.on
  {
  }

  lemma KEY09_AllBillsStayInsideTheYes(q: Request, e: Record, k: int)
    requires Acceptable(q, e) && 0 <= k < |q.quotes|
    ensures q.quotes[k].approval.Approval? && Spent(q, |Costs(q)|, k) <= q.quotes[k].approval.total
  {
    assert Holds(LookupCovered, q, e) && Holds(LookupWithinYes, q, e);
    assert Quotes.Holds(Quotes.Approved, q.quotes[k], JudgedOn(q.quotes[k], q.asOf));
  }

  lemma KEY09_AnUnknownBillCountsInFull(q: Request, c: Cost, k: int)
    requires 0 <= k < |q.quotes| && q.quotes[k].approval.Approval? && c.quote == Some(k) && c.charged.Nothing?
    ensures Bill(q, c, k) == q.quotes[k].total
  {
  }

  lemma CostIsNeverNegative(t: Quotes.Quote, asOf: int)
    requires Quotes.Acceptable(t, asOf)
    ensures t.total >= 0
  {
    assert Quotes.Holds(Quotes.LimitsSet, t, asOf) && Quotes.Holds(Quotes.PriceSound, t, asOf) && Quotes.Holds(Quotes.TotalAdds, t, asOf);
    Grows(t.scope.requests, t.price.perRequest);
    Grows(t.scope.requests, t.scope.rows);
    Grows(t.scope.requests * t.scope.rows, t.price.perRow);
  }

  lemma Grows(a: int, b: int)
    requires a >= 0 && b >= 0
    ensures a * b >= 0
  {
  }

  lemma EveryCostIsHeld(q: Request, e: Record, i: int)
    requires Acceptable(q, e) && 0 <= i < |Costs(q)|
    ensures exists market, on, rows, target :: CostHeld(q, Costs(q)[i], market, on, rows, target)
  {
    assert Holds(LookupCovered, q, e);
    if i < |q.sources| {
      var s := q.sources[i];
      assert LookupHeld(q, s) && CostHeld(q, Costs(q)[i], s.market, s.on, s.rows, if s.kind == Rival then s.site else "");
    } else {
      var r := q.results[i - |q.sources|];
      assert PageHeld(q, r) && CostHeld(q, Costs(q)[i], r.market, r.on, |r.sites|, r.target);
    }
  }

  lemma SpentHoldsEachBill(q: Request, e: Record, n: nat, k: int, i: int, j: int)
    requires Acceptable(q, e) && n <= |Costs(q)| && 0 <= k < |q.quotes|
    ensures Spent(q, n, k) >= 0
    ensures 0 <= i < n ==> Spent(q, n, k) >= Bill(q, Costs(q)[i], k)
    ensures 0 <= i < j < n ==> Spent(q, n, k) >= Bill(q, Costs(q)[i], k) + Bill(q, Costs(q)[j], k)
  {
    if n > 0 {
      SpentHoldsEachBill(q, e, n - 1, k, i, j);
      var c := Costs(q)[n - 1];
      EveryCostIsHeld(q, e, n - 1);
      var market, on, rows, target :| CostHeld(q, c, market, on, rows, target);
      assert Holds(LookupCovered, q, e);
      if c.quote.Some? { CostIsNeverNegative(q.quotes[c.quote.value], JudgedOn(q.quotes[c.quote.value], q.asOf)); }
    }
  }

  lemma KEY09_ACopiedYesPaysOnce(q: Request, e: Record, i: int, j: int)
    requires Acceptable(q, e) && 0 <= i < j < |Costs(q)|
    requires var a, b := Costs(q)[i], Costs(q)[j];
      a.charged.Some? && b.charged.Some? && a.quote.Some? && b.quote.Some? && 0 <= a.quote.value < |q.quotes| && 0 <= b.quote.value < |q.quotes|
      && q.quotes[a.quote.value].approval == q.quotes[b.quote.value].approval
    ensures var a, b := Costs(q)[i], Costs(q)[j];
      q.quotes[a.quote.value].approval.Approval? && a.charged.value + b.charged.value <= q.quotes[a.quote.value].approval.total
  {
    var k := Costs(q)[i].quote.value;
    KEY09_AllBillsStayInsideTheYes(q, e, k);
    SpentHoldsEachBill(q, e, |Costs(q)|, k, i, j);
  }

  lemma KEY09_ABoughtResultsPageCountsOnTheYes(q: Request, e: Record, r: int, k: int)
    requires Acceptable(q, e) && 0 <= r < |q.results| && 0 <= k < |q.quotes| && q.results[r].cost.quote == Some(k) && q.results[r].cost.charged.Some?
    ensures q.quotes[k].approval.Approval? && q.results[r].cost.charged.value <= q.quotes[k].approval.total
  {
    KEY09_AllBillsStayInsideTheYes(q, e, k);
    SpentHoldsEachBill(q, e, |Costs(q)|, k, |q.sources| + r, |Costs(q)|);
    assert Costs(q)[|q.sources| + r] == q.results[r].cost;
  }
}
