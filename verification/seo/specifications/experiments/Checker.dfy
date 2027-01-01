include "Policy.dfy"
include "../opportunities/Checker.dfy"

module ExperimentChecker {
  import opened ExperimentPolicy
  import ListChecker = OpportunityChecker

  datatype Verdict = Accepted | ListRejected(verdict: ListChecker.Verdict) | Rejected(rule: Rule)

  method Check(q: Request, e: Record) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, e)
    ensures v.ListRejected? ==> !Holds(ListHolds, q, e)
    ensures v.Rejected? ==> !Holds(v.rule, q, e)
  {
    var list := ListChecker.Check(q.source, q.listed);
    if !list.Accepted? {
      assert !Holds(ListHolds, q, e);
      return ListRejected(list);
    }
    if !(exists i :: 0 <= i < |q.listed.entries| && q.listed.entries[i].page.url == e.url && q.listed.entries[i].action == List.ReviewTitle) {
      assert !Holds(Eligible, q, e);
      return Rejected(Eligible);
    }
    if e.baselineStart != q.listed.start || e.baselineEnd != q.listed.end {
      assert !Holds(BaselineKept, q, e);
      return Rejected(BaselineKept);
    }
    if q.listed.end >= e.start {
      assert !Holds(BaselineFirst, q, e);
      return Rejected(BaselineFirst);
    }
    if e.start - q.listed.end > 10 {
      assert !Holds(BaselineRecent, q, e);
      return Rejected(BaselineRecent);
    }
    if e.review < e.start + 28 {
      assert !Holds(ReviewDue, q, e);
      return Rejected(ReviewDue);
    }
    if e.metric != Measure {
      assert !Holds(MeasureNamed, q, e);
      return Rejected(MeasureNamed);
    }
    forall rule: Rule ensures Holds(rule, q, e) {
      match rule
      case ListHolds =>
      case Eligible =>
      case BaselineKept =>
      case BaselineFirst =>
      case BaselineRecent =>
      case ReviewDue =>
      case MeasureNamed =>
    }
    return Accepted;
  }
}
