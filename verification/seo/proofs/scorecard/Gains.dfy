include "Scores.dfy"

module GainProperties {
  import opened ScorePolicy
  import opened ScoreProperties

  function Mend(c: Check, cleared: set<int>): Check { c.(faults := map p | p in c.faults && !(c.faults[p] <= cleared) :: c.faults[p] - cleared) }

  function MendAll(checks: seq<Check>, cleared: set<int>): seq<Check> {
    seq(|checks|, i requires 0 <= i < |checks| => Mend(checks[i], cleared))
  }

  lemma MendedFails(c: Check, cleared: set<int>)
    ensures Failed(Mend(c, cleared)) == Failed(c) - Repaired(c, cleared)
    ensures Repaired(c, cleared) <= Failed(c)
  {
  }

  lemma MendedPasses(checks: seq<Check>, cleared: set<int>)
    requires AllTested(checks)
    ensures AllTested(MendAll(checks, cleared))
    ensures Count(MendAll(checks, cleared), Everywhere) == Count(checks, Everywhere)
    ensures Passes(MendAll(checks, cleared), Everywhere) == Passes(checks, Everywhere) + Repairs(checks, cleared)
  {
    var next := MendAll(checks, cleared);
    forall i | 0 <= i < |next| ensures Tested(next[i]) { MendedFails(checks[i], cleared); assert Tested(checks[i]); }
    if |checks| > 0 {
      var n := |checks| - 1;
      var last := checks[n];
      assert next[..n] == MendAll(checks[..n], cleared);
      MendedPasses(checks[..n], cleared);
      MendedFails(last, cleared);
      if Applies(last, Everywhere) {
        var gone := Repaired(last, cleared);
        assert |Failed(last) - gone| == |Failed(last)| - |gone|;
        Parts(|Failed(last)| as real, |gone| as real, |last.eligible|);
      }
    }
  }

  lemma SC06_GainIsWhatTheScoreRises(checks: seq<Check>, cleared: set<int>)
    requires GradeOf(checks, Everywhere).Scored?
    ensures GradeOf(MendAll(checks, cleared), Everywhere).Scored?
    ensures Gain(checks, cleared).Some?
    ensures Gain(checks, cleared).value == GradeOf(MendAll(checks, cleared), Everywhere).value - GradeOf(checks, Everywhere).value
  {
    MendedPasses(checks, cleared);
    Parts(Passes(checks, Everywhere), Repairs(checks, cleared), Count(checks, Everywhere));
  }

  lemma RepairsPositive(checks: seq<Check>, cleared: set<int>)
    ensures Repairs(checks, cleared) >= 0.0
  {
    if |checks| > 0 {
      var last := checks[|checks| - 1];
      RepairsPositive(checks[..|checks| - 1], cleared);
      if Applies(last, Everywhere) { Grows(0.0, |Repaired(last, cleared)| as real, |last.eligible|); }
    }
  }

  lemma SC07_GainNeverPassesWhatIsMissing(checks: seq<Check>, cleared: set<int>)
    requires GradeOf(checks, Everywhere).Scored?
    ensures 0.0 <= Gain(checks, cleared).value <= 100.0 - GradeOf(checks, Everywhere).value
  {
    SC06_GainIsWhatTheScoreRises(checks, cleared);
    SC01_ScoreStaysBetweenZeroAndAHundred(MendAll(checks, cleared), Everywhere);
    RepairsPositive(checks, cleared);
    Grows(0.0, Repairs(checks, cleared), Count(checks, Everywhere));
  }

  lemma SC08_PageCountsOnlyWhenAllItsFaultsAreCleared(c: Check, cleared: set<int>, page: int, fault: int)
    requires page in c.faults && fault in c.faults[page] && fault !in cleared
    ensures page !in Repaired(c, cleared)
  {
  }

  lemma SC09_UntestedCategoryHasNoGain(checks: seq<Check>, cleared: set<int>)
    requires !AllTested(checks)
    ensures Gain(checks, cleared) == None
  {
  }
}
