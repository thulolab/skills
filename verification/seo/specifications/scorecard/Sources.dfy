include "Policy.dfy"

module SourcePolicy {
  import opened ScorePolicy

  datatype Window = Window(start: int, end: int)
  datatype Pair = Pair(clicks: Option<int>, impressions: Option<int>)
  datatype Day = Day(date: int, counts: Pair)
  datatype Period = Period(window: Window, total: Pair, days: Option<seq<Day>>, pages: Option<seq<Pair>>, cut: bool)
  datatype Feed = Feed(now: Period, before: Period, complete: bool)
  datatype Delta = Delta(value: Option<int>, relative: Option<real>)
  datatype Figures = Figures(total: Pair, rate: Option<real>, clicks: Delta, impressions: Delta, rateChange: Option<real>)
  predicate WindowsFit(f: Feed) {
    f.now.window.end == f.now.window.start + 27
    && f.before.window.end == f.now.window.start - 1
    && f.before.window.start == f.before.window.end - 27
  }

  predicate Known(list: seq<Pair>) { forall i :: 0 <= i < |list| ==> list[i].clicks.Some? && list[i].impressions.Some? }

  function Part(p: Pair, clicks: bool): int {
    var o := if clicks then p.clicks else p.impressions;
    if o.Some? then o.value else 0
  }

  function Sum(list: seq<Pair>, clicks: bool): int {
    if |list| == 0 then 0 else Sum(list[..|list| - 1], clicks) + Part(list[|list| - 1], clicks)
  } by method {
    var k := 0;
    var sum := 0;
    while k < |list|
      invariant 0 <= k <= |list|
      invariant sum == Sum(list[..k], clicks)
    {
      assert list[..k + 1][..k] == list[..k];
      sum := sum + Part(list[k], clicks);
      k := k + 1;
    }
    assert list[..k] == list;
    return sum;
  }

  predicate AddsUp(total: Pair, list: seq<Pair>) {
    Known(list) && total.clicks.Some? && total.impressions.Some? ==> Sum(list, true) == total.clicks.value && Sum(list, false) == total.impressions.value
  }

  predicate DatesFit(p: Period, days: seq<Day>) {
    (forall i :: 0 <= i < |days| ==> p.window.start <= days[i].date <= p.window.end)
    && (forall i, j :: 0 <= i < j < |days| ==> days[i].date != days[j].date)
  }

  function CountsOf(days: seq<Day>): seq<Pair> { seq(|days|, i requires 0 <= i < |days| => days[i].counts) }

  predicate DaysFit(p: Period, complete: bool) {
    p.days.Some? ==> DatesFit(p, p.days.value) && (complete ==> AddsUp(p.total, CountsOf(p.days.value)))
  }

  predicate FeedFits(f: Feed) {
    WindowsFit(f) && DaysFit(f.now, f.complete) && DaysFit(f.before, f.complete) && (f.complete ==> !f.now.cut && !f.before.cut)
  }

  function RateOf(p: Pair): Option<real> {
    if p.clicks.Some? && p.impressions.Some? && p.impressions.value > 0 then Some(p.clicks.value as real / p.impressions.value as real) else None
  }

  function DeltaOf(now: Option<int>, before: Option<int>): Delta {
    if now.None? || before.None? then Delta(None, None)
    else Delta(Some(now.value - before.value), if before.value == 0 then None else Some((now.value - before.value) as real / before.value as real))
  }

  predicate SameDelta(told: Delta, exact: Delta) { told.value == exact.value && Agrees(told.relative, exact.relative) }

  function PointsOf(now: Option<real>, before: Option<real>): Option<real> {
    if now.Some? && before.Some? then Some(100.0 * (now.value - before.value)) else None
  }

  predicate FiguresFit(f: Feed, told: Figures) {
    told.total == f.now.total
    && Agrees(told.rate, RateOf(f.now.total))
    && SameDelta(told.clicks, DeltaOf(f.now.total.clicks, f.before.total.clicks))
    && SameDelta(told.impressions, DeltaOf(f.now.total.impressions, f.before.total.impressions))
    && Agrees(told.rateChange, PointsOf(RateOf(f.now.total), RateOf(f.before.total)))
  }

  const Blank: Figures := Figures(Pair(None, None), None, Delta(None, None), Delta(None, None), None)

  predicate Inside(part: Option<int>, whole: Option<int>) { part.Some? && whole.Some? ==> part.value <= whole.value }

  predicate PartOf(part: Feed, whole: Feed) {
    part.now.window == whole.now.window && part.before.window == whole.before.window
    && Inside(part.now.total.clicks, whole.now.total.clicks) && Inside(part.now.total.impressions, whole.now.total.impressions)
    && Inside(part.before.total.clicks, whole.before.total.clicks) && Inside(part.before.total.impressions, whole.before.total.impressions)
  }

  predicate SubsetFits(part: Feed, whole: Option<Feed>, withheld: bool, told: Figures) {
    if withheld then told == Blank else (whole.Some? ==> PartOf(part, whole.value)) && FiguresFit(part, told)
  }

  datatype Split = Split(total: Option<int>, branded: Option<int>, other: Option<int>, unknown: Option<int>, share: Option<real>, coverage: Option<real>)
  datatype Classes = Measured(branded: Option<int>, other: Option<int>) | Named(visible: int)

  function SplitOf(total: Option<int>, branded: Option<int>, other: Option<int>): Split {
    var open := Split(total, branded, other, None, None, None);
    if total.None? || branded.None? || other.None? then open
    else
      var found := branded.value + other.value;
      if found > total.value then open
      else open.(unknown := Some(total.value - found), share := if found > 0 then Some(branded.value as real / found as real) else None, coverage := if total.value > 0 then Some(found as real / total.value as real) else None)
  }

  predicate SplitFits(total: Option<int>, source: Classes, told: Split) {
    var exact := SplitOf(total, told.branded, told.other);
    told.total == total && told.unknown == exact.unknown && Agrees(told.share, exact.share) && Agrees(told.coverage, exact.coverage)
    && match source
      case Measured(branded, other) => told.branded == branded && told.other == other
      case Named(visible) => told.branded.Some? && told.other.Some? && told.branded.value >= 0 && told.other.value >= 0 && told.branded.value + told.other.value <= visible
  }

  datatype Source = Source(wanted: bool, complete: bool, age: int, limit: Option<int>, told: bool, named: bool)

  predicate StatusFits(s: Source) {
    (s.told ==> s.complete && (s.limit.Some? ==> s.age <= s.limit.value)) && (s.wanted && !s.told ==> s.named)
  }
}
