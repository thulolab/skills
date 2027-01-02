include "../../specifications/run-store/Policy.dfy"

module RunProperties {
  import opened RunPolicy

  lemma RUN02_NextPlaceIsAboveEveryPlace(list: seq<Run>)
    ensures forall i :: 0 <= i < |list| ==> list[i].place < NextPlace(list)
  {
    if |list| > 0 {
      RUN02_NextPlaceIsAboveEveryPlace(list[..|list| - 1]);
      assert forall i :: 0 <= i < |list| - 1 ==> list[i] == list[..|list| - 1][i];
    }
  }

  lemma RUN16_APlaceIsNeverGivenAgain(list: seq<Run>, top: int)
    ensures top < PlaceAfter(list, top) && 1 <= PlaceAfter(list, top)
    ensures forall i :: 0 <= i < |list| ==> list[i].place < PlaceAfter(list, top)
  {
    RUN02_NextPlaceIsAboveEveryPlace(list);
  }

  lemma RUN18_StoredRunsNeedTheirHistory(found: Found, stored: int, placed: bool, tied: bool)
    requires stored != 0 && StartFrom(found, stored, placed, tied) !in {Rebuild, Migrate}
    ensures found == Sealed || (found == Older && !placed && tied)
  {
  }

  lemma RUN03_LastStoredIsLastInOrder(list: seq<Run>, top: int, id: int, second: int)
    requires InOrder(list)
    ensures InOrder(list + [Run(id, PlaceAfter(list, top), second)])
  {
    RUN02_NextPlaceIsAboveEveryPlace(list);
  }

  lemma RUN10_ClockCannotChangeLatest(list: seq<Run>, other: seq<Run>, i: int)
    requires InOrder(list) && InOrder(other) && |list| == |other| > 0
    requires forall k :: 0 <= k < |list| ==> list[k].place == other[k].place > 0
    requires 0 <= i < |list| - 1
    ensures list[i].place < list[|list| - 1].place
    ensures other[i].place < other[|other| - 1].place
  {
    assert Before(list[i], list[|list| - 1]);
    assert Before(other[i], other[|other| - 1]);
  }

  lemma RemovedCameFromOld(past: seq<Run>, first: Run, needed: set<int>, run: Run)
    requires run in Remove(past, first, needed)
    ensures run in past && run.id !in needed && !Unsure(run, first)
  {
    var last := past[|past| - 1];
    if run != last || last.id in needed || Unsure(last, first) {
      RemovedCameFromOld(past[..|past| - 1], first, needed, run);
    }
  }

  lemma RUN07_NeededRunsStay(list: seq<Run>, keep: int, needed: set<int>, run: Run)
    requires run in Doomed(list, keep, needed)
    ensures run.id !in needed
    ensures run in list
  {
    RemovedCameFromOld(list[..|list| - keep], list[|list| - keep], needed, run);
  }

  lemma RUN08_NewestRunsStay(list: seq<Run>, keep: int, needed: set<int>, i: int)
    requires InOrder(list) && keep >= 1 && 0 <= i < |list| && i >= |list| - keep
    ensures list[i] !in Doomed(list, keep, needed)
  {
    if list[i] in Doomed(list, keep, needed) {
      var past := list[..|list| - keep];
      RemovedCameFromOld(past, list[|list| - keep], needed, list[i]);
      var k :| 0 <= k < |past| && past[k] == list[i];
      assert Before(list[k], list[i]);
    }
  }

  lemma RUN08_UnknownOrderIsNeverCut(list: seq<Run>, keep: int, needed: set<int>, run: Run, i: int)
    requires InOrder(list) && keep >= 1 && |list| - keep <= i < |list| && i >= 0
    requires run in Doomed(list, keep, needed) && run.place == 0 && list[i].place == 0
    ensures run.second != list[i].second
  {
    var cut := |list| - keep;
    RemovedCameFromOld(list[..cut], list[cut], needed, run);
    var k :| 0 <= k < cut && list[..cut][k] == run;
    assert Before(list[k], list[cut]);
    if i > cut {
      assert Before(list[cut], list[i]);
    }
  }
}
