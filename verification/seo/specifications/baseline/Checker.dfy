include "Change.dfy"

module BaselineChecker {
  import opened BaselinePolicy
  import opened BaselineChange

  datatype Reading = Unreadable | Read(debt: Debt)

  datatype Verdict = Accepted | Unread | Refused(rule: Rule)

  method Decide(before: Reading, after: Reading, v: Versions) returns (verdict: Verdict)
    ensures verdict.Accepted? <==> before.Read? && after.Read? && Permits(before.debt, after.debt, v)
    ensures verdict.Unread? <==> before.Unreadable? || after.Unreadable?
    ensures verdict.Refused? ==> before.Read? && after.Read? && !Holds(verdict.rule, before.debt, after.debt, v)
  {
    if before.Unreadable? || after.Unreadable? {
      return Unread;
    }
    if !Holds(AdoptionKept, before.debt, after.debt, v) {
      return Refused(AdoptionKept);
    }
    if !Holds(RulesClosed, before.debt, after.debt, v) {
      return Refused(RulesClosed);
    }
    if !Holds(OpenKept, before.debt, after.debt, v) {
      return Refused(OpenKept);
    }
    if !Holds(FaultsNamed, before.debt, after.debt, v) {
      return Refused(FaultsNamed);
    }
    if !Holds(NothingGained, before.debt, after.debt, v) {
      return Refused(NothingGained);
    }
    forall rule: Rule ensures Holds(rule, before.debt, after.debt, v) {
      match rule
      case AdoptionKept =>
      case RulesClosed =>
      case OpenKept =>
      case FaultsNamed =>
      case NothingGained =>
    }
    return Accepted;
  }

  datatype Outcome = Certified | Ahead | NotFromRun | Denied(rule: Rule)

  method Certify(c: Change, before: Debt, after: Debt, asOf: int) returns (outcome: Outcome)
    ensures outcome.Certified? <==> c.on <= asOf && FromRun(c, before, after) && Permits(before, after, c.versions)
    ensures outcome.Ahead? <==> c.on > asOf
    ensures outcome.NotFromRun? ==> !FromRun(c, before, after)
    ensures outcome.Denied? ==> !Holds(outcome.rule, before, after, c.versions)
  {
    if c.on > asOf {
      return Ahead;
    }
    if !FromRun(c, before, after) {
      return NotFromRun;
    }
    var verdict := Decide(Read(before), Read(after), c.versions);
    if verdict.Refused? {
      return Denied(verdict.rule);
    }
    return Certified;
  }
}
