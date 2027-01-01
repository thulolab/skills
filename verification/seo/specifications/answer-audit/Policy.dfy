include "Types.dfy"
include "Report.dfy"
include "Record.dfy"
include "Rules.dfy"
include "Dues.dfy"
include "Counts.dfy"
include "Open.dfy"

module AnswerPolicy {
  import opened AnswerTypes
  import opened AnswerReport
  import opened AnswerRecord
  import opened AnswerRules
  import opened AnswerDues
  import opened AnswerCounts
  import opened AnswerOpen

  datatype Rule = Panel | Planned | Bound | Paid | Reviewed | Facts | Fixes | RowsKept | LabelsSound | CountsKept | LossesKept | LossesPlan | Before | ShiftsKept | HeadKept | Asked | SilencesKept | Settling | DoubtsKept | ClaimsKept | Reasked | DueKept

  ghost predicate Holds(rule: Rule, q: Audit, r: Report)
  {
    match rule
    case Panel => PanelSound(q)
    case Planned => PlanMet(q)
    case Bound => CapturesBound(q)
    case Paid => PaidAccounted(q)
    case Reviewed => ReviewWhole(q)
    case Facts => FactsStand(q)
    case Fixes => FixesDated(q)
    case RowsKept => ReviewWhole(q) ==> r.rows == Written(q).rows
    case LabelsSound => forall i :: 0 <= i < |r.rows| ==> |r.rows[i].values| == 4 && (r.rows[i].values[3] == Yes ==> r.rows[i].values[2] == Yes)
    case CountsKept => r.tallies == Tallies(q.prompts, r.rows, q.cohorts)
    case LossesKept => r.losses == Losses(q, r.rows)
    case LossesPlan => LossesPlanned(q, r.losses)
    case Before => EarlierApart(q, r.rows)
    case ShiftsKept => r.shifts == if q.since.Nothing? then [] else Shifts(q, r.rows, q.since.report, q.cohorts)
    case Asked => BuyersHeard(q)
    case SilencesKept => r.silences == Silences(q.prompts, r.rows, q.cohorts)
    case Settling => BuyersSettled(q)
    case DoubtsKept => ReviewWhole(q) ==> r.doubts == Doubts(q, r.rows, |q.captures|)
    case ClaimsKept => r.claims == |q.facts|
    case Reasked => NothingOverdue(q)
    case DueKept => r.due == Waiting(q, q.fixes)
    case HeadKept => r.prompts == q.prompts && r.wrapper == q.wrapper && r.cohorts == q.cohorts && r.first == FirstDay(q.captures) && r.last == LastDay(q.captures) && r.spent == Spent(q.asks)
  }

  ghost predicate Acceptable(q: Audit, r: Report) { forall rule: Rule :: Holds(rule, q, r) }
}
