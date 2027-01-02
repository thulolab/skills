include "../opportunities/Policy.dfy"

module ExperimentPolicy {
  import List = OpportunityPolicy

  const Measure: string := "clicks and CTR on the same queries"

  datatype Request = Request(source: List.Request, listed: List.Report)

  datatype Record = Record(url: string, metric: string, baselineStart: int, baselineEnd: int, start: int, review: int)

  datatype Rule = ListHolds | Eligible | BaselineKept | BaselineFirst | BaselineRecent | ReviewDue | MeasureNamed

  ghost predicate Holds(rule: Rule, q: Request, e: Record)
  {
    match rule
    case ListHolds =>
      List.Acceptable(q.source, q.listed)
    case Eligible =>
      exists i :: 0 <= i < |q.listed.entries| && q.listed.entries[i].page.url == e.url && q.listed.entries[i].action == List.ReviewTitle
    case BaselineKept =>
      e.baselineStart == q.listed.start && e.baselineEnd == q.listed.end
    case BaselineFirst =>
      q.listed.end < e.start
    case BaselineRecent =>
      e.start - q.listed.end <= 10
    case ReviewDue =>
      e.review >= e.start + 28
    case MeasureNamed =>
      e.metric == Measure
  }

  ghost predicate Acceptable(q: Request, e: Record)
  {
    forall rule: Rule :: Holds(rule, q, e)
  }
}
