include "Policy.dfy"

module QuoteChecker {
  import opened QuotePolicy

  datatype Verdict = Accepted | Rejected(rule: Rule)

  const Order: seq<Rule> := [ScopeNamed, LimitsSet, PriceSound, TotalAdds, Approved, TotalCovered, ScopeCovered, ApprovalCurrent]

  method Check(q: Quote, asOf: int) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, asOf)
    ensures v.Rejected? ==> !Holds(v.rule, q, asOf)
  {
    for i := 0 to |Order|
      invariant forall k :: 0 <= k < i ==> Holds(Order[k], q, asOf)
    {
      if !Holds(Order[i], q, asOf) {
        return Rejected(Order[i]);
      }
    }
    forall rule: Rule ensures Holds(rule, q, asOf) {
      assert Order[0] == ScopeNamed && Order[1] == LimitsSet && Order[2] == PriceSound && Order[3] == TotalAdds;
      assert Order[4] == Approved && Order[5] == TotalCovered && Order[6] == ScopeCovered && Order[7] == ApprovalCurrent;
    }
    return Accepted;
  }
}
