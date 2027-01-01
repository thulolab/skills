include "Properties.dfy"
include "../../specifications/run-store/Checker.dfy"

module StoreProperties {
  import opened RunPolicy
  import opened RunChecker
  import opened RunProperties

  lemma Carries(a: Run, b: Run, c: Run)
    requires a.place >= 0 && b.place >= 0 && c.place >= 0 && Before(a, b) && Before(b, c)
    ensures Before(a, c)
  {
  }

  lemma SortedIsInOrder(list: seq<Run>)
    requires Sorted(list)
    ensures InOrder(list)
  {
    forall i, j | 0 <= i < j < |list| ensures Before(list[i], list[j]) { Reaches(list, i, j); }
  }

  lemma Reaches(list: seq<Run>, i: int, j: int)
    requires Sorted(list) && 0 <= i < j < |list|
    ensures Before(list[i], list[j])
    decreases j - i
  {
    if i + 1 < j { Reaches(list, i, j - 1); Carries(list[i], list[j - 1], list[j]); }
  }

  lemma LeftHolds(list: seq<Run>, gone: multiset<int>)
    ensures forall run :: run in Left(list, gone) <==> run in list && run.id !in gone
  {
    if |list| > 0 {
      LeftHolds(list[..|list| - 1], gone);
      assert list == list[..|list| - 1] + [list[|list| - 1]];
    }
  }

  lemma RUN11_OnlyOldRunsWentAway(s: Store, i: int)
    requires Acceptable(s) && s.keep >= 1 && 0 <= i < |s.before| && i >= |s.before| - s.keep
    ensures s.before[i] !in s.removed
  {
    assert Holds(OrderRule, s) && Holds(PruneRule, s);
    SortedIsInOrder(s.before);
    RUN08_NewestRunsStay(s.before, s.keep, s.needed, i);
  }

  lemma RUN12_NoRunIsMissingWithoutAReason(s: Store, run: Run)
    requires Acceptable(s) && run in s.before && run.id !in Ids(s.removed)
    ensures run in s.listing
  {
    assert Holds(ContentRule, s);
    LeftHolds(s.before, Ids(s.removed));
  }

  lemma RUN13_HistoryNamesOnlyStoredRuns(s: Store, i: int)
    requires Acceptable(s) && 0 <= i < |s.references|
    ensures s.references[i] in Ids(s.listing)
  {
    assert Holds(ReferenceRule, s);
  }

  lemma RUN14_LatestIsTheLastStoredRun(s: Store)
    requires Acceptable(s) && |s.listing| > 0
    ensures s.latest == Some(s.listing[|s.listing| - 1].id)
  {
    assert Holds(LatestRule, s);
  }

  lemma RUN15_JobCountsOnlyAfterASuccessfulRun(s: Store, i: int)
    requires Acceptable(s) && 0 <= i < |s.jobs| && s.jobs[i].date.Some? && s.jobs[i].date.value >= s.since
    ensures s.jobs[i].done.Some? && s.jobs[i].done.value.code == 0 && s.jobs[i].done.value.started == s.jobs[i].date.value
  {
    assert Holds(JobRule, s);
  }
}
