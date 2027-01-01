include "Types.dfy"
include "Report.dfy"
include "Record.dfy"
include "Rules.dfy"
include "Dues.dfy"

include "Counts.dfy"

module AnswerOpen {
  import opened AnswerTypes
  import opened AnswerReport
  import opened AnswerRecord
  import opened AnswerRules
  import opened AnswerDues
  import opened AnswerCounts

  predicate Heard(rows: seq<Row>, engine: Name, prompt: Name) { exists i :: 0 <= i < |rows| && rows[i].slot.engine == engine && rows[i].slot.prompt == prompt }

  function Quiet(prompts: seq<Prompt>, rows: seq<Row>, engine: Name): seq<Silence>
  {
    if prompts == [] then []
    else (if Heard(rows, engine, prompts[0].id) then [] else [Silence(engine, prompts[0].id)]) + Quiet(prompts[1..], rows, engine)
  }

  function Silences(prompts: seq<Prompt>, rows: seq<Row>, cohorts: seq<Cohort>): seq<Silence>
  {
    if cohorts == [] then [] else Quiet(prompts, rows, cohorts[0].engine) + Silences(prompts, rows, cohorts[1..])
  }

  predicate BuyersHeard(q: Audit) { exists i :: 0 <= i < |q.captures| && Primary(q.captures[i]) && q.captures[i].slot.prompt in q.terms.buyers }

  predicate Bought(q: Audit, i: int) requires 0 <= i < |q.captures| { q.captures[i].clean && q.captures[i].slot.prompt in q.terms.buyers }

  predicate Ruled(settled: seq<Settled>, capture: Name) { exists k :: 0 <= k < |settled| && settled[k].capture == capture && settled[k].measure == Recommended }

  predicate Contested(q: Audit, i: int)
    requires 0 <= i < |q.captures| && |q.review.labels| == |q.captures|
  {
    Bought(q, i) && Disputed(q.review, q.review.labels[i], Recommended) && !Ruled(q.review.settled, q.captures[i].id)
  }

  predicate BuyersSettled(q: Audit)
  {
    q.terms.buyers != [] && (|q.review.labels| == |q.captures| ==> forall i :: 0 <= i < |q.captures| ==> !Contested(q, i))
  }

  function DoubtOf(q: Audit, rows: seq<Row>, i: int): seq<Doubt>
    requires 0 <= i < |q.captures| && |q.review.labels| == |q.captures|
  {
    var c, value := q.captures[i], Judged(q.review, q.review.labels[i], Recommended);
    if !Bought(q, i) then []
    else if c.slot.sample == 1 && value == Unseen then [Doubt(c.slot.engine, c.slot.prompt, c.id, false)]
    else if c.slot.sample != 1 && value == No && Look(rows, c.slot.engine, c.slot.prompt, Recommended) != No then [Doubt(c.slot.engine, c.slot.prompt, c.id, true)]
    else []
  }

  function Doubts(q: Audit, rows: seq<Row>, n: int): seq<Doubt>
    requires 0 <= n <= |q.captures| && |q.review.labels| == |q.captures|
  {
    if n == 0 then [] else Doubts(q, rows, n - 1) + DoubtOf(q, rows, n - 1)
  }

  function Written(q: Audit): Report
    requires |q.review.labels| == |q.captures|
  {
    var rows := Rows(q, |q.captures|);
    Report(q.prompts, q.wrapper, q.cohorts, FirstDay(q.captures), LastDay(q.captures), rows, Tallies(q.prompts, rows, q.cohorts), Losses(q, rows), Spent(q.asks),
      if q.since.Nothing? then [] else Shifts(q, rows, q.since.report, q.cohorts),
      Silences(q.prompts, rows, q.cohorts), Doubts(q, rows, |q.captures|), |q.facts|, Waiting(q, q.fixes))
  }
}
