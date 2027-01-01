include "Policy.dfy"

module GroupIndex {
  import opened GroupState
  import opened GroupConsent
  import opened GroupPolicy

  datatype View = View(known: map<string, string>, articles: set<string>, picked: seq<int>, next: seq<Entry>, urls: map<string, int>, names: map<string, int>, lines: set<Entry>)

  function LineOf(e: Entry): (string, string, string)
  {
    (e.group, e.identity, e.url)
  }

  function Lookup(known: map<string, string>, url: string): Option<string>
  {
    if url in known then Some(known[url]) else None
  }

  function CarriedBy(known: map<string, string>, live: set<string>, sources: seq<string>): Option<string>
  {
    if |sources| == 0 then None
    else if sources[0] !in live && sources[0] in known then Some(known[sources[0]])
    else CarriedBy(known, live, sources[1..])
  }

  function NameBy(known: map<string, string>, live: set<string>, page: Page): string
  {
    if page.url in known then known[page.url]
    else
      var from := CarriedBy(known, live, page.sources);
      if from.Some? then from.value else page.url
  }

  function DayBy(days: map<(string, string, string), int>, e: Entry): int
  {
    if LineOf(e) in days then days[LineOf(e)] else e.day
  }

  function EntryBy(s: State, q: Request, known: map<string, string>, live: set<string>, days: map<(string, string, string), int>, at: int, page: Page): Entry
    requires -1 <= at < |s.groups|
  {
    var e := Entry(if at == -1 then "" else s.groups[at].id, NameBy(known, live, page), page.url, q.today);
    e.(day := DayBy(days, e))
  }

  function UrlsOf(next: seq<Entry>): seq<string>
    ensures |UrlsOf(next)| == |next|
  {
    seq(|next|, i requires 0 <= i < |next| => next[i].url)
  }

  function NamesOf(next: seq<Entry>): seq<string>
    ensures |NamesOf(next)| == |next|
  {
    seq(|next|, i requires 0 <= i < |next| => next[i].identity)
  }

  ghost predicate Firsts(keys: seq<string>, at: map<string, int>)
  {
    (forall key :: key in at ==> 0 <= at[key] < |keys| && keys[at[key]] == key)
    && forall i :: 0 <= i < |keys| ==> keys[i] in at && 0 <= at[keys[i]] <= i && keys[at[keys[i]]] == keys[i]
  }

  ghost predicate Fits(v: View, s: State, q: Request)
  {
    (forall url :: Lookup(v.known, url) == Known(s.entries, url))
    && (forall url :: url in v.articles <==> url in s.articles)
    && |v.picked| == |q.pages| && (forall i :: 0 <= i < |q.pages| ==> v.picked[i] == Pick(s.groups, q.pages[i].url))
    && v.next == Candidates(s, q)
    && Firsts(UrlsOf(v.next), v.urls)
    && Firsts(NamesOf(v.next), v.names)
    && (forall e :: e in v.lines <==> e in s.entries)
  }

  predicate Quick(rule: Rule, limit: int, r: Record, q: Request, v: View, i: int)
    requires r.Present? && 0 <= i < Items(rule, r, q)
    requires |v.next| == |v.picked| == |q.pages| && (forall url :: url in v.urls ==> 0 <= v.urls[url] < |v.next|)
    requires forall e :: e in v.next ==> e.url in v.urls && e.identity in v.names
  {
    match rule
    case LedgerSound =>
      var e := r.state.entries[i];
      HasGroup(r.state.groups, e.group) && Lookup(v.known, e.url) == Some(e.identity) && Lookup(v.known, e.identity) == Some(e.identity) && e.day <= q.today
    case InventoryKept => q.published[i] in v.articles || q.published[i] in v.known
    case OneLivePage => v.urls[v.next[i].url] == i && v.names[v.next[i].identity] == i
    case PagesGrouped => v.picked[i] != -1
    case TwinsTogether => q.twins[i].one in v.urls && q.twins[i].other in v.urls ==> v.next[v.urls[q.twins[i].one]].group == v.next[v.urls[q.twins[i].other]].group
    case FoldersApproved => Placed(r.state, v.next[i])
    case WithinAuthorized => |Population(r.state.entries + v.next, r.state.groups[i].id)| <= Authorized(limit, r.state.groups[i], r.state.approvals)
    case Recorded => q.recording || v.next[i] in v.lines
    case _ => ItemOk(rule, limit, r, q, i)
  }

  lemma QuickIsTheRule(rule: Rule, limit: int, r: Record, q: Request, v: View, i: int)
    requires r.Present? && 0 <= i < Items(rule, r, q) && Fits(v, r.state, q)
    ensures |v.next| == |v.picked| == |q.pages| && (forall url :: url in v.urls ==> 0 <= v.urls[url] < |v.next|)
    ensures forall e :: e in v.next ==> e.url in v.urls && e.identity in v.names
    ensures Quick(rule, limit, r, q, v, i) == ItemOk(rule, limit, r, q, i)
  {
    Indexed(v, r.state, q);
    if rule == TwinsTogether {
      HomeBy(v, r.state, q, q.twins[i].one);
      HomeBy(v, r.state, q, q.twins[i].other);
    }
    if rule == OneLivePage {
      var urls := UrlsOf(v.next);
      var names := NamesOf(v.next);
      FirstMeansAlone(urls, v.urls, i);
      FirstMeansAlone(names, v.names, i);
      assert forall k :: 0 <= k < |v.next| ==> urls[k] == q.pages[k].url && names[k] == Candidates(r.state, q)[k].identity;
    }
  }

  lemma Indexed(v: View, s: State, q: Request)
    requires Fits(v, s, q)
    ensures |v.next| == |v.picked| == |q.pages| && (forall url :: url in v.urls ==> 0 <= v.urls[url] < |v.next|)
    ensures forall e :: e in v.next ==> e.url in v.urls && e.identity in v.names
  {
    var urls := UrlsOf(v.next);
    var names := NamesOf(v.next);
    forall e | e in v.next ensures e.url in v.urls && e.identity in v.names {
      var k :| 0 <= k < |v.next| && v.next[k] == e;
      assert urls[k] == e.url && names[k] == e.identity;
    }
  }

  lemma HomeBy(v: View, s: State, q: Request, url: string)
    requires Fits(v, s, q)
    ensures url in v.urls <==> url in Live(q.pages)
    ensures url in v.urls ==> 0 <= v.urls[url] < |v.next| && v.next[v.urls[url]].group == GroupAt(s.groups, url)
  {
    var urls := UrlsOf(v.next);
    if url in Live(q.pages) {
      var k :| 0 <= k < |q.pages| && q.pages[k].url == url;
      assert urls[k] == url;
    }
    if url in v.urls {
      assert urls[v.urls[url]] == url;
      assert q.pages[v.urls[url]].url == url;
    }
  }

  lemma FirstMeansAlone(keys: seq<string>, at: map<string, int>, i: int)
    requires Firsts(keys, at) && 0 <= i < |keys|
    ensures at[keys[i]] == i <==> forall j :: 0 <= j < i ==> keys[j] != keys[i]
  {
  }

  lemma CarriedAlike(entries: seq<Entry>, known: map<string, string>, live: set<string>, sources: seq<string>)
    requires forall url :: Lookup(known, url) == Known(entries, url)
    ensures CarriedBy(known, live, sources) == Carried(entries, live, sources)
  {
    if |sources| > 0 {
      assert Lookup(known, sources[0]) == Known(entries, sources[0]);
      CarriedAlike(entries, known, live, sources[1..]);
    }
  }

  lemma KnownInHalves(a: seq<Entry>, b: seq<Entry>, url: string)
    ensures Known(a + b, url) == (if Known(a, url).Some? then Known(a, url) else Known(b, url))
  {
    if |a| == 0 { assert a + b == b; }
    else {
      assert (a + b)[1..] == a[1..] + b;
      KnownInHalves(a[1..], b, url);
    }
  }

  lemma DaysInHalves(a: seq<Entry>, b: seq<Entry>, e: Entry)
    ensures DayOf(a + b, e) == (if exists k :: 0 <= k < |a| && SameLine(a[k], e) then DayOf(a, e) else DayOf(b, e))
  {
    if |a| == 0 { assert a + b == b; }
    else {
      assert (a + b)[1..] == a[1..] + b;
      DaysInHalves(a[1..], b, e);
      if !SameLine(a[0], e) && exists k :: 0 <= k < |a| && SameLine(a[k], e) {
        var k :| 0 <= k < |a| && SameLine(a[k], e);
        assert a[1..][k - 1] == a[k];
      }
    }
  }

  method KnownBy(entries: seq<Entry>) returns (known: map<string, string>)
    decreases |entries|
    ensures forall url :: Lookup(known, url) == Known(entries, url)
  {
    if |entries| == 0 { return map[]; }
    if |entries| == 1 { return map[entries[0].url := entries[0].identity]; }
    var half := |entries| / 2;
    var first := KnownBy(entries[..half]);
    var rest := KnownBy(entries[half..]);
    assert entries[..half] + entries[half..] == entries;
    known := rest + first;
    forall url ensures Lookup(known, url) == Known(entries, url) {
      KnownInHalves(entries[..half], entries[half..], url);
      assert Lookup(first, url) == Known(entries[..half], url) && Lookup(rest, url) == Known(entries[half..], url);
    }
  }

  method DaysBy(entries: seq<Entry>) returns (days: map<(string, string, string), int>)
    decreases |entries|
    ensures forall e :: DayBy(days, e) == DayOf(entries, e)
    ensures forall e :: LineOf(e) in days <==> exists k :: 0 <= k < |entries| && SameLine(entries[k], e)
  {
    if |entries| == 0 { return map[]; }
    if |entries| == 1 { return map[LineOf(entries[0]) := entries[0].day]; }
    var half := |entries| / 2;
    var first := DaysBy(entries[..half]);
    var rest := DaysBy(entries[half..]);
    assert entries[..half] + entries[half..] == entries;
    days := rest + first;
    forall e ensures DayBy(days, e) == DayOf(entries, e) && (LineOf(e) in days <==> exists k :: 0 <= k < |entries| && SameLine(entries[k], e)) {
      DaysInHalves(entries[..half], entries[half..], e);
      assert DayBy(first, e) == DayOf(entries[..half], e) && DayBy(rest, e) == DayOf(entries[half..], e);
      if exists k :: 0 <= k < |entries| && SameLine(entries[k], e) {
        var k :| 0 <= k < |entries| && SameLine(entries[k], e);
        if k < half { assert entries[..half][k] == entries[k]; } else { assert entries[half..][k - half] == entries[k]; }
      }
    }
  }

  method FirstsBy(keys: seq<string>) returns (at: map<string, int>)
    ensures Firsts(keys, at)
  {
    at := FirstsIn(keys, 0, |keys|);
  }

  method FirstsIn(keys: seq<string>, low: nat, high: nat) returns (at: map<string, int>)
    requires low <= high <= |keys|
    decreases high - low
    ensures forall key :: key in at ==> low <= at[key] < high && keys[at[key]] == key
    ensures forall i :: low <= i < high ==> keys[i] in at && at[keys[i]] <= i
  {
    if low == high { return map[]; }
    if low + 1 == high { return map[keys[low] := low]; }
    var half := (low + high) / 2;
    var first := FirstsIn(keys, low, half);
    var rest := FirstsIn(keys, half, high);
    return rest + first;
  }

  method PickBy(groups: seq<Group>, url: string) returns (at: int)
    ensures at == Pick(groups, url)
  {
    at := -1;
    var reach := -1;
    var i := 0;
    while i < |groups|
      invariant 0 <= i <= |groups|
      invariant at == Pick(groups[..i], url)
      invariant reach == if at == -1 then -1 else Reach(groups[at].scopes, url)
    {
      assert groups[..i + 1][..i] == groups[..i];
      var own := Reach(groups[i].scopes, url);
      if own > reach {
        at := i;
        reach := own;
      }
      i := i + 1;
    }
    assert groups[..|groups|] == groups;
  }

  method ViewOf(s: State, q: Request) returns (v: View)
    ensures Fits(v, s, q)
  {
    var known := KnownBy(s.entries);
    var days := DaysBy(s.entries);
    var live := Live(q.pages);
    var picked := [];
    while |picked| < |q.pages|
      invariant |picked| <= |q.pages|
      invariant forall i :: 0 <= i < |picked| ==> picked[i] == Pick(s.groups, q.pages[i].url)
    {
      var at := PickBy(s.groups, q.pages[|picked|].url);
      picked := picked + [at];
    }
    var next := seq(|q.pages|, i requires 0 <= i < |q.pages| => EntryBy(s, q, known, live, days, picked[i], q.pages[i]));
    forall i | 0 <= i < |q.pages| ensures next[i] == Candidates(s, q)[i] {
      assert Lookup(known, q.pages[i].url) == Known(s.entries, q.pages[i].url);
      CarriedAlike(s.entries, known, live, q.pages[i].sources);
    }
    var urls := FirstsBy(UrlsOf(next));
    var names := FirstsBy(NamesOf(next));
    var articles := set i | 0 <= i < |s.articles| :: s.articles[i];
    var lines := set i | 0 <= i < |s.entries| :: s.entries[i];
    return View(known, articles, picked, next, urls, names, lines);
  }
}
