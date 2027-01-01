include "../../specifications/budget/Policy.dfy"

module BudgetProperties {
  import opened BudgetPolicy

  lemma TotalOfJoined(a: seq<Call>, b: seq<Call>, w: nat)
    ensures Total(a + b, w) == Total(a, w) + Total(b, w)
  {
    if |b| == 0 { assert a + b == a; }
    else {
      assert (a + b)[..|a + b| - 1] == a + b[..|b| - 1];
      TotalOfJoined(a, b[..|b| - 1], w);
    }
  }

  lemma TotalOfOne(c: Call, w: nat)
    ensures Total([c], w) == Liability(c, w)
  {
    assert [c][..0] == [];
    assert Total([], w) == 0;
  }

  lemma TotalAround(calls: seq<Call>, i: nat, c: Call, w: nat)
    requires i < |calls|
    ensures Total(calls[i := c], w) == Total(Others(calls, i), w) + Liability(c, w)
    ensures Total(calls, w) == Total(Others(calls, i), w) + Liability(calls[i], w)
  {
    assert calls[i := c] == calls[..i] + ([c] + calls[i + 1..]);
    assert calls == calls[..i] + ([calls[i]] + calls[i + 1..]);
    TotalOfJoined(calls[..i], [c] + calls[i + 1..], w);
    TotalOfJoined([c], calls[i + 1..], w);
    TotalOfJoined(calls[..i], [calls[i]] + calls[i + 1..], w);
    TotalOfJoined([calls[i]], calls[i + 1..], w);
    TotalOfJoined(calls[..i], calls[i + 1..], w);
    TotalOfOne(c, w);
    TotalOfOne(calls[i], w);
  }

  lemma SpentAfterSending(attempts: seq<Attempt>, a: Attempt)
    ensures Spent(attempts + [a]) == Spent(attempts) + CostOf(a)
  {
    assert (attempts + [a])[..|attempts|] == attempts;
  }

  lemma SpentAround(attempts: seq<Attempt>, j: nat, a: Attempt)
    requires j < |attempts|
    ensures Spent(attempts[j := a]) + CostOf(attempts[j]) == Spent(attempts) + CostOf(a)
  {
    var last := |attempts| - 1;
    if j == last { assert attempts[j := a][..last] == attempts[..last]; }
    else {
      assert attempts[j := a][..last] == attempts[..last][j := a];
      SpentAround(attempts[..last], j, a);
    }
  }

  lemma BUD01_AdmittedAskFitsTheCap(calls: seq<Call>, i: nat, t: Terms)
    requires i <= |calls| && t.tries >= 1
    requires Admission(calls, i, t).Ok?
    ensures Total(Begin(calls, i, t), t.window) <= t.cap
  {
    var need := Needed(calls, i, t);
    if i == |calls| {
      var made := Call(false, need, [Sent(t)]);
      assert Spent([Sent(t)]) == t.perCall by { SpentAfterSending([], Sent(t)); assert [] + [Sent(t)] == [Sent(t)]; }
      assert t.perCall * t.tries == t.perCall + t.perCall * (t.tries - 1);
      TotalOfJoined(calls, [made], t.window);
      TotalOfOne(made, t.window);
    } else {
      SpentAfterSending(calls[i].attempts, Sent(t));
      TotalAround(calls, i, Call(false, need, calls[i].attempts + [Sent(t)]), t.window);
    }
  }

  lemma BUD02_EverySentAskIsHeldFirst(calls: seq<Call>, i: nat, t: Terms)
    requires i <= |calls| && Admission(calls, i, t).Ok?
    ensures i < |Begin(calls, i, t)|
    ensures var c := Begin(calls, i, t)[i]; |c.attempts| >= 1 && c.attempts[|c.attempts| - 1] == Sent(t)
    ensures Sent(t).hold == t.perCall && !Sent(t).known
  {
  }

  lemma BUD03_NoAttemptDisappears(calls: seq<Call>, i: nat, t: Terms)
    requires i <= |calls|
    ensures |calls| <= |Begin(calls, i, t)|
    ensures forall k | 0 <= k < |calls| :: calls[k].attempts <= Begin(calls, i, t)[k].attempts
  {
  }

  lemma BUD04_UnknownBillCountsAtAnyAge(c: Call, j: nat, days: nat, w: nat)
    requires j < |c.attempts| && !c.attempts[j].known && !c.attempts[j].free
    ensures Live(Later(c, days), w)
    ensures Liability(Later(c, days), w) >= c.attempts[j].hold
  {
    var late := Later(c, days);
    assert Counts(late.attempts[j], w);
    SpentCoversEach(late.attempts, j);
  }

  lemma SpentCoversEach(attempts: seq<Attempt>, j: nat)
    requires j < |attempts|
    ensures Spent(attempts) >= CostOf(attempts[j])
  {
    if j < |attempts| - 1 { SpentCoversEach(attempts[..|attempts| - 1], j); }
  }

  lemma BUD05_BillInsideTheHoldNeverRaisesTheTotal(calls: seq<Call>, i: nat, j: nat, charge: nat, done: bool, w: nat)
    requires i < |calls| && j < |calls[i].attempts|
    requires var a := calls[i].attempts[j]; !a.known && !a.free && charge <= a.hold
    ensures Total(calls[i := Finish(calls[i], j, charge, done)], w) <= Total(calls, w)
  {
    var next := Finish(calls[i], j, charge, done);
    assert Counts(calls[i].attempts[j], w);
    SpentAround(calls[i].attempts, j, next.attempts[j]);
    TotalAround(calls, i, next, w);
  }

  lemma BUD06_BillAboveTheHoldStopsEveryAsk(calls: seq<Call>, i: nat, j: nat, charge: nat, done: bool, k: nat, t: Terms)
    requires i < |calls| && j < |calls[i].attempts| && k <= |calls|
    requires charge > calls[i].attempts[j].hold && !calls[i].attempts[j].confirmed
    ensures var after := calls[i := Finish(calls[i], j, charge, done)]; Admission(after, k, t) == Halt && Begin(after, k, t) == after
  {
    var after := calls[i := Finish(calls[i], j, charge, done)];
    assert Over(after[i].attempts[j]);
    assert Overrun(after[i]);
  }

  lemma BUD07_BillIsRecordedAsItIs(c: Call, j: nat, charge: nat, done: bool)
    requires j < |c.attempts|
    ensures CostOf(Finish(c, j, charge, done).attempts[j]) == charge
    ensures Spent(Finish(c, j, charge, done).attempts) >= charge
  {
    SpentCoversEach(Finish(c, j, charge, done).attempts, j);
  }

  lemma BUD08_PassedCapAllowsNothing(calls: seq<Call>, i: nat, t: Terms)
    requires i <= |calls| && t.tries >= 1 && Total(calls, t.window) > t.cap
    ensures !Admission(calls, i, t).Ok?
  {
    if i < |calls| { TotalAround(calls, i, calls[i], t.window); }
  }

  lemma BUD09_OpenAskIsNotSentAgain(calls: seq<Call>, i: nat, t: Terms)
    requires i < |calls| && (Open(calls[i]) || calls[i].settled)
    ensures Begin(calls, i, t) == calls
  {
  }

  lemma LaterNeverCostsMore(c: Call, days: nat, w: nat)
    ensures Liability(Later(c, days), w) <= Liability(c, w)
  {
    var late := Later(c, days);
    SpentSameLater(c.attempts, late.attempts);
    if Live(late, w) {
      var i :| 0 <= i < |late.attempts| && Counts(late.attempts[i], w);
      assert Counts(c.attempts[i], w);
    }
  }

  lemma SpentSameLater(a: seq<Attempt>, b: seq<Attempt>)
    requires |a| == |b| && forall k | 0 <= k < |a| :: CostOf(a[k]) == CostOf(b[k])
    ensures Spent(a) == Spent(b)
  {
    if |a| > 0 { SpentSameLater(a[..|a| - 1], b[..|b| - 1]); }
  }

  lemma BUD10_TimeNeverRaisesTheTotal(calls: seq<Call>, late: seq<Call>, days: nat, w: nat)
    requires |late| == |calls| && forall k | 0 <= k < |calls| :: late[k] == Later(calls[k], days)
    ensures Total(late, w) <= Total(calls, w)
  {
    if |calls| > 0 {
      LaterNeverCostsMore(calls[|calls| - 1], days, w);
      BUD10_TimeNeverRaisesTheTotal(calls[..|calls| - 1], late[..|calls| - 1], days, w);
    }
  }

  datatype Event = Ask(i: nat) | Bill(i: nat, j: nat, charge: nat, done: bool) | Wait(days: nat)

  function After(calls: seq<Call>, e: Event, t: Terms): seq<Call> {
    match e
    case Ask(i) => if i <= |calls| then Begin(calls, i, t) else calls
    case Bill(i, j, charge, done) =>
      if i < |calls| && j < |calls[i].attempts| && !calls[i].attempts[j].known && !calls[i].attempts[j].free && charge <= calls[i].attempts[j].hold
      then calls[i := Finish(calls[i], j, charge, done)] else calls
    case Wait(days) => seq(|calls|, k requires 0 <= k < |calls| => Later(calls[k], days))
  }
  function Run(calls: seq<Call>, events: seq<Event>, t: Terms): seq<Call> {
    if |events| == 0 then calls else After(Run(calls, events[..|events| - 1], t), events[|events| - 1], t)
  }

  lemma BUD11_AnyOrderOfAsksBillsAndWaitsStaysInsideTheCap(events: seq<Event>, t: Terms)
    requires t.tries >= 1
    ensures Total(Run([], events, t), t.window) <= t.cap
  {
    if |events| > 0 {
      BUD11_AnyOrderOfAsksBillsAndWaitsStaysInsideTheCap(events[..|events| - 1], t);
      var before := Run([], events[..|events| - 1], t);
      match events[|events| - 1]
      case Ask(i) => if i <= |before| && Admission(before, i, t).Ok? { BUD01_AdmittedAskFitsTheCap(before, i, t); }
      case Bill(i, j, charge, done) =>
        if i < |before| && j < |before[i].attempts| && !before[i].attempts[j].known && !before[i].attempts[j].free && charge <= before[i].attempts[j].hold {
          BUD05_BillInsideTheHoldNeverRaisesTheTotal(before, i, j, charge, done, t.window);
        }
      case Wait(days) => BUD10_TimeNeverRaisesTheTotal(before, After(before, Wait(days), t), days, t.window);
    }
  }

  lemma BUD16_AnAskOnceShownStaysCounted(before: Call, after: Call, i: nat, w: nat)
    requires KeptCall(before, after) && i < |before.attempts|
    ensures i < |after.attempts|
    ensures !before.attempts[i].known && !after.attempts[i].known && !after.attempts[i].free ==> Liability(after, w) >= before.attempts[i].hold
    ensures before.attempts[i].known && !after.attempts[i].confirmed ==> after.attempts[i].known && after.attempts[i].charge == before.attempts[i].charge
  {
    assert KeptAsk(before.attempts[i], after.attempts[i]);
    if !after.attempts[i].known && !after.attempts[i].free {
      assert Counts(after.attempts[i], w);
      SpentCoversEach(after.attempts, i);
    }
  }

  lemma BUD16_ASettledAskStaysSettled(before: Call, after: Call)
    requires KeptCall(before, after)
    ensures before.settled ==> after.settled
    ensures before.reserved <= after.reserved
  {
  }

  lemma BUD16_TheLedgerItselfNeverLosesOne(calls: seq<Call>, i: nat, t: Terms, k: nat)
    requires i <= |calls| && k < |calls|
    ensures KeptCall(calls[k], Begin(calls, i, t)[k])
  {
  }

  lemma BUD16_ABillLosesNothing(c: Call, j: nat, charge: nat, done: bool, days: nat)
    requires j < |c.attempts| && !c.attempts[j].known
    ensures KeptCall(c, Finish(c, j, charge, done)) && KeptCall(c, Later(c, days))
  {
  }

  lemma BUD16_KeptOverManyStatements(a: Call, b: Call, c: Call)
    requires KeptCall(a, b) && KeptCall(b, c)
    ensures |a.attempts| <= |c.attempts| && a.reserved <= c.reserved && (a.settled ==> c.settled)
    ensures forall i | 0 <= i < |a.attempts| :: a.attempts[i].hold == c.attempts[i].hold && (a.attempts[i].known ==> c.attempts[i].known)
  {
    forall i | 0 <= i < |a.attempts| ensures a.attempts[i].hold == c.attempts[i].hold && (a.attempts[i].known ==> c.attempts[i].known) {
      assert KeptAsk(a.attempts[i], b.attempts[i]) && KeptAsk(b.attempts[i], c.attempts[i]);
    }
  }
}
