include "../../specifications/scorecard/Links.dfy"

module LinkProperties {
  import opened ScorePolicy
  import opened LinkPolicy

  lemma NewestIsNewest(list: seq<Rating>)
    requires |list| > 0
    ensures forall i :: 0 <= i < |list| ==> list[i].date <= list[Newest(list)].date
  {
    if |list| > 1 {
      NewestIsNewest(list[..|list| - 1]);
      assert forall i :: 0 <= i < |list| - 1 ==> list[..|list| - 1][i] == list[i];
    }
  }

  lemma LK01_RatingCountsOnlyWhileItHolds(d: Domain, limit: int, mark: Mark)
    requires StandingOf(d, limit) == Rated(mark)
    ensures mark != Unrated && !d.shared
    ensures var own := if |d.whole| > 0 then d.whole else d.host;
      |own| > 0 && var last := own[Newest(own)];
        last.mark == mark && last.age < limit && (last.evidence.Some? ==> last.evidence.value == d.evidence)
        && forall i :: 0 <= i < |own| ==> own[i].date <= last.date && (own[i].date == last.date ==> own[i].mark == mark)
  {
    var own := if |d.whole| > 0 then d.whole else d.host;
    NewestIsNewest(own);
  }

  lemma LK02_RatingOfASharedHostCountsForNoTenant(d: Domain, limit: int)
    requires d.shared && |d.sources| == 0
    ensures StandingOf(d, limit) == Pending
  {
  }

  lemma Everyone(list: seq<Standing>)
    requires Rated(Unrated) !in list
    ensures |list| == Tally(list, Rated(Good)) + Tally(list, Rated(Okay)) + Tally(list, Rated(Bad)) + Tally(list, Pending) + Tally(list, TenantRated)
  {
    if |list| > 0 {
      var n := |list| - 1;
      var last := list[n];
      assert last in list;
      Everyone(list[..n]);
      assert last == Rated(Good) || last == Rated(Okay) || last == Rated(Bad) || last == Pending || last == TenantRated by {
        match last
        case Rated(mark) => match mark { case Good => case Okay => case Bad => case Unrated => }
        case TenantRated =>
        case Pending =>
      }
    }
  }

  lemma LK03_EveryDomainIsCountedOnce(list: seq<Standing>, told: Summary)
    requires SummaryFits(list, told) && Rated(Unrated) !in list
    ensures told.sampled == told.good + told.okay + told.bad + told.pending + Tally(list, TenantRated)
  {
    Everyone(list);
  }

  lemma LK04_EveryPendingDomainIsInTheQueue(list: seq<Standing>, queue: seq<int>, i: nat)
    requires QueueFits(list, queue) && i < |list|
    ensures list[i] == Pending <==> i in queue
    ensures forall a, b :: 0 <= a < b < |queue| ==> queue[a] != queue[b]
  {
    var due := set k: int | 0 <= k < |list| && list[k] == Pending;
    assert (i as int) in due <==> i in multiset(queue);
    forall a, b | 0 <= a < b < |queue| ensures queue[a] != queue[b] {
      if queue[a] == queue[b] {
        var x := queue[a];
        assert queue == queue[..a] + [x] + queue[a + 1..b] + [x] + queue[b + 1..];
        assert multiset(queue)[x] >= 2;
        assert multiset(due)[x] <= 1;
      }
    }
  }
}
