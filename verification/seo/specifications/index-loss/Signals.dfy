include "Readings.dfy"

module IndexLossSignals {
  import opened IndexLossReadings

  datatype Reason = NoReading | Partial | Unlike | OldPeriod | TooSmall | Hidden | Disagree

  datatype Range = Range(low: int, high: int)

  datatype Signal = Falling(severe: bool, was: Range, left: Range) | Steady(was: Range, left: Range) | Unknown(why: Reason)

  function Max(a: int, b: int): int
  {
    if a >= b then a else b
  }

  predicate Falls(was: int, left: int, percent: int)
  {
    was > 0 && 100 * (was - left) >= percent * was
  }

  function Judge(was: Range, left: Range, floor: int, warning: int, severe: int): Signal
  {
    if was.high < 0 || left.high < 0 then Unknown(Disagree)
    else if was.high < floor then Unknown(TooSmall)
    else if Falls(was.low, left.high, warning) then Falling(Falls(was.low, left.high, severe), was, left)
    else if Falls(was.high, left.low, warning) then Unknown(Hidden)
    else Steady(was, left)
  }

  function Exactly(n: int): Range
  {
    Range(n, n)
  }

  function Pages(s: Snapshot): map<string, Reading>
  {
    if s.sample.Some? then s.sample.value.pages else map[]
  }

  function StateAt(s: Snapshot, url: string): State
  {
    if url in Pages(s) then Pages(s)[url].state else NotRead
  }

  predicate Out(state: State)
  {
    state != Indexed && state != NotRead
  }

  predicate IsNew(f: Facts, url: string)
  {
    url in Pages(f.now) && url !in f.removed && StateAt(f.before, url) == NotRead
    && Pages(f.now)[url].published.Some? && Pages(f.now)[url].published.value > f.before.day
  }

  function NewPages(f: Facts): set<string>
  {
    set url | url in Pages(f.now) && IsNew(f, url)
  }

  function ReadAs(s: Snapshot, urls: set<string>, inIndex: bool): set<string>
  {
    set url | url in urls && (if inIndex then StateAt(s, url) == Indexed else Out(StateAt(s, url)))
  }

  function AddedCount(f: Facts, was: Index, left: Index): int
  {
    Max(|NewPages(f)|, left.eligible - was.eligible + |f.removed.Keys|)
  }

  function GoneCount(f: Facts, was: Index, left: Index): int
  {
    was.eligible - left.eligible + AddedCount(f, was, left)
  }

  function Without(count: int, others: int, seenIn: int, seenOut: int): Range
  {
    Range(Max(0, count - (others - seenOut)), count - seenIn)
  }

  function Before(f: Facts, was: Index, left: Index): Range
  {
    Without(was.indexed, GoneCount(f, was, left), |ReadAs(f.before, f.removed.Keys, true)|, |ReadAs(f.before, f.removed.Keys, false)|)
  }

  function After(f: Facts, was: Index, left: Index): Range
  {
    var others := f.removed.Keys + NewPages(f);
    Without(left.indexed, GoneCount(f, was, left) + AddedCount(f, was, left), |ReadAs(f.now, others, true)|, |ReadAs(f.now, others, false)|)
  }

  function Coverage(f: Facts): Signal
  {
    if f.before.index.None? || f.now.index.None? then Unknown(NoReading)
    else
      var was, left := f.before.index.value, f.now.index.value;
      if !was.complete || !left.complete then Unknown(Partial)
      else if was.measure != left.measure then Unknown(Unlike)
      else Judge(Before(f, was, left), After(f, was, left), 1, 10, 25)
  }

  function Population(f: Facts): set<string>
  {
    Pages(f.before).Keys + Pages(f.now).Keys
  }

  function Unreads(f: Facts): set<string>
  {
    var all := Population(f);
    set url | url in all && url !in f.removed && (StateAt(f.now, url) == NotRead || (url in Pages(f.before) && StateAt(f.before, url) == NotRead))
  }

  function Cohort(f: Facts): set<string>
  {
    set url | url in Pages(f.before) && url !in f.removed && StateAt(f.before, url) == Indexed
  }

  function Sampled(f: Facts): Signal
  {
    if f.before.sample.None? || f.now.sample.None? then Unknown(NoReading)
    else if f.before.sample.value.measure != f.now.sample.value.measure then Unknown(Unlike)
    else if Unreads(f) != {} then Unknown(Partial)
    else Judge(Exactly(|Cohort(f)|), Exactly(|ReadAs(f.now, Cohort(f), true)|), 20, 10, 25)
  }

  predicate LikePeriods(a: Traffic, b: Traffic)
  {
    a.scope == b.scope && a.end - a.start == b.end - b.start && (b.end - b.start + 1) % 7 == 0 && a.end < b.start
  }

  function Compared(f: Facts, was: int, left: int, floor: int): Signal
    requires f.before.traffic.Some? && f.now.traffic.Some?
  {
    var a, b := f.before.traffic.value, f.now.traffic.value;
    if !a.complete || !b.complete then Unknown(Partial)
    else if !LikePeriods(a, b) then Unknown(Unlike)
    else if f.now.day - b.end > 10 then Unknown(OldPeriod)
    else Judge(Exactly(was), Exactly(left), floor, 25, 50)
  }

  function Clicks(f: Facts): Signal
  {
    if f.before.traffic.None? || f.now.traffic.None? then Unknown(NoReading)
    else Compared(f, f.before.traffic.value.clicks, f.now.traffic.value.clicks, 100)
  }

  function Impressions(f: Facts): Signal
  {
    if f.before.traffic.None? || f.now.traffic.None? then Unknown(NoReading)
    else Compared(f, f.before.traffic.value.impressions, f.now.traffic.value.impressions, 1000)
  }

  predicate AnyFalls(f: Facts)
  {
    Coverage(f).Falling? || Sampled(f).Falling? || Clicks(f).Falling? || Impressions(f).Falling?
  }

  predicate Calm(f: Facts)
  {
    Coverage(f).Steady? && !AnyFalls(f)
  }
}
