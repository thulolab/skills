include "Policy.dfy"

module QuoteChecker {
  import opened QuotePolicy

  datatype Verdict = Accepted | Rejected(rule: Rule)

  const Order: seq<Rule> := [ScopeNamed, LimitsSet, PriceSound, TotalAdds, Approved, TotalCovered, ScopeCovered, ApprovalCurrent, YesUnspent]

  method Check(q: Quote, asOf: int, paid: seq<Paid>) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, asOf, paid)
    ensures v.Rejected? ==> !Holds(v.rule, q, asOf, paid)
  {
    for i := 0 to |Order|
      invariant forall k :: 0 <= k < i ==> Holds(Order[k], q, asOf, paid)
    {
      if !Holds(Order[i], q, asOf, paid) {
        return Rejected(Order[i]);
      }
    }
    forall rule: Rule ensures Holds(rule, q, asOf, paid) {
      assert Order[0] == ScopeNamed && Order[1] == LimitsSet && Order[2] == PriceSound && Order[3] == TotalAdds;
      assert Order[4] == Approved && Order[5] == TotalCovered && Order[6] == ScopeCovered && Order[7] == ApprovalCurrent && Order[8] == YesUnspent;
    }
    return Accepted;
  }

  method Judge(q: Quote, asOf: int, at: Moment, uses: seq<Use>) returns (v: Verdict, day: int)
    ensures v.Accepted? <==> Passes(q, asOf, at, uses)
    ensures v.Rejected? ==> !Holds(v.rule, q, day, Counted(uses, asOf, at))
  {
    var paid := Counted(uses, asOf, at);
    if at.Issue? {
      v := Check(q, at.today, paid);
      if v.Rejected? {
        return v, at.today;
      }
    }
    v := Check(q, asOf, paid);
    day := asOf;
  }
}
