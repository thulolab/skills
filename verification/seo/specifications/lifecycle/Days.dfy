include "Record.dfy"

module LifecycleDays {
  import opened LifecycleTypes
  import opened LifecycleRecord

  function Newest(one: Option<int>, other: Option<int>): Option<int>
  {
    if one.None? || (other.Some? && other.value > one.value) then other else one
  }

  function LookedUp(q: Record, held: bool): Option<int>
  {
    Newest(
      if q.live.Some? then Some(q.live.value.at) else None,
      if held && q.reading.Some? then Some(q.reading.value.day) else None
    )
  }

  function Oldest(prompts: seq<Name>, rows: seq<Row>): Option<int>
  {
    if rows == [] then None
    else
      var rest := Oldest(prompts, rows[1..]);
      if rows[0].prompt !in prompts || (rest.Some? && rest.value < rows[0].at) then rest else Some(rows[0].at)
  }

  function MomentOf(q: Record, rung: Rung, held: bool): Option<int>
  {
    match rung
    case Staged => if q.staged.Some? then Some(q.staged.value.at) else None
    case Settled => if q.settled.Some? then Some(q.settled.value.at) else None
    case Seen => if q.look.Some? then Some(q.look.value.judged) else None
    case Deployed => LookedUp(q, held)
    case Submitted => LookedUp(q, held)
    case Indexed => if q.reading.Some? then Some(q.reading.value.day) else None
    case Answered => if q.asked.Some? then Oldest(q.prompts, q.asked.value.rows) else None
  }
}
