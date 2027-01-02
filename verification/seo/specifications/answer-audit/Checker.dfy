include "Policy.dfy"

module AnswerChecker {
  import opened AnswerTypes
  import opened AnswerReport
  import opened AnswerRecord
  import opened AnswerRules
  import opened AnswerDues
  import opened AnswerCounts
  import opened AnswerOpen
  import opened AnswerPolicy

  datatype Verdict = Accepted | Rejected(rule: Rule)

  method Check(q: Audit, r: Report) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, r)
    ensures v.Rejected? ==> !Holds(v.rule, q, r)
  {
    if !PanelSound(q) { assert !Holds(Panel, q, r); return Rejected(Panel); }
    if !PlanMet(q) { assert !Holds(Planned, q, r); return Rejected(Planned); }
    if !BuyersSettled(q) { assert !Holds(Settling, q, r); return Rejected(Settling); }
    if !BuyersHeard(q) { assert !Holds(Asked, q, r); return Rejected(Asked); }
    if !CapturesBound(q) { assert !Holds(Bound, q, r); return Rejected(Bound); }
    if !PaidAccounted(q) { assert !Holds(Paid, q, r); return Rejected(Paid); }
    if !ReviewWhole(q) { assert !Holds(Reviewed, q, r); return Rejected(Reviewed); }
    if !FactsStand(q) { assert !Holds(Facts, q, r); return Rejected(Facts); }
    if !FixesDated(q) { assert !Holds(Fixes, q, r); return Rejected(Fixes); }
    if !NothingOverdue(q) { assert !Holds(Reasked, q, r); return Rejected(Reasked); }
    var w := Written(q);
    if r.rows != w.rows { assert !Holds(RowsKept, q, r); return Rejected(RowsKept); }
    if exists i :: 0 <= i < |r.rows| && !(|r.rows[i].values| == 4 && (r.rows[i].values[3] == Yes ==> r.rows[i].values[2] == Yes)) { assert !Holds(LabelsSound, q, r); return Rejected(LabelsSound); }
    if r.tallies != w.tallies { assert !Holds(CountsKept, q, r); return Rejected(CountsKept); }
    if r.silences != w.silences { assert !Holds(SilencesKept, q, r); return Rejected(SilencesKept); }
    if r.due != w.due { assert !Holds(DueKept, q, r); return Rejected(DueKept); }
    if r.claims != w.claims { assert !Holds(ClaimsKept, q, r); return Rejected(ClaimsKept); }
    if r.doubts != w.doubts { assert !Holds(DoubtsKept, q, r); return Rejected(DoubtsKept); }
    if r.losses != w.losses { assert !Holds(LossesKept, q, r); return Rejected(LossesKept); }
    if !LossesPlanned(q, r.losses) { assert !Holds(LossesPlan, q, r); return Rejected(LossesPlan); }
    if !EarlierApart(q, r.rows) { assert !Holds(Before, q, r); return Rejected(Before); }
    if r.shifts != w.shifts { assert !Holds(ShiftsKept, q, r); return Rejected(ShiftsKept); }
    if r.prompts != w.prompts || r.wrapper != w.wrapper || r.cohorts != w.cohorts || r.first != w.first || r.last != w.last || r.spent != w.spent { assert !Holds(HeadKept, q, r); return Rejected(HeadKept); }
    forall rule: Rule ensures Holds(rule, q, r) {
      match rule
      case Panel => case Planned => case Bound => case Paid => case Reviewed => case Facts => case Fixes => case RowsKept => case LabelsSound => case CountsKept => case LossesKept => case LossesPlan => case Before => case ShiftsKept => case HeadKept => case Asked => case SilencesKept => case Settling => case DoubtsKept => case ClaimsKept => case Reasked => case DueKept =>
    }
    return Accepted;
  }
}
