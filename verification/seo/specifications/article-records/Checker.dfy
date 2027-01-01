include "Policy.dfy"

module ArticleChecker {
  import opened ArticleTypes
  import opened ArticleRounds
  import opened ArticleSearch
  import opened ArticlePolicy

  datatype Outcome = Accepted | Rejected(rule: Rule)

  method Check(q: Record, v: Verdict) returns (o: Outcome)
    ensures o.Accepted? <==> Acceptable(q, v)
    ensures o.Rejected? ==> !Holds(o.rule, q, v)
  {
    if q.site != q.host { assert !Holds(OwnSite, q, v); return Rejected(OwnSite); }
    if !RoundsWhole(q) { assert !Holds(Rounds, q, v); return Rejected(Rounds); }
    if !ReadersApart(q) { assert !Holds(Readers, q, v); return Rejected(Readers); }
    if !FindingsClosed(q) { assert !Holds(Findings, q, v); return Rejected(Findings); }
    if !TextBound(q) { assert !Holds(Text, q, v); return Rejected(Text); }
    if !QuestionsAnswered(q) { assert !Holds(Questions, q, v); return Rejected(Questions); }
    if !EditorClears(q) { assert !Holds(Editing, q, v); return Rejected(Editing); }
    if !ClaimsStand(q) { assert !Holds(Claims, q, v); return Rejected(Claims); }
    if !QuotationsStand(q) { assert !Holds(Quotations, q, v); return Rejected(Quotations); }
    if !SearchKept(q.today, q.search) { assert !Holds(Searched, q, v); return Rejected(Searched); }
    if !HuntWon(q) { assert !Holds(Hunted, q, v); return Rejected(Hunted); }
    if v != Written(q) { assert !Holds(VerdictKept, q, v); return Rejected(VerdictKept); }
    forall rule: Rule ensures Holds(rule, q, v) {
      match rule
      case OwnSite => case Rounds => case Readers => case Findings => case Text => case Questions => case Editing => case Claims => case Quotations => case Searched => case Hunted => case VerdictKept =>
    }
    return Accepted;
  }
}
