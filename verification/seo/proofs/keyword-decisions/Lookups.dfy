include "../../specifications/keyword-decisions/Policy.dfy"
include "../quotes/Properties.dfy"

module KeywordLookupProperties {
  import opened KeywordEvidence
  import opened KeywordRecord
  import opened KeywordLookups
  import opened KeywordPolicy
  import Quotes = QuotePolicy
  import QuoteProperties

  ghost predicate PaidByAYes(q: Request, c: Cost, market: Market, on: int, rows: int, target: string)
  {
    c.quote.Some? && 0 <= c.quote.value < |q.quotes| && var t := q.quotes[c.quote.value];
      t.approval.Approval? && t.approval.on <= q.asOf && Quotes.Acceptable(t, t.approval.on, []) && t.approval.on <= on <= t.approval.on + 30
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
    assert Quotes.Acceptable(t, JudgedOn(t, q.asOf), []);
    assert Quotes.Holds(Quotes.ApprovalCurrent, t, JudgedOn(t, q.asOf), []) && Quotes.Holds(Quotes.ScopeCovered, t, JudgedOn(t, q.asOf), []);
    assert Quotes.Holds(Quotes.LimitsSet, t, JudgedOn(t, q.asOf), []);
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

  lemma Grows(a: int, b: int)
    requires a >= 0 && b >= 0
    ensures a * b >= 0
  {
  }

  lemma KEY09_AllBillsStayInsideTheYes(q: Request, e: Record, k: int)
    requires Acceptable(q, e) && 0 <= k < |q.quotes|
    ensures q.quotes[k].approval.Approval? && Quotes.Spent(AllPaid(q), q.quotes[k].approval) <= q.quotes[k].approval.total
  {
    assert Holds(LookupCovered, q, e) && Holds(LookupWithinYes, q, e);
    assert Quotes.Holds(Quotes.Approved, q.quotes[k], JudgedOn(q.quotes[k], q.asOf), []);
  }

  lemma KEY09_AnUnknownBillCountsInFull(q: Request, c: Cost, k: int)
    requires 0 <= k < |q.quotes| && c.quote == Some(k) && c.charged.Nothing?
    ensures PaidFor(q, c) == Quotes.Paid(q.quotes[k].approval, q.quotes[k].total)
  {
  }

  lemma KEY09_ACopiedYesPaysOnce(q: Request, e: Record, i: int, j: int, k: int)
    requires Acceptable(q, e) && 0 <= i < j < |AllPaid(q)| && 0 <= k < |q.quotes|
    requires Quotes.SameYes(AllPaid(q)[i].yes, q.quotes[k].approval) && Quotes.SameYes(AllPaid(q)[j].yes, q.quotes[k].approval)
    ensures q.quotes[k].approval.Approval? && AllPaid(q)[i].amount + AllPaid(q)[j].amount <= q.quotes[k].approval.total
  {
    KEY09_AllBillsStayInsideTheYes(q, e, k);
    QuoteProperties.SpentHoldsEach(AllPaid(q), q.quotes[k].approval, i, j);
  }

  lemma KEY09_ABoughtResultsPageCountsOnTheYes(q: Request, e: Record, r: int, k: int)
    requires Acceptable(q, e) && 0 <= r < |q.results| && 0 <= k < |q.quotes| && q.results[r].cost.quote == Some(k) && q.results[r].cost.charged.Some?
    ensures q.quotes[k].approval.Approval? && q.results[r].cost.charged.value <= q.quotes[k].approval.total
  {
    KEY09_AllBillsStayInsideTheYes(q, e, k);
    var i := |q.sources| + r;
    assert Costs(q)[i] == q.results[r].cost;
    assert AllPaid(q)[i] == PaidFor(q, q.results[r].cost);
    QuoteProperties.SpentHoldsEach(AllPaid(q), q.quotes[k].approval, i, i);
  }

  lemma KEY09_ABillInAnotherRecordCounts(q: Request, e: Record, s: int, b: int, k: int)
    requires Acceptable(q, e) && 0 <= s < |q.sources| && 0 <= b < |q.elsewhere| && 0 <= k < |q.quotes|
    requires q.sources[s].cost.quote == Some(k) && q.sources[s].cost.charged.Some? && Quotes.SameYes(q.elsewhere[b].yes, q.quotes[k].approval)
    ensures q.sources[s].cost.charged.value + q.elsewhere[b].amount <= q.quotes[k].approval.total
  {
    var i, j := s, |Costs(q)| + b;
    assert Costs(q)[i] == q.sources[s].cost;
    assert AllPaid(q)[i] == PaidFor(q, q.sources[s].cost) && AllPaid(q)[j] == q.elsewhere[b];
    KEY09_ACopiedYesPaysOnce(q, e, i, j, k);
  }
}
