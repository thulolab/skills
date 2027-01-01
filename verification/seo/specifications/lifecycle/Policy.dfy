include "Types.dfy"
include "Record.dfy"
include "Days.dfy"

module LifecyclePolicy {
  import opened LifecycleTypes
  import opened LifecycleRecord
  import opened LifecycleDays

  const DayLong: int := 86400000
  const IndexDays: int := 7
  const AskDays: int := 14
  const Ladder: seq<Rung> := [Staged, Settled, Seen, Deployed, Submitted, Indexed, Answered]

  function Midnight(at: int): int { at / DayLong * DayLong }

  predicate Allowed(q: Record, act: Act, at: int)
  {
    exists i :: 0 <= i < |q.yeses| && q.yeses[i].act == act && q.yeses[i].source == q.source && q.yeses[i].at <= at
  }

  predicate Since(q: Record, at: int) { q.deployment.Some? && q.deployment.value.at <= at }

  predicate Asks(q: Record, rows: seq<Row>)
  {
    forall i :: 0 <= i < |q.prompts| ==> exists k :: 0 <= k < |rows| && rows[k].prompt == q.prompts[i]
  }

  function OwnStaged(q: Record): State
  {
    if q.staged.None? then Lacks(NoRecord)
    else if !q.staged.value.passed then Lacks(DidNotPass)
    else if q.staged.value.source != q.source then Lacks(OtherText)
    else Done
  }

  function OwnSettled(q: Record): State
  {
    if q.settled.None? then Lacks(NoRecord)
    else
      var run := q.settled.value;
      if !run.passed then Lacks(DidNotPass)
      else if run.source != q.source then Lacks(OtherText)
      else if q.build.None? then Lacks(NoRecord)
      else OwnBuild(q, run, q.build.value)
  }

  function OwnBuild(q: Record, run: Run, build: Build): State
  {
    if run.commit != build.commit || run.output != build.output then Lacks(OtherBuild)
    else if build.dirty then Lacks(Uncommitted)
    else if build.article && (q.verdict.None? || q.verdict.value != Verdict(q.url, q.text)) then Lacks(NoVerdict)
    else if build.file.None? && !build.held then Lacks(NotBuilt)
    else Done
  }

  function OwnSeen(q: Record): State
  {
    if q.build.Some? && q.build.value.held then Lacks(HeldBack)
    else if q.look.None? || q.build.None? then Lacks(NoRecord)
    else if !q.look.value.passed then Lacks(DidNotPass)
    else if q.build.value.file != Some(q.look.value.file) then Lacks(OtherBuild)
    else if q.look.value.judged < q.look.value.taken then Lacks(TooEarly)
    else Done
  }

  function OwnDeployed(q: Record): State
  {
    if q.build.Some? && q.build.value.held then Lacks(HeldBack)
    else if q.build.None? || q.deployment.None? || q.live.None? then Lacks(NoRecord)
    else
      var build, out, live := q.build.value, q.deployment.value, q.live.value;
      if !out.production then Lacks(Preview)
      else if out.commit != build.commit then Lacks(OtherBuild)
      else if q.plan.Some? && out.at < q.plan.value then Lacks(HeldBack)
      else if live.url != q.url then Lacks(OtherAddress)
      else if build.file != Some(live.file) then Lacks(OtherBuild)
      else if !live.same then Lacks(OtherText)
      else if !live.passed then Lacks(DidNotPass)
      else if live.at < out.at then Lacks(TooEarly)
      else if !Allowed(q, Release, out.at) then Lacks(NoYes)
      else Done
  }

  function OwnSubmitted(q: Record): State
  {
    if q.sent.None? then Lacks(NoRecord)
    else
      var sent := q.sent.value;
      if sent.url != q.url then Lacks(OtherAddress)
      else if sent.waiting then Lacks(StillWaiting)
      else if !sent.accepted then Lacks(DidNotPass)
      else if !Since(q, sent.at) then Lacks(TooEarly)
      else if !Allowed(q, Submit, sent.at) then Lacks(NoYes)
      else Done
  }

  function OwnIndexed(q: Record): State
  {
    if q.reading.None? then Lacks(NoRecord)
    else
      var reading := q.reading.value;
      if reading.url != q.url then Lacks(OtherAddress)
      else if !reading.indexed then Lacks(NotIndexed)
      else if reading.canonical != q.url then Lacks(OtherAddress)
      else if !Since(q, reading.crawled) then Lacks(TooEarly)
      else Done
  }

  function OwnAnswered(q: Record): State
  {
    if q.asked.None? then Lacks(NoRecord)
    else if !Asks(q, q.asked.value.rows) then Lacks(NotAsked)
    else if q.deployment.None? || q.asked.value.first < Midnight(q.deployment.value.at) + AskDays * DayLong then Lacks(TooEarly)
    else Done
  }

  function Own(q: Record, rung: Rung): State
  {
    match rung
    case Staged => OwnStaged(q)
    case Settled => OwnSettled(q)
    case Seen => OwnSeen(q)
    case Deployed => OwnDeployed(q)
    case Submitted => OwnSubmitted(q)
    case Indexed => OwnIndexed(q)
    case Answered => OwnAnswered(q)
  }

  predicate LeftOut(q: Record, rung: Rung) { exists i :: 0 <= i < |q.skips| && q.skips[i].rung == rung }

  predicate Clear(q: Record, place: nat)
    requires place <= |Ladder|
    decreases place, 0
  {
    place == 0 || (Clear(q, place - 1) && (StateAt(q, place - 1) == Done || StateAt(q, place - 1) == Skipped))
  }

  function StateAt(q: Record, place: nat): State
    requires place < |Ladder|
    decreases place, 1
  {
    if LeftOut(q, Ladder[place]) then Skipped
    else if Own(q, Ladder[place]) != Done then Own(q, Ladder[place])
    else if Clear(q, place) then Done
    else Blocked
  }

  function Top(q: Record, below: nat): Option<Rung>
    requires below <= |Ladder|
  {
    if below == 0 then None
    else if StateAt(q, below - 1) == Done then Some(Ladder[below - 1])
    else Top(q, below - 1)
  }

  function Later(q: Record, days: int): Option<int>
  {
    if StateAt(q, 3) == Done && q.deployment.Some? then Some(Midnight(q.deployment.value.at) + days * DayLong) else None
  }

  function DueAt(q: Record, place: nat): Option<int>
    requires place < |Ladder|
  {
    if StateAt(q, place) == Done || StateAt(q, place) == Skipped then None
    else match Ladder[place]
      case Deployed => q.plan
      case Submitted => Later(q, 0)
      case Indexed => Later(q, IndexDays)
      case Answered => Later(q, AskDays)
      case _ => None
  }

  function Counted(prompts: seq<Name>, rows: seq<Row>): Cites
  {
    if rows == [] then Cites(0, 0, 0)
    else
      var rest := Counted(prompts, rows[1..]);
      if rows[0].prompt !in prompts then rest
      else Cites(rest.answers + 1, rest.cited + (if rows[0].link == Linked then 1 else 0), rest.unread + (if rows[0].link == Unread then 1 else 0))
  }

  function ReadOn(q: Record): Option<int>
  {
    var top, held := Top(q, |Ladder|), OwnIndexed(q) == Done;
    if top.None? || MomentOf(q, top.value, held).None? then None else Some(Midnight(MomentOf(q, top.value, held).value))
  }

  function Written(q: Record): Report
  {
    Report(
      q.url, q.source,
      seq(|Ladder|, i requires 0 <= i < |Ladder| => StateAt(q, i)),
      Top(q, |Ladder|),
      seq(|Ladder|, i requires 0 <= i < |Ladder| => DueAt(q, i)),
      if StateAt(q, 6) == Done && q.asked.Some? then Some(Counted(q.prompts, q.asked.value.rows)) else None,
      ReadOn(q)
    )
  }

  predicate ScopeSound(q: Record)
  {
    && (forall i :: 0 <= i < |q.skips| ==> q.skips[i].reasoned && q.skips[i].rung in {Submitted, Indexed, Answered})
    && (q.prompts == [] <==> LeftOut(q, Answered))
  }

  predicate InTime(q: Record, at: int) { at < q.today + 2 * DayLong }

  predicate TimesReal(q: Record)
  {
    && (q.staged.Some? ==> InTime(q, q.staged.value.at))
    && (q.settled.Some? ==> InTime(q, q.settled.value.at))
    && (q.look.Some? ==> InTime(q, q.look.value.judged))
    && (q.deployment.Some? ==> InTime(q, q.deployment.value.at))
    && (q.live.Some? ==> InTime(q, q.live.value.at))
    && (q.sent.Some? ==> InTime(q, q.sent.value.at))
    && (q.reading.Some? ==> InTime(q, q.reading.value.day) && InTime(q, q.reading.value.crawled) && q.reading.value.crawled < q.reading.value.day + 2 * DayLong)
    && (q.asked.Some? ==> InTime(q, q.asked.value.last) && q.asked.value.first <= q.asked.value.last)
    && (forall i :: 0 <= i < |q.yeses| ==> InTime(q, q.yeses[i].at))
  }

  datatype Rule = OwnSite | Scoped | Dated | Followed

  ghost predicate Holds(rule: Rule, q: Record, r: Report)
  {
    match rule
    case OwnSite => q.host == q.site
    case Scoped => ScopeSound(q)
    case Dated => TimesReal(q)
    case Followed => r == Written(q)
  }

  ghost predicate Acceptable(q: Record, r: Report) { forall rule: Rule :: Holds(rule, q, r) }
}
