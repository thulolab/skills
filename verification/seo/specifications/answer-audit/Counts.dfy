include "Types.dfy"
include "Report.dfy"
include "Record.dfy"
include "Rules.dfy"
include "Dues.dfy"

module AnswerCounts {
  import opened AnswerTypes
  import opened AnswerReport
  import opened AnswerRecord
  import opened AnswerRules
  import opened AnswerDues

  function First(l: Label, m: Measure): Value { if m == Named then l.named else l.recommended }

  function Other(k: Second, m: Measure): Value { if m == Named then k.named else k.recommended }

  predicate Disputed(v: Review, l: Label, m: Measure)
  {
    exists i :: 0 <= i < |v.seconds| && v.seconds[i].capture == l.capture && v.seconds[i].reader != v.reader && Other(v.seconds[i], m) != First(l, m)
  }

  function Ruling(settled: seq<Settled>, capture: Name, m: Measure): Value
  {
    if settled == [] then Unseen
    else if settled[0].capture == capture && settled[0].measure == m then settled[0].value
    else Ruling(settled[1..], capture, m)
  }

  function Judged(v: Review, l: Label, m: Measure): Value { if Disputed(v, l, m) then Ruling(v.settled, l.capture, m) else First(l, m) }

  function Found(c: Capture): Value { if c.ownFound then Yes else if c.traceWhole then No else Unseen }

  function Linked(c: Capture): Value { if !c.linksRead then Unseen else if c.ownLinked then Yes else No }

  function ValuesOf(q: Audit, i: int): seq<Value>
    requires 0 <= i < |q.captures| && |q.review.labels| == |q.captures|
  {
    var c, l := q.captures[i], q.review.labels[i];
    [Found(c), Linked(c), Judged(q.review, l, Named), Judged(q.review, l, Recommended)]
  }

  predicate Primary(c: Capture) { c.slot.sample == 1 && c.clean }

  function Rows(q: Audit, n: int): seq<Row>
    requires 0 <= n <= |q.captures| && |q.review.labels| == |q.captures|
  {
    if n == 0 then []
    else Rows(q, n - 1) + (if Primary(q.captures[n - 1]) then [Row(q.captures[n - 1].slot, q.captures[n - 1].id, ValuesOf(q, n - 1))] else [])
  }

  function Index(m: Measure): int { match m case Retrieved => 0 case Cited => 1 case Named => 2 case Recommended => 3 }

  function Look(rows: seq<Row>, engine: Name, prompt: Name, m: Measure): Value
  {
    if rows == [] then Unseen
    else if rows[0].slot.engine == engine && rows[0].slot.prompt == prompt && |rows[0].values| == 4 then rows[0].values[Index(m)]
    else Look(rows[1..], engine, prompt, m)
  }

  function Votes(prompts: seq<Prompt>, rows: seq<Row>, engine: Name, branded: bool, m: Measure, value: Value): int
  {
    if prompts == [] then 0
    else (if prompts[0].branded == branded && Look(rows, engine, prompts[0].id, m) == value then 1 else 0) + Votes(prompts[1..], rows, engine, branded, m, value)
  }

  function TallyOf(prompts: seq<Prompt>, rows: seq<Row>, engine: Name, branded: bool, m: Measure): Tally
  {
    Tally(engine, branded, m, Votes(prompts, rows, engine, branded, m, Yes), Votes(prompts, rows, engine, branded, m, No), Votes(prompts, rows, engine, branded, m, Unseen))
  }

  function Half(prompts: seq<Prompt>, rows: seq<Row>, engine: Name, branded: bool): seq<Tally>
  {
    [TallyOf(prompts, rows, engine, branded, Retrieved), TallyOf(prompts, rows, engine, branded, Cited), TallyOf(prompts, rows, engine, branded, Named), TallyOf(prompts, rows, engine, branded, Recommended)]
  }

  function Tallies(prompts: seq<Prompt>, rows: seq<Row>, cohorts: seq<Cohort>): seq<Tally>
  {
    if cohorts == [] then []
    else Half(prompts, rows, cohorts[0].engine, false) + Half(prompts, rows, cohorts[0].engine, true) + Tallies(prompts, rows, cohorts[1..])
  }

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

  function CohortOf(cohorts: seq<Cohort>, engine: Name): seq<Cohort>
  {
    if cohorts == [] then [] else if cohorts[0].engine == engine then [cohorts[0]] else CohortOf(cohorts[1..], engine)
  }

  function Blocked(q: Audit, r: Report, c: Cohort): Obstacle
  {
    if q.prompts != r.prompts || q.wrapper != r.wrapper then Prompts
    else
      var then_ := CohortOf(r.cohorts, c.engine);
      if then_ == [] then NewEngine else if then_[0].setting != c.setting then Settings else if then_[0].models != c.models then Model else None
  }

  function Both(prompts: seq<Prompt>, rows: seq<Row>, past: seq<Row>, engine: Name, m: Measure, before: Value, after: Value): int
  {
    if prompts == [] then 0
    else (if !prompts[0].branded && Look(past, engine, prompts[0].id, m) == before && Look(rows, engine, prompts[0].id, m) == after then 1 else 0) + Both(prompts[1..], rows, past, engine, m, before, after)
  }

  function MoveOf(prompts: seq<Prompt>, rows: seq<Row>, past: seq<Row>, engine: Name, m: Measure): Move
  {
    var yy, nn := Both(prompts, rows, past, engine, m, Yes, Yes), Both(prompts, rows, past, engine, m, No, No);
    var gained, lost := Both(prompts, rows, past, engine, m, No, Yes), Both(prompts, rows, past, engine, m, Yes, No);
    Move(m, yy + nn + gained + lost, yy + lost, yy + gained, gained, lost)
  }

  function ShiftOf(q: Audit, rows: seq<Row>, r: Report, c: Cohort): Shift
  {
    var why := Blocked(q, r, c);
    Shift(c.engine, why, if why != None then [] else
      [MoveOf(q.prompts, rows, r.rows, c.engine, Retrieved), MoveOf(q.prompts, rows, r.rows, c.engine, Cited), MoveOf(q.prompts, rows, r.rows, c.engine, Named), MoveOf(q.prompts, rows, r.rows, c.engine, Recommended)])
  }

  function Shifts(q: Audit, rows: seq<Row>, r: Report, cohorts: seq<Cohort>): seq<Shift>
  {
    if cohorts == [] then [] else [ShiftOf(q, rows, r, cohorts[0])] + Shifts(q, rows, r, cohorts[1..])
  }

  predicate EarlierApart(q: Audit, rows: seq<Row>)
  {
    q.since.Nothing? || (
      && q.since.report.last <= FirstDay(q.captures)
      && (forall i, j :: 0 <= i < |rows| && 0 <= j < |q.since.report.rows| ==> rows[i].capture != q.since.report.rows[j].capture))
  }

  function FirstDay(captures: seq<Capture>): int
  {
    if captures == [] then 0 else if |captures| == 1 then captures[0].day else Least(captures[0].day, FirstDay(captures[1..]))
  }

  function LastDay(captures: seq<Capture>): int
  {
    if captures == [] then 0 else if |captures| == 1 then captures[0].day else -Least(-captures[0].day, -LastDay(captures[1..]))
  }

  function Written(q: Audit): Report
    requires |q.review.labels| == |q.captures|
  {
    var rows := Rows(q, |q.captures|);
    Report(q.prompts, q.wrapper, q.cohorts, FirstDay(q.captures), LastDay(q.captures), rows, Tallies(q.prompts, rows, q.cohorts), Losses(q, rows), Spent(q.asks),
      if q.since.Nothing? then [] else Shifts(q, rows, q.since.report, q.cohorts),
      Silences(q.prompts, rows, q.cohorts))
  }
}
