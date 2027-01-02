include "Policy.dfy"

module LinkPolicy {
  import opened ScorePolicy

  datatype Mark = Good | Okay | Bad | Unrated
  datatype Rating = Rating(mark: Mark, date: int, age: int, evidence: Option<int>)
  datatype Domain = Domain(shared: bool, hosts: nat, evidence: int, whole: seq<Rating>, host: seq<Rating>, sources: seq<seq<Rating>>)
  datatype Standing = Rated(mark: Mark) | TenantRated | Pending
  datatype Summary = Summary(sampled: int, reviewed: int, good: int, okay: int, bad: int, pending: int, quality: Option<real>)

  function Newest(list: seq<Rating>): nat
    requires |list| > 0
    ensures Newest(list) < |list|
  {
    if |list| == 1 then 0
    else
      var rest := Newest(list[..|list| - 1]);
      if list[|list| - 1].date > list[rest].date then |list| - 1 else rest
  }

  function VerdictOf(list: seq<Rating>, limit: int, evidence: Option<int>): Option<Mark> {
    if |list| == 0 then None
    else
      var last := list[Newest(list)];
      if exists i :: 0 <= i < |list| && list[i].date == last.date && list[i].mark != last.mark then None
      else if last.mark == Unrated || last.age >= limit then None
      else if evidence.Some? && last.evidence.Some? && evidence != last.evidence then None
      else Some(last.mark)
  }

  function StandingOf(d: Domain, limit: int): Standing {
    if d.shared then
      if |d.sources| > 0 && forall i :: 0 <= i < |d.sources| ==> VerdictOf(d.sources[i], limit, None).Some? then TenantRated else Pending
    else
      var own := if |d.whole| > 0 then d.whole else if d.hosts == 1 then d.host else [];
      var found := VerdictOf(own, limit, Some(d.evidence));
      if found.Some? then Rated(found.value) else Pending
  }

  function Tally(list: seq<Standing>, s: Standing): nat {
    if |list| == 0 then 0 else Tally(list[..|list| - 1], s) + (if list[|list| - 1] == s then 1 else 0)
  } by method {
    var k := 0;
    var sum := 0;
    while k < |list|
      invariant 0 <= k <= |list|
      invariant sum == Tally(list[..k], s)
    {
      assert list[..k + 1][..k] == list[..k];
      if list[k] == s { sum := sum + 1; }
      k := k + 1;
    }
    assert list[..k] == list;
    return sum;
  }

  predicate SummaryFits(list: seq<Standing>, told: Summary) {
    var good, okay, bad := Tally(list, Rated(Good)), Tally(list, Rated(Okay)), Tally(list, Rated(Bad));
    told.sampled == |list| && told.good == good && told.okay == okay && told.bad == bad && told.reviewed == good + okay + bad
    && told.pending == Tally(list, Pending)
    && Agrees(told.quality, if good + okay + bad > 0 then Some(good as real / (good + okay + bad) as real) else None)
  }

  predicate QueueFits(list: seq<Standing>, queue: seq<int>) {
    multiset(queue) == multiset(set i: int | 0 <= i < |list| && list[i] == Pending)
  }
}
