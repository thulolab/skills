include "Gains.dfy"
include "Changes.dfy"
include "Tasks.dfy"
include "Sources.dfy"
include "Links.dfy"
include "../../specifications/scorecard/Checker.dfy"

module ScorecardProperties {
  import opened ScorePolicy
  import opened TaskPolicy
  import opened SourcePolicy
  import opened LinkPolicy
  import opened WorkPolicy
  import opened PagePolicy
  import opened ScorecardBoard
  import opened ScorecardRules
  import opened ScorecardChecker
  import opened ScoreProperties
  import opened GainProperties
  import opened TaskProperties
  import opened LinkProperties

  lemma RP01_PrintedScoreIsTheExactOne(b: Board)
    requires Acceptable(b) && b.built && b.content.told.Some? && b.content.told.value.Scored?
    ensures GradeOf(b.content.checks, Everywhere).Scored?
    ensures Near(b.content.told.value.value, GradeOf(b.content.checks, Everywhere).value)
    ensures 0.0 <= b.content.told.value.value <= 100.0
  {
    assert Holds(ScoreRule, b);
  }

  lemma RP02_HalfTestedBuildShowsNoScore(b: Board, i: nat, page: int)
    requires Acceptable(b) && b.built && i < |b.technical.checks|
    requires b.technical.checks[i].crashes > 0 || (page in b.technical.checks[i].eligible && page !in b.technical.checks[i].evaluated)
    ensures b.technical.told == Some(Incomplete)
    ensures forall k :: 0 <= k < |b.technical.types| ==> b.technical.types[k].told == Incomplete
  {
    assert Holds(ScoreRule, b) && Holds(TypeRule, b);
    SC02_UntestedPageHidesTheScore(b.technical.checks, Everywhere, i, page);
    forall k | 0 <= k < |b.technical.types| ensures b.technical.types[k].told == Incomplete {
      SC02_UntestedPageHidesTheScore(b.technical.checks, Only(b.technical.types[k].scope), i, page);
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

  lemma RP05_OtherChecksShowNoChange(b: Board)
    requires Acceptable(b) && !b.content.earlier.Build?
    ensures b.content.change == Nothing
  {
    assert Holds(ChangeRule, b);
  }

  lemma RP06_TaskNamesItsGain(b: Board, i: nat)
    requires Acceptable(b) && i < |b.tasks| && b.tasks[i].gains.Some? && b.tasks[i].gains.value.content.Some?
    ensures var ids := Ids(b.tasks[i].findings);
      Gain(b.content.checks, ids).Some? && Near(b.tasks[i].gains.value.content.value, Gain(b.content.checks, ids).value)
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
}
