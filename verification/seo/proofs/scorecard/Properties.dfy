include "Gains.dfy"
include "Changes.dfy"
include "Tasks.dfy"
include "Sources.dfy"
include "Links.dfy"
include "Watch.dfy"
include "../../specifications/scorecard/Checker.dfy"

module ScorecardProperties {
  import opened ScorePolicy
  import opened TaskPolicy
  import opened SourcePolicy
  import opened LinkPolicy
  import opened WorkPolicy
  import opened PagePolicy
  import opened ScorecardBoard
  import opened ScorecardClaims
  import opened ScorecardRules
  import opened ScorecardChecker
  import opened ScoreProperties
  import opened GainProperties
  import opened TaskProperties
  import opened LinkProperties
  import opened WatchProperties
  import W = WatchPolicy
  import R = IndexLossReadings
  import S = IndexLossSignals
  import A = IndexLossAnswers

  lemma RP01_PrintedScoreIsTheExactOne(b: Board, c: Category)
    requires Acceptable(b) && b.built && (c == b.technical || c == b.content) && c.told.Some? && c.told.value.Scored?
    ensures GradeOf(c.checks, Everywhere).Scored?
    ensures Near(c.told.value.value, GradeOf(c.checks, Everywhere).value)
    ensures 0.0 <= c.told.value.value <= 100.0
  {
    assert Holds(ScoreRule, b);
  }

  lemma RP02_HalfTestedBuildShowsNoScore(b: Board, c: Category, i: nat, page: int)
    requires Acceptable(b) && b.built && (c == b.technical || c == b.content) && i < |c.checks|
    requires c.checks[i].crashes > 0 || (page in c.checks[i].eligible && page !in c.checks[i].evaluated)
    ensures c.told == Some(Incomplete)
    ensures forall k :: 0 <= k < |c.types| ==> c.types[k].told == Incomplete
  {
    assert Holds(ScoreRule, b) && Holds(TypeRule, b);
    SC02_UntestedPageHidesTheScore(c.checks, Everywhere, i, page);
    forall k | 0 <= k < |c.types| ensures c.types[k].told == Incomplete {
      SC02_UntestedPageHidesTheScore(c.checks, Only(c.types[k].scope), i, page);
    }
  }

  lemma RP03_MissingBuildShowsNoScore(b: Board)
    requires Acceptable(b) && !b.built
    ensures b.technical.told == None && b.content.told == None && b.technical.change == Nothing && b.content.change == Nothing && |b.batches| == 0
  {
    assert Holds(ScoreRule, b) && Holds(ChangeRule, b) && Holds(GainRule, b);
  }

  lemma RP04_EveryCheckedPageIsInAType(b: Board, i: nat, page: int)
    requires Acceptable(b) && b.built && i < |b.content.checks| && page in b.content.checks[i].eligible
    ensures exists k :: 0 <= k < |b.content.types| && page in b.content.types[k].scope
  {
    assert Holds(TypeRule, b);
    TypedHolds(b.content.types, page);
  }

  lemma TypedHolds(types: seq<TypeView>, page: int)
    requires page in Typed(types)
    ensures exists k :: 0 <= k < |types| && page in types[k].scope
  {
    var n := |types| - 1;
    if page !in types[n].scope {
      TypedHolds(types[..n], page);
      var k :| 0 <= k < n && page in types[..n][k].scope;
      assert types[k] == types[..n][k];
    }
  }

  lemma RP05_OtherChecksShowNoChange(b: Board, c: Category)
    requires Acceptable(b) && (c == b.technical || c == b.content) && !c.earlier.Build?
    ensures c.change == Nothing
  {
    assert Holds(ChangeRule, b);
  }

  lemma RP06_TaskNamesItsGain(b: Board, i: nat)
    requires Acceptable(b) && i < |b.tasks| && b.tasks[i].gains.Some?
    ensures var ids, told := Ids(b.tasks[i].findings), b.tasks[i].gains.value;
      (told.technical.Some? ==> Gain(b.technical.checks, ids).Some? && Near(told.technical.value, Gain(b.technical.checks, ids).value))
      && (told.content.Some? ==> Gain(b.content.checks, ids).Some? && Near(told.content.value, Gain(b.content.checks, ids).value))
  {
    assert Holds(GainRule, b);
  }

  lemma RP07_EveryFaultHasATask(b: Board, fault: int)
    requires Acceptable(b) && fault in b.faults
    ensures exists i :: 0 <= i < |b.tasks| && fault in b.tasks[i].findings
  {
    assert Holds(CompleteRule, b);
    TK04_EveryOpenFaultIsInOneTask(b.tasks, b.faults, fault);
  }

  lemma RP08_NothingOpenIsLeftOut(b: Board)
    requires Acceptable(b)
    ensures b.members == b.due
  {
    assert Holds(CompleteRule, b);
  }

  lemma RP09_ClosedOnlyAfterANewTest(b: Board, i: nat)
    requires Acceptable(b) && i < |b.items| && Closed in b.items[i].told
    ensures b.items[i].was.Some? && TestedAgain(b.items[i].was.value) && b.items[i].told == [Closed]
  {
    assert Holds(ItemRule, b);
    assert ItemHolds(b.items[i]);
    TK06_ItemClosesOnlyAfterANewTest(b.items[i].was.value);
  }

  lemma RP10_UnfinishedItemKeepsItsFirstDate(b: Board, i: nat)
    requires Acceptable(b) && i < |b.items| && Carried in b.items[i].told
    ensures b.items[i].kept == Some(b.items[i].since) && |b.items[i].told| == 1
  {
    assert Holds(ItemRule, b);
    assert ItemHolds(b.items[i]);
  }

  lemma RP11_CriticalTasksAreMarked(b: Board, i: nat, route: int)
    requires Acceptable(b) && i < |b.tasks| && route in b.tasks[i].routes && route in b.priority
    ensures b.tasks[i].critical
  {
    assert Holds(TaskRule, b);
    assert FactsHold(SiteOf(b), b.tasks, b.tasks[i]);
  }

  lemma RP12_PendingDomainIsDueForReview(b: Board, i: nat, k: nat)
    requires Acceptable(b) && i < |b.providers| && k < |b.providers[i].domains| && StandingOf(b.providers[i].domains[k], b.limit) == Pending
    ensures k in b.providers[i].queue
  {
    assert Holds(RatingRule, b) && Holds(QueueRule, b);
    LK04_EveryPendingDomainIsInTheQueue(b.providers[i].told, b.providers[i].queue, k);
  }

  lemma RP13_CompleteReportHasNoGap(b: Board, i: nat)
    requires Acceptable(b) && b.whole && i < |b.sources| && b.sources[i].wanted
    ensures b.sources[i].complete && (b.sources[i].limit.Some? ==> b.sources[i].age <= b.sources[i].limit.value) && b.unplanned == 0
  {
    assert Holds(SourceRule, b);
    assert StatusFits(b.sources[i]);
  }

  lemma RP14_AiFiguresAreWithheldOrInsideTheTotal(b: Board)
    requires Acceptable(b) && b.ai.Some? && b.search.Some? && !b.ai.value.withheld
    requires b.ai.value.figures.total.clicks.Some? && b.search.value.feed.now.total.clicks.Some?
    ensures b.ai.value.figures.total.clicks.value <= b.search.value.feed.now.total.clicks.value
  {
    assert Holds(AiRule, b);
  }

  lemma RP15_LostPageIsReportedAndOpenWork(b: Board, base: W.Seen, url: string)
    requires Acceptable(b) && b.watching && b.watch.Some? && W.Baseline(b.watch.value.stored, b.watch.value.day) == R.Some(base)
    requires url in base.pages && base.pages[url] == R.Indexed && url !in b.watch.value.removed && S.Out(W.StateNow(b.watch.value, url))
    ensures b.watch.value.told.verdict == A.InvestigateSite || b.watch.value.told.verdict == A.InvestigatePages
    ensures url in b.watch.value.told.lines && b.watch.value.told.lines[url].class_ == A.Lost && url in b.watch.value.listed
  {
    assert Holds(WatchRule, b) && Holds(LossRule, b);
    WT01_PageThatLeftIsNamedWhateverTheClicks(b.watch.value, base, url);
  }

  lemma RP16_WatchedReportAlwaysAnswers(b: Board)
    requires Acceptable(b) && b.watching
    ensures b.watch.Some?
    ensures b.watch.value.now.None? ==> b.watch.value.told.sample.Unknown? && b.watch.value.told.verdict != A.AllSteady
  {
    assert Holds(WatchRule, b);
    if b.watch.value.now.None? { WT03_NoInspectionOrNoEarlierOneIsNeverSteady(b.watch.value); }
  }

  lemma RP17_LostPageLeavesTheWorkOnlyAfterAReading(b: Board, i: nat)
    requires Acceptable(b) && b.watch.Some? && i < |b.watch.value.waiting| && Closed in b.watch.value.waiting[i].told
    ensures W.StateNow(b.watch.value, b.watch.value.waiting[i].url) == R.Indexed
  {
    assert Holds(LossRule, b);
    WT06_LostPageClosesOnlyWhenReadAsIndexed(b.watch.value, b.watch.value.waiting[i]);
  }

  lemma RP18_NextRunComparesWithAWholeReading(b: Board, base: W.Seen, url: string)
    requires Acceptable(b) && b.watch.Some? && b.watch.value.now.Some? && W.Baseline(b.watch.value.stored, b.watch.value.day) == R.Some(base)
    requires url in base.pages && url !in b.watch.value.removed
    ensures |b.watch.value.next| == 2 && base in b.watch.value.next && (url in b.watch.value.next[1].pages || !b.watch.value.next[1].whole)
  {
    assert Holds(FollowRule, b);
    WT09_FollowedPageIsNeverDropped(b.watch.value, base, url);
  }

  lemma RP19_BlockedPageComesFirst(b: Board, i: nat, j: nat)
    requires Acceptable(b) && i < |b.tasks| && j < |b.tasks| && Blocker in b.tasks[i].grounds && b.tasks[j].tier > 0
    ensures b.tasks[i].tier == 0 && i < j
  {
    assert Holds(TierRule, b) && Holds(OrderRule, b);
    assert TierHolds(b.tasks[i]);
    if j < i { TK02_BlocksComeBeforeEverythingElse(b.tasks, j, i); }
  }

  lemma RP20_OpenItemKeepsItsFirstDate(b: Board, i: nat)
    requires Acceptable(b) && i < |b.items| && Open in b.items[i].told && b.items[i].stays
    ensures b.items[i].kept == Some(b.items[i].since)
  {
    assert Holds(ItemRule, b);
    assert ItemHolds(b.items[i]);
  }

  lemma RP21_EveryDropIsListed(b: Board, k: nat)
    requires Acceptable(b) && k < |Counting(b)| && DropOf(Counting(b)[k]).Some?
    ensures Move(Counting(b)[k].key, DropOf(Counting(b)[k]).value) in b.drops
  {
    assert Holds(DropRule, b);
    DropCounts(Counting(b), k);
  }

  lemma DropCounts(rows: seq<Row>, k: nat)
    requires k < |rows| && DropOf(rows[k]).Some?
    ensures Move(rows[k].key, DropOf(rows[k]).value) in DropsIn(rows)
  {
    var n := |rows| - 1;
    if k < n { assert rows[..n][k] == rows[k]; DropCounts(rows[..n], k); }
  }

  lemma RP22_CollectedPartIsInTheReport(b: Board, i: nat)
    requires Acceptable(b) && i < |b.sections|
    ensures b.sections[i].shown && !b.sections[i].bare ==> b.sections[i].there
    ensures !b.sections[i].shown ==> !b.sections[i].there
  {
    assert Holds(PartRule, b);
  }

  lemma RP23_ReportHasTheSealOfItsRun(b: Board)
    requires Acceptable(b)
    ensures b.told == b.sealed
  {
    assert Holds(SealRule, b);
  }
}
