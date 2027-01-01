include "Record.dfy"

module LifecycleDays {
  import opened LifecycleTypes
  import opened LifecycleRecord

  function Newest(one: Option<int>, other: Option<int>): Option<int>
  {
    if one.None? || (other.Some? && other.value > one.value) then other else one
  }

  function LookedUp(q: Record): Option<int>
  {
    Newest(
      if q.live.Some? then Some(q.live.value.at) else None,
      if q.reading.Some? && q.reading.value.url == q.url then Some(q.reading.value.day) else None
    )
  }

  function MomentOf(q: Record, rung: Rung): Option<int>
  {
    match rung
    case Staged => if q.staged.Some? then Some(q.staged.value.at) else None
    case Settled => if q.settled.Some? then Some(q.settled.value.at) else None
    case Seen => if q.look.Some? then Some(q.look.value.judged) else None
    case Deployed => LookedUp(q)
    case Submitted => Newest(LookedUp(q), if q.sent.Some? then Some(q.sent.value.at) else None)
    case Indexed => if q.reading.Some? then Some(q.reading.value.day) else None
    case Answered => if q.asked.Some? then Some(q.asked.value.last) else None
  }
}
