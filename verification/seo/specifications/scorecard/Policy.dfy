module ScorePolicy {
  datatype Option<T> = None | Some(value: T)
  datatype Check = Check(id: int, eligible: set<int>, evaluated: set<int>, crashes: nat, faults: map<int, set<int>>)
  datatype Grade = Incomplete | Empty | Scored(value: real)
  datatype Scope = Everywhere | Only(pages: set<int>)

  function Failed(c: Check): set<int> { c.faults.Keys }

  predicate Tested(c: Check) { c.crashes == 0 && c.eligible <= c.evaluated && Failed(c) <= c.eligible }

  function Within(pages: set<int>, s: Scope): set<int> {
    match s
    case Everywhere => pages
    case Only(kept) => pages * kept
  }

  predicate Applies(c: Check, s: Scope) { Within(c.eligible, s) != {} }

  function Over(top: real, n: nat): real
    requires n > 0
  {
    top * (1.0 / n as real)
  }

  function Share(part: set<int>, whole: set<int>): real
    requires whole != {}
  {
    Over(|part| as real, |whole|)
  }

  function PassRate(c: Check, s: Scope): real
    requires Applies(c, s)
  {
    1.0 - Share(Within(Failed(c), s), Within(c.eligible, s))
  }

  function Count(checks: seq<Check>, s: Scope): nat {
    if |checks| == 0 then 0 else Count(checks[..|checks| - 1], s) + (if Applies(checks[|checks| - 1], s) then 1 else 0)
  } by method {
    var k, sum := 0, 0;
    while k < |checks|
      invariant 0 <= k <= |checks|
      invariant sum == Count(checks[..k], s)
    {
      assert checks[..k + 1][..k] == checks[..k];
      if Applies(checks[k], s) { sum := sum + 1; }
      k := k + 1;
    }
    assert checks[..k] == checks;
    return sum;
  }

  function Passes(checks: seq<Check>, s: Scope): real {
    if |checks| == 0 then 0.0
    else Passes(checks[..|checks| - 1], s) + (if Applies(checks[|checks| - 1], s) then PassRate(checks[|checks| - 1], s) else 0.0)
  } by method {
    var k, sum := 0, 0.0;
    while k < |checks|
      invariant 0 <= k <= |checks|
      invariant sum == Passes(checks[..k], s)
    {
      assert checks[..k + 1][..k] == checks[..k];
      if Applies(checks[k], s) { sum := sum + PassRate(checks[k], s); }
      k := k + 1;
    }
    assert checks[..k] == checks;
    return sum;
  }

  predicate AllTested(checks: seq<Check>) { forall i :: 0 <= i < |checks| ==> Tested(checks[i]) }

  function GradeOf(checks: seq<Check>, s: Scope): Grade {
    if !AllTested(checks) then Incomplete
    else if Count(checks, s) == 0 then Empty
    else Scored(100.0 * Over(Passes(checks, s), Count(checks, s)))
  }

  function Repaired(c: Check, cleared: set<int>): set<int> { set p | p in c.faults && c.faults[p] <= cleared }

  function Repairs(checks: seq<Check>, cleared: set<int>): real {
    if |checks| == 0 then 0.0
    else Repairs(checks[..|checks| - 1], cleared) + (if Applies(checks[|checks| - 1], Everywhere) then Share(Repaired(checks[|checks| - 1], cleared), checks[|checks| - 1].eligible) else 0.0)
  } by method {
    var k, sum := 0, 0.0;
    while k < |checks|
      invariant 0 <= k <= |checks|
      invariant sum == Repairs(checks[..k], cleared)
    {
      assert checks[..k + 1][..k] == checks[..k];
      if Applies(checks[k], Everywhere) { sum := sum + Share(Repaired(checks[k], cleared), checks[k].eligible); }
      k := k + 1;
    }
    assert checks[..k] == checks;
    return sum;
  }

  predicate Ready(checks: seq<Check>) { AllTested(checks) && Count(checks, Everywhere) > 0 }

  function GainWhen(ready: bool, checks: seq<Check>, cleared: set<int>): Option<real>
    requires ready ==> Ready(checks)
  {
    if ready then Some(100.0 * Over(Repairs(checks, cleared), Count(checks, Everywhere))) else None
  }

  function Gain(checks: seq<Check>, cleared: set<int>): Option<real> { GainWhen(Ready(checks), checks, cleared) }

  datatype Moves = Moves(pairs: nat, repairs: real, regressions: real)
  datatype Change = Change(raw: Option<real>, matched: Option<real>, residual: Option<real>, repairs: Option<real>, regressions: Option<real>)

  function Both(was: Check, now: Check, s: Scope): set<int> { Within(now.eligible, s) * was.eligible }

  function Mended(was: Check, now: Check, s: Scope): set<int> { Both(was, now, s) * Failed(was) - Failed(now) }

  function Broken(was: Check, now: Check, s: Scope): set<int> { Both(was, now, s) * Failed(now) - Failed(was) }

  function MovesOf(before: map<int, Check>, after: seq<Check>, s: Scope): Moves {
    if |after| == 0 then Moves(0, 0.0, 0.0)
    else
      var rest := MovesOf(before, after[..|after| - 1], s);
      var now := after[|after| - 1];
      if now.id in before && Both(before[now.id], now, s) != {} then
        var was := before[now.id];
        Moves(rest.pairs + 1, rest.repairs + Share(Mended(was, now, s), Both(was, now, s)), rest.regressions + Share(Broken(was, now, s), Both(was, now, s)))
      else rest
  } by method {
    var k := 0;
    var sum := Moves(0, 0.0, 0.0);
    while k < |after|
      invariant 0 <= k <= |after|
      invariant sum == MovesOf(before, after[..k], s)
    {
      assert after[..k + 1][..k] == after[..k];
      var now := after[k];
      if now.id in before && Both(before[now.id], now, s) != {} {
        var was := before[now.id];
        sum := Moves(sum.pairs + 1, sum.repairs + Share(Mended(was, now, s), Both(was, now, s)), sum.regressions + Share(Broken(was, now, s), Both(was, now, s)));
      }
      k := k + 1;
    }
    assert after[..k] == after;
    return sum;
  }

  const Nothing: Change := Change(None, None, None, None, None)

  datatype Earlier = NoBuild | OtherChecks | Build(all: map<int, Check>, checks: seq<Check>)

  function ChangeOf(earlier: Earlier, after: seq<Check>, s: Scope): Change {
    if !earlier.Build? then Nothing
    else
      var now := GradeOf(after, s);
      var then_ := GradeOf(earlier.checks, s);
      if !now.Scored? || !then_.Scored? then Nothing
      else
        var raw := now.value - then_.value;
        var moves := MovesOf(earlier.all, after, s);
        if moves.pairs == 0 then Nothing.(raw := Some(raw))
        else
          var repairs := 100.0 * Over(moves.repairs, moves.pairs);
          var regressions := -100.0 * Over(moves.regressions, moves.pairs);
          Change(Some(raw), Some(repairs + regressions), Some(raw - repairs - regressions), Some(repairs), Some(regressions))
  }

  const Tolerance: real := 0.000000001

  predicate Near(told: real, exact: real) { -Tolerance <= told - exact <= Tolerance }

  predicate Agrees(told: Option<real>, exact: Option<real>) {
    (told.None? && exact.None?) || (told.Some? && exact.Some? && Near(told.value, exact.value))
  }

  function ValueOf(g: Grade): Option<real> { if g.Scored? then Some(g.value) else None }

  predicate SameGrade(told: Grade, exact: Grade) {
    (told.Incomplete? && exact.Incomplete?) || (told.Empty? && exact.Empty?)
    || (told.Scored? && exact.Scored? && Near(told.value, exact.value) && 0.0 <= told.value <= 100.0)
  }

  predicate SameChange(told: Change, exact: Change) {
    Agrees(told.raw, exact.raw) && Agrees(told.matched, exact.matched) && Agrees(told.residual, exact.residual)
    && Agrees(told.repairs, exact.repairs) && Agrees(told.regressions, exact.regressions)
  }
}
