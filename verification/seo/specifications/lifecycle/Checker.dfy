include "Policy.dfy"

module LifecycleChecker {
  import opened LifecycleTypes
  import opened LifecycleRecord
  import opened LifecyclePolicy

  datatype Outcome = Accepted | Rejected(rule: Rule)

  method Check(q: Record, r: Report) returns (o: Outcome)
    ensures o.Accepted? <==> Acceptable(q, r)
    ensures o.Rejected? ==> !Holds(o.rule, q, r)
  {
    if q.host != q.site { assert !Holds(OwnSite, q, r); return Rejected(OwnSite); }
    if !ScopeSound(q) { assert !Holds(Scoped, q, r); return Rejected(Scoped); }
    if !TimesReal(q) { assert !Holds(Dated, q, r); return Rejected(Dated); }
    if r != Written(q) { assert !Holds(Followed, q, r); return Rejected(Followed); }
    return Accepted;
  }

  method Draft(q: Record) returns (o: Outcome, r: Report)
    ensures r == Written(q)
    ensures o.Accepted? <==> Acceptable(q, r)
  {
    r := Written(q);
    o := Check(q, r);
  }
}
