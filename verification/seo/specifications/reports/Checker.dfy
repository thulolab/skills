include "Policy.dfy"

module ReportChecker {
  import opened ReportTypes
  import opened ReportRecord
  import opened ReportText
  import opened ReportFinding
  import opened ReportLayout
  import opened ReportPolicy

  datatype Verdict = Accepted | Refused(rule: Rule)

  const Order: seq<Rule> := [OwnSite, Named, Bound, Sound, Complete, Backed, Live, Timely, Voiced, ReadTwice, Followed]

  method Check(q: Request, told: seq<string>) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, told)
    ensures v.Refused? ==> !Holds(v.rule, q, told)
  {
    for i := 0 to |Order|
      invariant forall k :: 0 <= k < i ==> Holds(Order[k], q, told)
    {
      if !Holds(Order[i], q, told) {
        return Refused(Order[i]);
      }
    }
    forall rule: Rule ensures Holds(rule, q, told) {
      assert Order[0] == OwnSite && Order[1] == Named && Order[2] == Bound && Order[3] == Sound && Order[4] == Complete;
      assert Order[5] == Backed && Order[6] == Live && Order[7] == Timely && Order[8] == Voiced && Order[9] == ReadTwice && Order[10] == Followed;
    }
    return Accepted;
  }

  method Draft(q: Request) returns (v: Verdict, told: seq<string>)
    ensures told == Printed(Written(q))
    ensures v.Accepted? <==> Acceptable(q, told)
  {
    told := Printed(Written(q));
    v := Check(q, told);
  }
}
