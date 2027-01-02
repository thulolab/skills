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

  lemma IdIsListed(list: seq<Run>, id: int)
    ensures id in Ids(list) <==> exists run :: run in list && run.id == id
  {
    var ids := seq(|list|, i requires 0 <= i < |list| => list[i].id);
    if id in Ids(list) { assert id in ids; var i :| 0 <= i < |list| && ids[i] == id; assert list[i] in list; }
    if run :| run in list && run.id == id { var i :| 0 <= i < |list| && list[i] == run; assert ids[i] == id; }
  }

  lemma RUN17_AVanishedRunIsNamed(s: Store, run: Run)
    requires Acceptable(s) && run in s.expected && run.id !in Ids(s.listing) && run.id !in Ids(s.removed)
    ensures run in s.missing
  {
    assert Holds(MissingRule, s) && Holds(ContentRule, s);
    LeftHolds(s.expected, Ids(s.before));
    LeftHolds(s.before, Ids(s.removed));
    if run.id in Ids(s.before) {
      IdIsListed(s.before, run.id);
      var same :| same in s.before && same.id == run.id;
      assert same in s.listing;
      IdIsListed(s.listing, run.id);
    }
  }

  lemma RUN17_AMissingRunIsNotStored(s: Store, run: Run)
    requires Acceptable(s) && run in s.missing
    ensures run.id !in Ids(s.before)
  {
    assert Holds(MissingRule, s);
    LeftHolds(s.expected, Ids(s.before));
  }

  lemma RUN16_TheNextPlaceIsAboveEveryRunEverListed(s: Store, run: Run, now: seq<Run>)
    requires Acceptable(s) && (run in s.before || run in s.expected)
    ensures run.place < PlaceAfter(now, s.top)
  {
    assert Holds(PlaceRule, s);
    var all := s.before + s.expected;
    assert run in all;
    var i :| 0 <= i < |all| && all[i] == run;
    RUN16_APlaceIsNeverGivenAgain(now, s.top);
  }

  lemma RUN20_AChangedRunIsNeverCertifiedAgain(s: Store, was: map<int, int>, news: map<int, int>, listed: set<int>, run: Run)
    requires Acceptable(s) && s.recorded == Kept(was, news, listed) && run in s.listing
    ensures run.id in s.found && run.id in s.recorded && s.found[run.id] == s.recorded[run.id]
    ensures run.id in was ==> s.found[run.id] == was[run.id]
  {
    assert Holds(BytesRule, s);
    var i :| 0 <= i < |s.listing| && s.listing[i] == run;
    assert Untouched(s.recorded, s.found, s.listing[i].id);
  }

  function These(list: seq<Run>): set<Run> { set run | run in list }

  function Names(list: seq<Run>): set<int> { set run | run in list :: run.id }

  lemma RUN19_ARebuildForgetsNothingItCouldRead(was: Store, s: Store, now: seq<Run>)
    requires Acceptable(s) && s.floor >= was.top
    requires These(s.expected) == StillExpected(These(was.missing), These(was.expected), These(was.before), Names(was.removed))
    ensures was.top <= s.top && was.top < PlaceAfter(now, s.top)
    ensures forall run :: run in was.missing ==> run.id in Ids(s.listing) || run.id in Ids(s.removed) || run in s.missing
    ensures forall run :: run in was.before + was.expected && run.id !in Ids(was.removed) ==> run.id in Ids(s.listing) || run.id in Ids(s.removed) || run in s.missing
  {
    assert Holds(PlaceRule, s);
    RUN16_APlaceIsNeverGivenAgain(now, s.top);
    forall run | run in was.missing || (run in was.before + was.expected && run.id !in Ids(was.removed))
      ensures run.id in Ids(s.listing) || run.id in Ids(s.removed) || run in s.missing
    {
      if run.id in Names(was.removed) { IdIsListed(was.removed, run.id); }
      assert run in These(s.expected);
      if run.id !in Ids(s.listing) && run.id !in Ids(s.removed) { RUN17_AVanishedRunIsNamed(s, run); }
    }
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
