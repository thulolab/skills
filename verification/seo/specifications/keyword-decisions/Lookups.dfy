include "Evidence.dfy"

module KeywordLookups {
  import Quotes = QuotePolicy
  import opened KeywordEvidence

  function JudgedOn(t: Quotes.Quote, asOf: int): int
  {
    if t.approval.Approval? && t.approval.on < asOf then t.approval.on else asOf
  }

  predicate CostHeld(q: Request, c: Cost, market: Market, on: int, rows: int, target: string)
  {
    match c.quote
    case Nothing => c.charged == Some(0)
    case Some(k) =>
      0 <= k < |q.quotes| && (c.charged.Some? ==> c.charged.value >= 0)
      && var t := q.quotes[k];
      Quotes.YesCurrent(t.approval, on)
      && t.scope.provider == c.provider && t.scope.lookup == c.lookup
      && t.scope.country == market.country && t.scope.language == market.language
      && rows <= t.scope.requests * t.scope.rows
      && (target != "" ==> target in t.scope.targets)
  }

  predicate LookupHeld(q: Request, s: Source)
  {
    CostHeld(q, s.cost, s.market, s.on, s.rows, if s.kind == Rival then s.site else "")
  }

  predicate PageHeld(q: Request, r: Results)
  {
    CostHeld(q, r.cost, r.market, r.on, |r.sites|, r.target)
  }

  function Costs(q: Request): seq<Cost>
  {
    seq(|q.sources|, i requires 0 <= i < |q.sources| => q.sources[i].cost) + seq(|q.results|, i requires 0 <= i < |q.results| => q.results[i].cost)
  }

  predicate SameYes(a: Quotes.Approval, b: Quotes.Approval)
  {
    a.Approval? && b.Approval? && a.person == b.person && a.on == b.on && a.currency == b.currency && a.total == b.total
    && Quotes.Covers(a.scope, b.scope) && Quotes.Covers(b.scope, a.scope)
  }

  function Bill(q: Request, c: Cost, k: int): int
    requires 0 <= k < |q.quotes|
  {
    if c.quote.Some? && 0 <= c.quote.value < |q.quotes| && SameYes(q.quotes[c.quote.value].approval, q.quotes[k].approval)
    then (if c.charged.Some? then c.charged.value else q.quotes[c.quote.value].total)
    else 0
  }

  ghost function Spent(q: Request, n: nat, k: int): int
    requires n <= |Costs(q)| && 0 <= k < |q.quotes|
  {
    if n == 0 then 0 else Spent(q, n - 1, k) + Bill(q, Costs(q)[n - 1], k)
  }
}
