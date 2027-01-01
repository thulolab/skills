module QuotePolicy {
  datatype Scope = Scope(provider: string, lookup: string, targets: seq<string>, country: string, language: string, requests: int, rows: int)

  datatype Price = Price(currency: string, perRequest: int, perRow: int, read: int)

  datatype Approval = NoApproval | Approval(person: string, on: int, currency: string, total: int, scope: Scope)

  datatype Quote = Quote(scope: Scope, price: Price, total: int, approval: Approval)

  datatype Rule = ScopeNamed | LimitsSet | PriceSound | TotalAdds | Approved | TotalCovered | ScopeCovered | ApprovalCurrent | YesUnspent

  datatype Paid = Paid(yes: Approval, amount: int)

  datatype Use = Use(bill: Paid, on: int)

  datatype Moment = Issue(today: int) | Again

  function Cost(requests: int, rows: int, p: Price): int
  {
    requests * p.perRequest + requests * rows * p.perRow
  }

  predicate Covers(wide: Scope, asked: Scope)
  {
    wide.provider == asked.provider && wide.lookup == asked.lookup
    && wide.country == asked.country && wide.language == asked.language
    && asked.requests <= wide.requests
    && asked.rows <= wide.rows
    && forall i :: 0 <= i < |asked.targets| ==> asked.targets[i] in wide.targets
  }

  predicate YesCurrent(yes: Approval, day: int)
  {
    yes.Approval? && yes.on <= day <= yes.on + 30
  }

  predicate SameYes(a: Approval, b: Approval)
  {
    a.Approval? && b.Approval? && a.person == b.person && a.on == b.on && a.currency == b.currency && a.total == b.total
    && Covers(a.scope, b.scope) && Covers(b.scope, a.scope)
  }

  function Share(one: Paid, yes: Approval): int
  {
    if SameYes(one.yes, yes) && one.amount > 0 then one.amount else 0
  }

  function Spent(paid: seq<Paid>, yes: Approval): int
  {
    if |paid| == 0 then 0 else Spent(paid[..|paid| - 1], yes) + Share(paid[|paid| - 1], yes)
  } by method {
    var total := 0;
    for i := 0 to |paid|
      invariant total == Spent(paid[..i], yes)
    {
      assert paid[..i + 1][..i] == paid[..i];
      total := total + Share(paid[i], yes);
    }
    assert paid[..|paid|] == paid;
    return total;
  }

  predicate Holds(rule: Rule, q: Quote, asOf: int, paid: seq<Paid>)
  {
    match rule
    case ScopeNamed =>
      q.scope.provider != "" && q.scope.lookup != "" && q.scope.country != "" && q.scope.language != "" && |q.scope.targets| > 0
      && forall i :: 0 <= i < |q.scope.targets| ==> q.scope.targets[i] != ""
    case LimitsSet =>
      q.scope.requests >= 1 && q.scope.rows >= 1
    case PriceSound =>
      q.price.currency == "USD" && q.price.perRequest >= 0 && q.price.perRow >= 0 && q.price.perRequest + q.price.perRow > 0
    case TotalAdds =>
      q.total == Cost(q.scope.requests, q.scope.rows, q.price)
    case Approved =>
      q.approval.Approval? && q.approval.person != ""
    case TotalCovered =>
      q.approval.Approval? ==> q.approval.currency == q.price.currency && q.total <= q.approval.total
    case ScopeCovered =>
      q.approval.Approval? ==> Covers(q.approval.scope, q.scope)
    case ApprovalCurrent =>
      q.approval.Approval? ==> q.price.read <= q.approval.on && q.approval.on - q.price.read <= 30 && YesCurrent(q.approval, asOf)
    case YesUnspent =>
      q.approval.Approval? && Spent(paid, q.approval) > 0 ==> q.total + Spent(paid, q.approval) <= q.approval.total
  }

  ghost predicate Acceptable(q: Quote, asOf: int, paid: seq<Paid>)
  {
    forall rule: Rule :: Holds(rule, q, asOf, paid)
  }

  predicate Counts(use: Use, asOf: int, at: Moment)
  {
    at.Issue? || use.on < asOf
  }

  function Counted(uses: seq<Use>, asOf: int, at: Moment): seq<Paid>
  {
    if |uses| == 0 then [] else Counted(uses[..|uses| - 1], asOf, at) + if Counts(uses[|uses| - 1], asOf, at) then [uses[|uses| - 1].bill] else []
  } by method {
    var bills := [];
    for i := 0 to |uses|
      invariant bills == Counted(uses[..i], asOf, at)
    {
      assert uses[..i + 1][..i] == uses[..i];
      bills := bills + if Counts(uses[i], asOf, at) then [uses[i].bill] else [];
    }
    assert uses[..|uses|] == uses;
    return bills;
  }

  ghost predicate Passes(q: Quote, asOf: int, at: Moment, uses: seq<Use>)
  {
    Acceptable(q, asOf, Counted(uses, asOf, at)) && (at.Issue? ==> Acceptable(q, at.today, Counted(uses, asOf, at)))
  }
}
