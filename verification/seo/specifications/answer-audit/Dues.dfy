include "Types.dfy"
include "Report.dfy"
include "Record.dfy"
include "Rules.dfy"

module AnswerDues {
  import opened AnswerTypes
  import opened AnswerReport
  import opened AnswerRecord
  import opened AnswerRules

  function FixFor(fixes: seq<Fix>, prompt: Name): Plan
  {
    if fixes == [] then Open else if prompt in fixes[0].prompts then ByFix(fixes[0].id) else FixFor(fixes[1..], prompt)
  }

  predicate Covers(scope: Scope, engine: Name) { scope == Everywhere || scope == Only(engine) }

  function PlanFor(q: Audit, engine: Name, prompt: Name): Plan
  {
    if FixFor(q.fixes, prompt) != Open then FixFor(q.fixes, prompt)
    else if exists i :: 0 <= i < |q.excuses| && q.excuses[i].prompt == prompt && Covers(q.excuses[i].scope, engine) && q.excuses[i].reason != "" then LeftAlone
    else Open
  }

  function LossOf(q: Audit, row: Row): seq<Loss>
  {
    if row.slot.prompt in q.terms.buyers && |row.values| == 4 && row.values[3] == No then [Loss(row.slot.engine, row.slot.prompt, row.capture, PlanFor(q, row.slot.engine, row.slot.prompt))] else []
  }

  function Losses(q: Audit, rows: seq<Row>): seq<Loss>
  {
    if rows == [] then []
    else LossOf(q, rows[0]) + Losses(q, rows[1..])
  }

  predicate Dated(c: Cite, today: int) { c.support != Unchecked && c.passage != "" && 0 < c.day <= today }

  predicate Sourced(f: Fact, today: int) { (f.truth != Unread && f.sourced && 0 < f.day <= today) || exists k :: 0 <= k < |f.cites| && Dated(f.cites[k], today) }

  predicate FactsStand(q: Audit)
  {
    forall i :: 0 <= i < |q.facts| ==>
      var f := q.facts[i];
      && (exists k :: 0 <= k < |q.captures| && q.captures[k].id == f.capture && Stands(f.span, f.at, q.captures[k].text))
      && (forall k :: 0 <= k < |f.cites| ==> f.cites[k].support != Unchecked ==> f.cites[k].passage != "" && 0 < f.cites[k].day <= q.today)
      && (f.truth != Unread ==> f.sourced && 0 < f.day <= q.today)
      && Sourced(f, q.today)
      && (f.truth == Wrong || f.truth == Outdated ==> f.corrected)
  }

  predicate FixesDated(q: Audit)
  {
    && Distinct(seq(|q.fixes|, i requires 0 <= i < |q.fixes| => q.fixes[i].id))
    && (forall i :: 0 <= i < |q.fixes| ==>
      var f := q.fixes[i];
      && f.whole && f.prompts != []
      && (forall k :: 0 <= k < |f.prompts| ==> exists p :: 0 <= p < |q.prompts| && q.prompts[p].id == f.prompts[k])
      && (if f.ship == 0 then f.recheck == 0 else f.ship + 14 <= f.recheck <= f.ship + 28))
  }

  predicate LossesPlanned(q: Audit, losses: seq<Loss>) { forall i :: 0 <= i < |losses| ==> losses[i].plan != Open }

  function Cost(sends: seq<Send>): int { if sends == [] then 0 else sends[0].cost + Cost(sends[1..]) }

  function Spent(asks: seq<Ask>): int { if asks == [] then 0 else Cost(asks[0].sends) + Spent(asks[1..]) }

  function Answers(sends: seq<Send>): int { if sends == [] then 0 else (if sends[0].answered then 1 else 0) + Answers(sends[1..]) }

  predicate PaidAccounted(q: Audit)
  {
    && (forall i, j :: 0 <= i < j < |q.asks| ==> q.asks[i].slot != q.asks[j].slot)
    && (forall i :: 0 <= i < |q.asks| ==>
      var a := q.asks[i];
      && (forall k :: 0 <= k < |a.sends| ==> a.sends[k].known && a.sends[k].cost >= 0)
      && Answers(a.sends) <= 1
      && (Answers(a.sends) == 1 ==> exists k :: 0 <= k < |q.captures| && q.captures[k].slot == a.slot && q.captures[k].paid))
    && (forall k :: 0 <= k < |q.captures| ==> q.captures[k].paid ==> exists i :: 0 <= i < |q.asks| && q.asks[i].slot == q.captures[k].slot && q.asks[i].sends != [])
  }
}
