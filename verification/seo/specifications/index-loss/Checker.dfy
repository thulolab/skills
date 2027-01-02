include "Policy.dfy"

module IndexLossChecker {
  import opened IndexLossReadings
  import opened IndexLossAnswers
  import opened IndexLossPolicy

  datatype Answer = Accepted | Rejected(rule: Rule)

  method Check(q: Request, r: Report) returns (a: Answer)
    ensures a.Accepted? <==> Acceptable(q, r)
    ensures a.Rejected? ==> !Holds(a.rule, q, r)
  {
    var rules := [ReadingsFit, PlanRule, DatesRule, CoverageRule, SampleRule, TrafficRule, VerdictRule, PagesRule, CauseRule];
    var k := 0;
    while k < |rules|
      invariant 0 <= k <= |rules|
      invariant forall i :: 0 <= i < k ==> Holds(rules[i], q, r)
    {
      if !Holds(rules[k], q, r) {
        return Rejected(rules[k]);
      }
      k := k + 1;
    }
    forall rule: Rule ensures Holds(rule, q, r) {
      match rule
      case ReadingsFit => assert rules[0] == ReadingsFit;
      case PlanRule => assert rules[1] == PlanRule;
      case DatesRule => assert rules[2] == DatesRule;
      case CoverageRule => assert rules[3] == CoverageRule;
      case SampleRule => assert rules[4] == SampleRule;
      case TrafficRule => assert rules[5] == TrafficRule;
      case VerdictRule => assert rules[6] == VerdictRule;
      case PagesRule => assert rules[7] == PagesRule;
      case CauseRule => assert rules[8] == CauseRule;
    }
    return Accepted;
  }

  method Draft(q: Request) returns (a: Answer, r: Report)
    ensures a.Accepted? <==> Acceptable(q, r)
    ensures a.Accepted? <==> Valid(q) && PlanFits(q)
  {
    r := Decide(q);
    a := Check(q, r);
    assert Holds(ReadingsFit, q, r) == Valid(q);
    assert Holds(PlanRule, q, r) == PlanFits(q);
  }
}
