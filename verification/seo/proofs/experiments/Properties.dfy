include "../../specifications/experiments/Policy.dfy"

module ExperimentProperties {
  import opened ExperimentPolicy
  import Pages = OpportunityPages

  ghost predicate Shows(q: Request, e: Record, k: int)
  {
    0 <= k < |Pages.Merge(q.source.rows)| && Pages.Shown(Pages.Merge(q.source.rows)[k]).url == e.url
  }

  ghost predicate Open(p: Pages.Page)
  {
    p.clicks == 0 && p.impressions >= 50 && p.num <= 20 * p.den
  }

  lemma EXP01_OnlyAnEligiblePageOpens(q: Request, e: Record)
    requires Acceptable(q, e)
    ensures exists k :: Shows(q, e, k) && Open(Pages.Shown(Pages.Merge(q.source.rows)[k]))
  {
    assert Holds(ListHolds, q, e) && Holds(Eligible, q, e);
    assert List.Holds(List.SourceKept, q.source, q.listed) && List.Holds(List.TitleRule, q.source, q.listed);
    var i :| 0 <= i < |q.listed.entries| && q.listed.entries[i].page.url == e.url && q.listed.entries[i].action == List.ReviewTitle;
    var sums := Pages.Merge(q.source.rows);
    assert List.Backed(q.listed.entries[i], sums);
    var k :| 0 <= k < |sums| && Pages.Same(q.listed.entries[i].page, Pages.Shown(sums[k]));
    assert List.Judge(sums[k]) == List.ReviewTitle;
    assert Shows(q, e, k);
  }

  lemma EXP01_AnotherPageOfTheSameNameCannotHelp(q: Request, e: Record, k: int)
    requires Acceptable(q, e) && Shows(q, e, k)
    ensures Open(Pages.Shown(Pages.Merge(q.source.rows)[k]))
  {
    EXP01_OnlyAnEligiblePageOpens(q, e);
    assert List.Holds(List.ExportValid, q.source, q.listed) by { assert Holds(ListHolds, q, e); }
    var chosen :| Shows(q, e, chosen) && Open(Pages.Shown(Pages.Merge(q.source.rows)[chosen]));
    assert chosen == k;
  }

  lemma EXP02_ARefusedListOpensNothing(q: Request, e: Record)
    requires !List.Acceptable(q.source, q.listed)
    ensures !Acceptable(q, e)
  {
    assert !Holds(ListHolds, q, e);
  }

  lemma EXP03_BaselineEndsBeforeTheChange(q: Request, e: Record, day: int)
    requires Acceptable(q, e) && e.baselineStart <= day <= e.baselineEnd
    ensures day < e.start
    ensures e.baselineStart == q.listed.start && e.baselineEnd == q.listed.end
  {
    assert Holds(BaselineKept, q, e) && Holds(BaselineFirst, q, e);
  }

  lemma EXP04_BaselineIsRecent(q: Request, e: Record)
    requires Acceptable(q, e)
    ensures 1 <= e.start - e.baselineEnd <= 10
  {
    assert Holds(BaselineKept, q, e) && Holds(BaselineFirst, q, e) && Holds(BaselineRecent, q, e);
  }

  lemma EXP05_ReviewFollowsTheMeasuredDays(q: Request, e: Record, day: int)
    requires Acceptable(q, e) && e.start <= day < e.start + 28
    ensures e.review > day && e.review > e.start
  {
    assert Holds(ReviewDue, q, e);
  }

  ghost function Weekday(first: int, weekday: int): set<int>
  {
    set day | first <= day < first + 28 && day % 7 == weekday
  }

  lemma FourOfEachWeekday(first: int, weekday: int)
    requires 0 <= weekday < 7
    ensures |Weekday(first, weekday)| == 4
  {
    var one := first + (weekday - first) % 7;
    var four := {one, one + 7, one + 14, one + 21};
    assert one % 7 == weekday;
    forall day ensures day in Weekday(first, weekday) <==> day in four {
      if first <= day < first + 28 && day % 7 == weekday {
        assert (day - one) % 7 == 0;
        assert day == one + 7 * ((day - one) / 7);
        assert 0 <= (day - one) / 7 <= 3;
      }
    }
    assert Weekday(first, weekday) == four;
  }

  lemma EXP06_PeriodsAreComparable(q: Request, e: Record, weekday: int)
    requires Acceptable(q, e) && 0 <= weekday < 7
    ensures e.baselineEnd + 1 - e.baselineStart == 28
    ensures |Weekday(e.baselineStart, weekday)| == |Weekday(e.start, weekday)| == 4
    ensures Weekday(e.baselineStart, weekday) !! Weekday(e.start, weekday)
  {
    assert Holds(ListHolds, q, e) && Holds(BaselineKept, q, e) && Holds(BaselineFirst, q, e);
    assert List.Holds(List.PeriodBound, q.source, q.listed);
    FourOfEachWeekday(e.baselineStart, weekday);
    FourOfEachWeekday(e.start, weekday);
  }

  lemma EXP07_MeasureIsNamed(q: Request, e: Record)
    requires Acceptable(q, e)
    ensures e.metric == "clicks and CTR on the same queries"
  {
    assert Holds(MeasureNamed, q, e);
  }

  lemma EXP08_ASoundPlanIsAccepted(q: Request, e: Record, i: int)
    requires List.Acceptable(q.source, q.listed)
    requires 0 <= i < |q.listed.entries| && q.listed.entries[i].page.url == e.url && q.listed.entries[i].action == List.ReviewTitle
    requires e.baselineStart == q.listed.start && e.baselineEnd == q.listed.end
    requires 1 <= e.start - q.listed.end <= 10 && e.review >= e.start + 28 && e.metric == Measure
    ensures Acceptable(q, e)
  {
    forall rule: Rule ensures Holds(rule, q, e) {
      match rule
      case ListHolds =>
      case Eligible =>
      case BaselineKept =>
      case BaselineFirst =>
      case BaselineRecent =>
      case ReviewDue =>
      case MeasureNamed =>
    }
  }
}
