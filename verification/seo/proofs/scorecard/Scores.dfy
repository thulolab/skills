include "../../specifications/scorecard/Policy.dfy"

module ScoreProperties {
  import opened ScorePolicy

  lemma Smaller(a: set<int>, b: set<int>)
    requires a <= b
    ensures |a| <= |b|
  {
    if a != {} {
      var x :| x in a;
      Smaller(a - {x}, b - {x});
    }
  }

  lemma Parts(a: real, b: real, n: nat)
    requires n > 0
    ensures Over(a + b, n) == Over(a, n) + Over(b, n)
    ensures Over(a - b, n) == Over(a, n) - Over(b, n)
  {
  }

  lemma Grows(a: real, b: real, n: nat)
    requires n > 0 && a <= b
    ensures Over(a, n) <= Over(b, n)
  {
    var part := 1.0 / n as real;
    assert part > 0.0;
    assert (b - a) * part >= 0.0;
  }

  lemma Whole(n: nat)
    requires n > 0
    ensures Over(n as real, n) == 1.0 && Over(0.0, n) == 0.0
  {
  }

  lemma ShareIsAPart(part: set<int>, whole: set<int>)
    requires part <= whole && whole != {}
    ensures 0.0 <= Share(part, whole) <= 1.0
  {
    Smaller(part, whole);
    Grows(0.0, |part| as real, |whole|);
    Grows(|part| as real, |whole| as real, |whole|);
    Whole(|whole|);
  }

  lemma PassesBound(checks: seq<Check>, s: Scope)
    requires AllTested(checks)
    ensures 0.0 <= Passes(checks, s) <= Count(checks, s) as real
  {
    if |checks| > 0 {
      var last := checks[|checks| - 1];
      PassesBound(checks[..|checks| - 1], s);
      if Applies(last, s) {
        ShareIsAPart(Within(Failed(last), s), Within(last.eligible, s));
      }
    }
  }

  lemma SC01_ScoreStaysBetweenZeroAndAHundred(checks: seq<Check>, s: Scope)
    ensures GradeOf(checks, s).Scored? ==> 0.0 <= GradeOf(checks, s).value <= 100.0
  {
    if GradeOf(checks, s).Scored? {
      PassesBound(checks, s);
      var n := Count(checks, s);
      Grows(0.0, Passes(checks, s), n);
      Grows(Passes(checks, s), n as real, n);
      Whole(n);
    }
  }

  lemma SC02_UntestedPageHidesTheScore(checks: seq<Check>, s: Scope, i: nat, page: int)
    requires i < |checks|
    requires checks[i].crashes > 0 || (page in checks[i].eligible && page !in checks[i].evaluated)
    ensures GradeOf(checks, s) == Incomplete
  {
    assert !Tested(checks[i]);
  }

  lemma SC03_NoCheckMeansNoScore(checks: seq<Check>, s: Scope)
    requires AllTested(checks) && forall i :: 0 <= i < |checks| ==> !Applies(checks[i], s)
    ensures GradeOf(checks, s) == Empty
  {
    CountZero(checks, s);
  }

  lemma CountZero(checks: seq<Check>, s: Scope)
    requires forall i :: 0 <= i < |checks| ==> !Applies(checks[i], s)
    ensures Count(checks, s) == 0
  {
    if |checks| > 0 { CountZero(checks[..|checks| - 1], s); }
  }

  function With(c: Check, page: int, fault: int): Check {
    c.(faults := c.faults[page := (if page in c.faults then c.faults[page] else {}) + {fault}])
  }

  lemma Replaced(checks: seq<Check>, s: Scope, i: nat, c: Check)
    requires i < |checks| && c.eligible == checks[i].eligible && Within(Failed(checks[i]), s) <= Within(Failed(c), s)
    ensures Count(checks[i := c], s) == Count(checks, s)
    ensures Passes(checks[i := c], s) <= Passes(checks, s)
    ensures Within(Failed(checks[i]), s) == Within(Failed(c), s) ==> Passes(checks[i := c], s) == Passes(checks, s)
  {
    var n := |checks| - 1;
    var next := checks[i := c];
    if i == n {
      assert next[..n] == checks[..n];
      if Applies(c, s) {
        Smaller(Within(Failed(checks[i]), s), Within(Failed(c), s));
        Grows(|Within(Failed(checks[i]), s)| as real, |Within(Failed(c), s)| as real, |Within(c.eligible, s)|);
      }
    } else {
      assert next[..n] == checks[..n][i := c];
      assert next[n] == checks[n];
      Replaced(checks[..n], s, i, c);
    }
  }

  lemma SC04_NewFailureNeverRaisesAScore(checks: seq<Check>, s: Scope, i: nat, page: int, fault: int)
    requires i < |checks| && GradeOf(checks, s).Scored?
    ensures var after := GradeOf(checks[i := With(checks[i], page, fault)], s);
      after == Incomplete || (after.Scored? && after.value <= GradeOf(checks, s).value)
  {
    var c := With(checks[i], page, fault);
    assert Failed(c) == Failed(checks[i]) + {page};
    Replaced(checks, s, i, c);
    Grows(Passes(checks[i := c], s), Passes(checks, s), Count(checks, s));
  }

  lemma SC05_RepeatedFindingChangesNothing(checks: seq<Check>, s: Scope, i: nat, page: int, fault: int)
    requires i < |checks| && page in Failed(checks[i])
    ensures GradeOf(checks[i := With(checks[i], page, fault)], s) == GradeOf(checks, s)
  {
    var c := With(checks[i], page, fault);
    assert Failed(c) == Failed(checks[i]) + {page};
    assert Failed(c) == Failed(checks[i]);
    Replaced(checks, s, i, c);
    var next := checks[i := c];
    assert Tested(c) <==> Tested(checks[i]);
    if AllTested(checks) {
      forall k | 0 <= k < |next| ensures Tested(next[k]) { if k != i { assert next[k] == checks[k]; } }
    } else {
      var k :| 0 <= k < |checks| && !Tested(checks[k]);
      assert !Tested(next[k]);
    }
  }
}
