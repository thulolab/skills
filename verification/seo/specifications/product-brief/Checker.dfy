include "Policy.dfy"

module BriefChecker {
  import opened BriefPolicy

  datatype Verdict = Accepted | Rejected(rule: Rule)

  const Order: seq<Rule> := [FieldsFilled, OnTheSite, CapabilitiesShown, NewPageDecided, JudgedByAnother, ReviewDue, ComparisonFair]

  method Check(q: Request, b: Brief) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, b)
    ensures v.Rejected? ==> !Holds(v.rule, q, b)
  {
    for i := 0 to |Order|
      invariant forall k :: 0 <= k < i ==> Holds(Order[k], q, b)
    {
      if !Holds(Order[i], q, b) {
        return Rejected(Order[i]);
      }
    }
    forall rule: Rule ensures Holds(rule, q, b) {
      assert Order[0] == FieldsFilled && Order[1] == OnTheSite && Order[2] == CapabilitiesShown && Order[3] == NewPageDecided && Order[4] == JudgedByAnother && Order[5] == ReviewDue && Order[6] == ComparisonFair;
    }
    return Accepted;
  }
}
