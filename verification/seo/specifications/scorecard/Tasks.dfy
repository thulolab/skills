include "Policy.dfy"

module TaskPolicy {
  import opened ScorePolicy

  datatype Clicks = Clicks(now: Option<int>, before: Option<int>)
  datatype Table = Table(now: bool, before: bool, rows: map<int, Clicks>)
  datatype Exposure = NoData | Seen(clicks: int, now: Option<int>, before: Option<int>, whole: bool)
  datatype Gains = Gains(technical: Option<real>, content: Option<real>)
  datatype Task = Task(id: int, tier: int, critical: bool, routes: seq<int>, findings: seq<int>, exposure: Exposure, ranked: bool, gains: Option<Gains>, grounds: seq<Ground>)
  datatype Ground = Blocker | Missing | Gone | Broken | Chain | Outside | Wrong | Lost | Fault(weight: int)

  function TierOf(g: Ground): int {
    match g
    case Blocker => 0
    case Missing => 0
    case Chain => 2
    case Outside => 2
    case Fault(weight) => if weight == 0 then 2 else weight
    case _ => 1
  }

  predicate TierHolds(t: Task) { |t.grounds| > 0 && forall i :: 0 <= i < |t.grounds| ==> TierOf(t.grounds[i]) == t.tier }

  function Counted(o: Option<int>): int { if o.Some? then o.value else 0 }

  function Total(routes: seq<int>, table: Table, now: bool): int {
    if |routes| == 0 then 0
    else Total(routes[..|routes| - 1], table, now) + ClicksAt(routes[|routes| - 1], table, now)
  } by method {
    var k := 0;
    var sum := 0;
    while k < |routes|
      invariant 0 <= k <= |routes|
      invariant sum == Total(routes[..k], table, now)
    {
      assert routes[..k + 1][..k] == routes[..k];
      sum := sum + ClicksAt(routes[k], table, now);
      k := k + 1;
    }
    assert routes[..k] == routes;
    return sum;
  }

  function ClicksAt(route: int, table: Table, now: bool): int {
    if route !in table.rows then 0 else Counted(if now then table.rows[route].now else table.rows[route].before)
  }

  function Max(a: int, b: int): int { if a < b then b else a }

  function ExposureOf(routes: seq<int>, table: Option<Table>): Exposure {
    if table.None? || !(table.value.now || table.value.before) || forall i :: 0 <= i < |routes| ==> routes[i] !in table.value.rows then NoData
    else
      var t := table.value;
      var now := if t.now then Some(Total(routes, t, true)) else None;
      var before := if t.before then Some(Total(routes, t, false)) else None;
      Seen(Max(Counted(now), Counted(before)), now, before, forall i :: 0 <= i < |routes| ==> routes[i] in t.rows)
  }

  predicate Even(tasks: seq<Task>, tier: int) {
    forall i :: 0 <= i < |tasks| ==> tasks[i].tier == tier ==> tasks[i].exposure.Seen? && tasks[i].exposure.whole
  }

  function Weight(t: Task): int { if t.exposure.Seen? then t.exposure.clicks else 0 }

  predicate First(a: Task, b: Task, even: bool) {
    if a.tier != b.tier then a.tier < b.tier
    else if a.critical != b.critical then a.critical
    else if even && Weight(a) != Weight(b) then Weight(a) > Weight(b)
    else if |a.routes| != |b.routes| then |a.routes| > |b.routes|
    else a.id < b.id
  }

  lemma FirstCarries(a: Task, b: Task, c: Task, even: bool, later: bool)
    requires First(a, b, even) && First(b, c, later) && (a.tier == b.tier ==> even == later)
    ensures First(a, c, even)
  {
  }

  predicate Ordered(tasks: seq<Task>) {
    forall i, j :: 0 <= i < j < |tasks| ==> First(tasks[i], tasks[j], Even(tasks, tasks[i].tier))
  } by method {
    var k := 1;
    var even := true;
    if |tasks| > 0 { even := Even(tasks, tasks[0].tier); }
    while k < |tasks|
      invariant 1 <= k
      invariant k <= |tasks| || |tasks| == 0
      invariant |tasks| > 0 ==> even == Even(tasks, tasks[k - 1].tier)
      invariant forall i, j :: 0 <= i < j < k && j < |tasks| ==> First(tasks[i], tasks[j], Even(tasks, tasks[i].tier))
    {
      if !First(tasks[k - 1], tasks[k], even) { return false; }
      forall i | 0 <= i < k - 1 ensures First(tasks[i], tasks[k], Even(tasks, tasks[i].tier)) {
        FirstCarries(tasks[i], tasks[k - 1], tasks[k], Even(tasks, tasks[i].tier), even);
      }
      if tasks[k].tier != tasks[k - 1].tier { even := Even(tasks, tasks[k].tier); }
      k := k + 1;
    }
    return true;
  }

  function Listed(tasks: seq<Task>): multiset<int> {
    if |tasks| == 0 then multiset{} else Listed(tasks[..|tasks| - 1]) + multiset(tasks[|tasks| - 1].findings)
  } by method {
    var k := 0;
    var all: seq<int> := [];
    while k < |tasks|
      invariant 0 <= k <= |tasks|
      invariant multiset(all) == Listed(tasks[..k])
    {
      assert tasks[..k + 1][..k] == tasks[..k];
      all := all + tasks[k].findings;
      k := k + 1;
    }
    assert tasks[..k] == tasks;
    return multiset(all);
  }

  datatype Site = Site(technical: seq<Check>, content: seq<Check>, built: bool, priority: set<int>, table: Option<Table>)

  function Ids(findings: seq<int>): set<int> { var all := multiset(findings); set f | f in all }

  function GainsWith(site: Site, technical: bool, content: bool, findings: seq<int>): Option<Gains>
    requires (technical ==> Ready(site.technical)) && (content ==> Ready(site.content))
  {
    if site.built && |findings| > 0 then
      var ids := Ids(findings);
      Some(Gains(GainWhen(technical, site.technical, ids), GainWhen(content, site.content, ids)))
    else None
  }

  function GainsOf(site: Site, findings: seq<int>): Option<Gains> { GainsWith(site, Ready(site.technical), Ready(site.content), findings) }

  predicate SameGains(told: Option<Gains>, exact: Option<Gains>) {
    (told.None? && exact.None?)
    || (told.Some? && exact.Some? && Agrees(told.value.technical, exact.value.technical) && Agrees(told.value.content, exact.value.content))
  }

  predicate FactsHold(site: Site, tasks: seq<Task>, t: Task) {
    0 <= t.tier <= 2
    && t.critical == (exists i :: 0 <= i < |t.routes| && t.routes[i] in site.priority)
    && t.exposure == ExposureOf(t.routes, site.table)
    && t.ranked == (t.exposure.Seen? && Even(tasks, t.tier))
  }
}
