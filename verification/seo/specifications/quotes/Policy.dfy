module QuotePolicy {
  datatype Scope = Scope(provider: string, lookup: string, targets: seq<string>, country: string, language: string, requests: int, rows: int)

  datatype Price = Price(currency: string, perRequest: int, perRow: int, read: int)

  datatype Approval = NoApproval | Approval(person: string, on: int, currency: string, total: int, scope: Scope)

  datatype Quote = Quote(scope: Scope, price: Price, total: int, approval: Approval)

  datatype Rule = ScopeNamed | LimitsSet | PriceSound | TotalAdds | Approved | TotalCovered | ScopeCovered | ApprovalCurrent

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

  predicate Holds(rule: Rule, q: Quote, asOf: int)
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
  }

  ghost predicate Acceptable(q: Quote, asOf: int)
  {
    forall rule: Rule :: Holds(rule, q, asOf)
  }
}
