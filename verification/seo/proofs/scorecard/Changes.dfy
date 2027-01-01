include "Scores.dfy"

module ChangeProperties {
  import opened ScorePolicy
  import opened ScoreProperties

  lemma CH01_PartsAddUpToTheWhole(e: Earlier, after: seq<Check>, s: Scope)
    ensures var c := ChangeOf(e, after, s);
      c.matched.Some? ==> (c.raw.Some? && c.residual.Some? && c.repairs.Some? && c.regressions.Some?
        && c.raw.value == c.matched.value + c.residual.value
        && c.matched.value == c.repairs.value + c.regressions.value)
  {
  }

  lemma CH02_OtherChecksAreNeverCompared(after: seq<Check>, s: Scope)
    ensures ChangeOf(NoBuild, after, s) == Nothing
    ensures ChangeOf(OtherChecks, after, s) == Nothing
  {
  }

  lemma CH03_HalfTestedBuildsAreNeverCompared(e: Earlier, after: seq<Check>, s: Scope)
    requires e.Build? && (!AllTested(after) || !AllTested(e.checks))
    ensures ChangeOf(e, after, s) == Nothing
  {
  }

  lemma StillMoves(before: map<int, Check>, after: seq<Check>, s: Scope)
    requires forall i, p :: 0 <= i < |after| && after[i].id in before && p in Both(before[after[i].id], after[i], s) ==> (p in Failed(before[after[i].id]) <==> p in Failed(after[i]))
    ensures MovesOf(before, after, s).repairs == 0.0 && MovesOf(before, after, s).regressions == 0.0
  {
    if |after| > 0 {
      var n := |after| - 1;
      var now := after[n];
      forall i, p | 0 <= i < n && after[..n][i].id in before && p in Both(before[after[..n][i].id], after[..n][i], s)
        ensures p in Failed(before[after[..n][i].id]) <==> p in Failed(after[..n][i])
      {
        assert after[..n][i] == after[i];
      }
      StillMoves(before, after[..n], s);
      if now.id in before {
        var was := before[now.id];
        assert forall p :: p in Both(was, now, s) ==> (p in Failed(was) <==> p in Failed(now));
        assert Mended(was, now, s) == {};
        assert Broken(was, now, s) == {};
        if Both(was, now, s) != {} { Whole(|Both(was, now, s)|); }
      }
    }
  }

  lemma CH04_PagesThatComeOrGoAreNoRepair(e: Earlier, after: seq<Check>, s: Scope)
    requires e.Build? && ChangeOf(e, after, s).matched.Some?
    requires forall i, p :: 0 <= i < |after| && after[i].id in e.all && p in Both(e.all[after[i].id], after[i], s) ==> (p in Failed(e.all[after[i].id]) <==> p in Failed(after[i]))
    ensures ChangeOf(e, after, s).matched == Some(0.0)
  {
    StillMoves(e.all, after, s);
  }

  ghost predicate SamePages(was: Check, now: Check, s: Scope) {
    was.id == now.id && was.eligible == now.eligible && Within(Failed(was), s) <= Within(was.eligible, s) && Within(Failed(now), s) <= Within(now.eligible, s)
  }

  lemma Balance(a: set<int>, b: set<int>)
    ensures |a| + |b - a| == |b| + |a - b|
  {
    assert a == (a * b) + (a - b);
    assert b == (a * b) + (b - a);
  }

  lemma OneMove(was: Check, now: Check, s: Scope)
    requires SamePages(was, now, s)
    ensures Both(was, now, s) == Within(now.eligible, s) == Within(was.eligible, s)
    ensures Applies(now, s) <==> Applies(was, s)
    ensures Applies(now, s) ==> Share(Mended(was, now, s), Both(was, now, s)) - Share(Broken(was, now, s), Both(was, now, s)) == PassRate(now, s) - PassRate(was, s)
  {
    var whole := Within(now.eligible, s);
    assert Both(was, now, s) == whole;
    if whole != {} {
      var f, g := Within(Failed(was), s), Within(Failed(now), s);
      assert Mended(was, now, s) == f - g;
      assert Broken(was, now, s) == g - f;
      Balance(f, g);
      Parts(|f - g| as real, |g - f| as real, |whole|);
      Parts(|f| as real, |g| as real, |whole|);
    }
  }

  lemma SameMoves(before: map<int, Check>, was: seq<Check>, after: seq<Check>, s: Scope)
    requires |was| == |after|
    requires forall i :: 0 <= i < |after| ==> after[i].id in before && before[after[i].id] == was[i] && SamePages(was[i], after[i], s)
    ensures MovesOf(before, after, s).pairs == Count(after, s) == Count(was, s)
    ensures MovesOf(before, after, s).repairs - MovesOf(before, after, s).regressions == Passes(after, s) - Passes(was, s)
  {
    if |after| > 0 {
      var n := |after| - 1;
      assert forall i :: 0 <= i < n ==> after[..n][i] == after[i] && was[..n][i] == was[i];
      SameMoves(before, was[..n], after[..n], s);
      OneMove(was[n], after[n], s);
    }
  }

  lemma Scaled(a: real, b: real, c: real, e: real, n: nat)
    requires n > 0 && a - b == c - e
    ensures 100.0 * Over(a, n) + -100.0 * Over(b, n) == 100.0 * Over(c, n) - 100.0 * Over(e, n)
  {
    Parts(a, b, n);
    Parts(c, e, n);
  }

  lemma CH05_SamePagesLeaveNothingUnexplained(e: Earlier, after: seq<Check>, s: Scope)
    requires e.Build? && ChangeOf(e, after, s).matched.Some? && |e.checks| == |after|
    requires forall i :: 0 <= i < |after| ==> after[i].id in e.all && e.all[after[i].id] == e.checks[i] && SamePages(e.checks[i], after[i], s)
    ensures ChangeOf(e, after, s).residual == Some(0.0)
  {
    SameMoves(e.all, e.checks, after, s);
    var moves := MovesOf(e.all, after, s);
    Scaled(moves.repairs, moves.regressions, Passes(after, s), Passes(e.checks, s), moves.pairs);
  }
}
