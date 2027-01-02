include "../../specifications/page-groups/Journey.dfy"

module GroupSequences {
  import opened GroupState
  import opened GroupConsent
  import opened GroupPolicy
  import opened GroupJourney

  lemma SmallerSet(a: set<string>, b: set<string>)
    requires a <= b
    ensures |a| <= |b|
  {
    assert b == a + (b - a);
  }

  lemma GRP06_AKnownLineKeepsItsDay(entries: seq<Entry>, e: Entry, j: int)
    requires 0 <= j < |entries| && SameLine(entries[j], e)
    requires forall k :: 0 <= k < j ==> !SameLine(entries[k], e)
    ensures DayOf(entries, e) == entries[j].day
  {
    if j > 0 { GRP06_AKnownLineKeepsItsDay(entries[1..], e, j - 1); }
  }

  lemma SameAllowance(limit: int, g: Group, h: Group, approvals: seq<Approval>)
    requires g.id == h.id && g.frozen == h.frozen
    ensures Authorized(limit, g, approvals) == Authorized(limit, h, approvals)
  {
  }

  lemma KnownAfter(a: seq<Entry>, b: seq<Entry>, url: string)
    ensures Known(a + b, url) == if Known(a, url).Some? then Known(a, url) else Known(b, url)
  {
    if |a| == 0 {
      assert a + b == b;
    } else {
      assert (a + b)[1..] == a[1..] + b;
      KnownAfter(a[1..], b, url);
    }
  }

  lemma KnownIsThere(entries: seq<Entry>, url: string) returns (i: int)
    requires Known(entries, url).Some?
    ensures 0 <= i < |entries| && entries[i].url == url && Some(entries[i].identity) == Known(entries, url)
  {
    if entries[0].url == url {
      i := 0;
    } else {
      var j := KnownIsThere(entries[1..], url);
      i := j + 1;
    }
  }

  lemma UniqueIsKnown(entries: seq<Entry>, i: int)
    requires 0 <= i < |entries|
    requires forall j :: 0 <= j < |entries| && j != i ==> entries[j].url != entries[i].url
    ensures Known(entries, entries[i].url) == Some(entries[i].identity)
  {
    if i > 0 {
      assert entries[1..][i - 1] == entries[i];
      UniqueIsKnown(entries[1..], i - 1);
    }
  }

  lemma CarriedIsKnown(entries: seq<Entry>, live: set<string>, sources: seq<string>) returns (r: string)
    requires Carried(entries, live, sources).Some?
    ensures r !in live && Known(entries, r) == Carried(entries, live, sources)
  {
    if sources[0] !in live && Known(entries, sources[0]).Some? {
      r := sources[0];
    } else {
      r := CarriedIsKnown(entries, live, sources[1..]);
    }
  }

  lemma GroupAtExists(groups: seq<Group>, url: string)
    requires Pick(groups, url) != -1
    ensures exists g :: 0 <= g < |groups| && groups[g].id == GroupAt(groups, url)
  {
    assert groups[Pick(groups, url)].id == GroupAt(groups, url);
  }

  lemma RecordingKeepsLedger(limit: int, s: State, q: Request, i: int)
    requires Acceptable(limit, Present(s), q)
    requires 0 <= i < |After(s, q)|
    ensures EntryOk(s.(entries := After(s, q)), i)
  {
    var added := Candidates(s, q);
    var all := After(s, q);
    assert Holds(LedgerSound, limit, Present(s), q) && Holds(PagesGrouped, limit, Present(s), q);
    if i < |s.entries| {
      assert ItemOk(LedgerSound, limit, Present(s), q, i);
      assert all[i] == s.entries[i];
      KnownAfter(s.entries, added, all[i].url);
      KnownAfter(s.entries, added, all[i].identity);
    } else {
      var k := i - |s.entries|;
      assert ItemOk(PagesGrouped, limit, Present(s), q, k);
      assert all[i] == added[k];
      GroupAtExists(s.groups, q.pages[k].url);
      AddedIsKnown(limit, s, q, k);
    }
  }

  lemma AddedIsKnown(limit: int, s: State, q: Request, k: int)
    requires Acceptable(limit, Present(s), q)
    requires 0 <= k < |q.pages|
    ensures Known(After(s, q), q.pages[k].url) == Some(Candidates(s, q)[k].identity)
    ensures Known(After(s, q), Candidates(s, q)[k].identity) == Some(Candidates(s, q)[k].identity)
  {
    var added := Candidates(s, q);
    var page := q.pages[k];
    var live := Live(q.pages);
    assert Holds(LedgerSound, limit, Present(s), q) && Holds(OneLivePage, limit, Present(s), q);
    KnownAfter(s.entries, added, page.url);
    KnownAfter(s.entries, added, added[k].identity);
    if Known(s.entries, page.url).Some? {
      var at := KnownIsThere(s.entries, page.url);
      assert ItemOk(LedgerSound, limit, Present(s), q, at);
    } else {
      forall j | 0 <= j < |added| && j != k ensures added[j].url != added[k].url {
        assert ItemOk(OneLivePage, limit, Present(s), q, j) && ItemOk(OneLivePage, limit, Present(s), q, k);
      }
      UniqueIsKnown(added, k);
      if Carried(s.entries, live, page.sources).Some? {
        var r := CarriedIsKnown(s.entries, live, page.sources);
        var at := KnownIsThere(s.entries, r);
        assert ItemOk(LedgerSound, limit, Present(s), q, at);
      }
    }
  }

  lemma PopulationGrows(s: State, q: Request, group: string)
    ensures Population(s.entries, group) <= Population(After(s, q), group)
  {
    var all := After(s, q);
    forall x | x in Population(s.entries, group) ensures x in Population(all, group) {
      var i :| 0 <= i < |s.entries| && s.entries[i].group == group && s.entries[i].identity == x;
      assert all[i] == s.entries[i];
    }
  }

  lemma CohortGrows(a: seq<Entry>, b: seq<Entry>, group: string, day: int)
    requires a <= b
    ensures |Cohort(a, group, day)| <= |Cohort(b, group, day)|
  {
    forall x | x in Cohort(a, group, day) ensures x in Cohort(b, group, day) {
      var i :| 0 <= i < |a| && a[i].group == group && a[i].day <= day && a[i].identity == x;
      assert b[i] == a[i];
    }
    SmallerSet(Cohort(a, group, day), Cohort(b, group, day));
  }

  predicate Named(wanted: seq<string>, scopes: seq<Scope>)
  {
    forall k :: 0 <= k < |wanted| ==> HasPath(scopes, wanted[k])
  }

  lemma NamedStays(wanted: seq<string>, a: seq<Scope>, b: seq<Scope>)
    requires a <= b && Named(wanted, a)
    ensures Named(wanted, b)
  {
    forall k | 0 <= k < |wanted| ensures HasPath(b, wanted[k]) {
      assert HasPath(a, wanted[k]);
      var j :| 0 <= j < |a| && a[j].path == wanted[k];
      assert b[j] == a[j];
    }
  }

  lemma ApprovalStays(limit: int, s: State, t: State, i: int)
    requires ApprovalOk(limit, s, i)
    requires 0 <= i < |t.approvals| && t.approvals[i] == s.approvals[i] && t.approvals[..i] == s.approvals[..i]
    requires |s.groups| <= |t.groups|
    requires forall g :: 0 <= g < |s.groups| ==> s.groups[g].id == t.groups[g].id && s.groups[g].frozen == t.groups[g].frozen && s.groups[g].scopes <= t.groups[g].scopes
    requires s.entries <= t.entries
    ensures ApprovalOk(limit, t, i)
  {
    var g :| 0 <= g < |s.groups| && ApprovalFor(limit, s, s.groups[g], s.approvals[i], s.approvals[..i]);
    var a := s.approvals[i];
    var had, has := s.groups[g], t.groups[g];
    SameAllowance(limit, had, has, s.approvals[..i]);
    CohortGrows(s.entries, t.entries, had.id, a.evidence.start);
    assert Named(a.scopes, had.scopes);
    NamedStays(a.scopes, had.scopes, has.scopes);
    assert ApprovalFor(limit, t, has, a, t.approvals[..i]);
  }

  lemma GroupNames(groups: seq<Group>, i: int, j: int)
    requires forall k :: 0 <= k < |groups| ==> GroupOk(groups, k)
    requires 0 <= i < |groups| && 0 <= j < |groups| && i != j
    ensures groups[i].id != groups[j].id
  {
    assert GroupOk(groups, i) && GroupOk(groups, j);
  }

  lemma AllowsEach(limit: int, groups: seq<Group>, i: int)
    requires forall a, b :: 0 <= a < b < |groups| ==> groups[a].id != groups[b].id
    requires 0 <= i < |groups|
    ensures groups[i].id in Allow(limit, groups) && Allow(limit, groups)[groups[i].id] == Authorized(limit, groups[i], [])
  {
    if i < |groups| - 1 {
      AllowsEach(limit, groups[..|groups| - 1], i);
    }
  }

  lemma SafeAdopt(limit: int, w: World, e: Event)
    requires Safe(limit, w) && e.Adopt?
    ensures Safe(limit, Step(limit, w, e))
  {
    var s := State(Freeze(e.groups, e.entries), e.entries, e.articles, []);
    var n := Step(limit, w, e);
    if w.record.Missing? && !w.adopted && Sound(limit, s) && (forall i, g :: 0 <= i < |e.entries| && 0 <= g < |e.groups| ==> e.entries[i].day <= e.groups[g].day) {
      forall i | 0 <= i < |s.groups| ensures Cohort(s.entries, s.groups[i].id, s.groups[i].day) == Population(s.entries, s.groups[i].id) {
        assert s.groups[i].day == e.groups[i].day;
      }
      forall i, j | 0 <= i < j < |s.groups| ensures s.groups[i].id != s.groups[j].id { GroupNames(s.groups, i, j); }
      forall i | 0 <= i < |s.groups| ensures s.groups[i].id in n.allowance && n.allowance[s.groups[i].id] == Authorized(limit, s.groups[i], []) {
        AllowsEach(limit, s.groups, i);
      }
    }
  }

  lemma SafeOpen(limit: int, w: World, e: Event)
    requires limit >= 0 && Safe(limit, w) && e.Open?
    ensures Safe(limit, Step(limit, w, e))
  {
    var n := Step(limit, w, e);
    if w.record.Present? && n != w {
      var s, t := w.truth, n.truth;
      var last := |s.groups|;
      assert forall i :: 0 <= i < last ==> t.groups[i] == s.groups[i];
      forall i | 0 <= i < |t.groups| ensures GroupOk(t.groups, i) {
        if i < last { assert GroupOk(s.groups, i); }
      }
      forall i | 0 <= i < |t.entries| ensures EntryOk(t, i) {
        assert EntryOk(s, i);
        var g :| 0 <= g < |s.groups| && s.groups[g].id == s.entries[i].group;
        assert t.groups[g].id == t.entries[i].group;
      }
      forall i | 0 <= i < |t.entries| ensures t.entries[i].group != e.group.id {
        assert EntryOk(s, i);
        var g :| 0 <= g < |s.groups| && s.groups[g].id == s.entries[i].group;
        GroupNames(t.groups, g, last);
      }
      assert Population(t.entries, e.group.id) == {};
      forall i | 0 <= i < |t.groups| ensures FrozenOk(t, i) {
        if i < last { assert FrozenOk(s, i); }
      }
      forall i | 0 <= i < |t.approvals| ensures ApprovalOk(limit, t, i) {
        assert ApprovalOk(limit, s, i);
        ApprovalStays(limit, s, t, i);
      }
      forall i | 0 <= i < |t.approvals| ensures HasGroup(t.groups[..last], t.approvals[i].group) {
        assert ApprovalOk(limit, s, i);
        var g :| 0 <= g < |s.groups| && ApprovalFor(limit, s, s.groups[g], s.approvals[i], s.approvals[..i]);
        assert t.groups[..last][g].id == t.approvals[i].group;
      }
      NoApprovals(limit, t, last);
      forall i | 0 <= i < last ensures t.groups[i].id in n.allowance && n.allowance[t.groups[i].id] == Authorized(limit, t.groups[i], t.approvals) {
        GroupNames(t.groups, i, last);
      }
    }
  }

  lemma NoApprovals(limit: int, t: State, last: int)
    requires last == |t.groups| - 1 && last >= 0
    requires forall k :: 0 <= k < |t.groups| ==> GroupOk(t.groups, k)
    requires forall i :: 0 <= i < |t.approvals| ==> HasGroup(t.groups[..last], t.approvals[i].group)
    ensures Authorized(limit, t.groups[last], t.approvals) == Authorized(limit, t.groups[last], [])
    decreases |t.approvals|
  {
    if |t.approvals| > 0 {
      var end := |t.approvals| - 1;
      assert HasGroup(t.groups[..last], t.approvals[end].group);
      var g :| 0 <= g < last && t.groups[..last][g].id == t.approvals[end].group;
      GroupNames(t.groups, g, last);
      var shorter := t.(approvals := t.approvals[..end]);
      forall i | 0 <= i < |shorter.approvals| ensures HasGroup(shorter.groups[..last], shorter.approvals[i].group) {
        assert shorter.approvals[i] == t.approvals[i];
      }
      NoApprovals(limit, shorter, last);
    }
  }

  lemma SafeWiden(limit: int, w: World, e: Event)
    requires Safe(limit, w) && e.Widen?
    ensures Safe(limit, Step(limit, w, e))
  {
    var n := Step(limit, w, e);
    if w.record.Present? && n != w {
      var s, t := w.truth, n.truth;
      assert forall i :: 0 <= i < |s.groups| ==> s.groups[i].id == t.groups[i].id && s.groups[i].frozen == t.groups[i].frozen && s.groups[i].scopes <= t.groups[i].scopes;
      forall i | 0 <= i < |t.entries| ensures EntryOk(t, i) {
        assert EntryOk(s, i);
        var g :| 0 <= g < |s.groups| && s.groups[g].id == s.entries[i].group;
        assert t.groups[g].id == t.entries[i].group;
      }
      forall i | 0 <= i < |t.groups| ensures FrozenOk(t, i) {
        assert FrozenOk(s, i);
      }
      forall i | 0 <= i < |t.approvals| ensures ApprovalOk(limit, t, i) {
        assert ApprovalOk(limit, s, i);
        ApprovalStays(limit, s, t, i);
      }
      forall i | 0 <= i < |t.groups| ensures Authorized(limit, t.groups[i], t.approvals) == Authorized(limit, s.groups[i], s.approvals) {
        SameAllowance(limit, t.groups[i], s.groups[i], s.approvals);
      }
    }
  }

  lemma SafeApprove(limit: int, w: World, e: Event)
    requires Safe(limit, w) && e.Approve?
    ensures Safe(limit, Step(limit, w, e))
  {
    var n := Step(limit, w, e);
    if w.record.Present? && n != w {
      var s, t := w.truth, n.truth;
      var end := |s.approvals|;
      assert t.approvals[..end] == s.approvals;
      forall i | 0 <= i < |t.entries| ensures EntryOk(t, i) { assert EntryOk(s, i); }
      forall i | 0 <= i < |t.groups| ensures FrozenOk(t, i) { assert FrozenOk(s, i); }
      forall i | 0 <= i < |t.approvals| ensures ApprovalOk(limit, t, i) {
        if i < end {
          assert ApprovalOk(limit, s, i);
          assert t.approvals[..i] == s.approvals[..i];
          ApprovalStays(limit, s, t, i);
        }
      }
      var g :| 0 <= g < |t.groups| && ApprovalFor(limit, t, t.groups[g], e.approval, t.approvals[..end]);
      forall i | 0 <= i < |t.groups| ensures t.groups[i].id in n.allowance && n.allowance[t.groups[i].id] == Authorized(limit, t.groups[i], t.approvals) && |Population(t.entries, t.groups[i].id)| <= n.allowance[t.groups[i].id] {
        if i != g { GroupNames(t.groups, i, g); }
      }
    }
  }

  lemma SafeWrite(limit: int, w: World, e: Event)
    requires Safe(limit, w) && e.WriteUrls?
    ensures Safe(limit, Step(limit, w, e))
  {
    var q := e.request;
    if w.record.Present? && q.recording && Acceptable(limit, w.record, q) {
      var s := w.truth;
      var t := s.(entries := After(s, q));
      assert Holds(StateReadable, limit, w.record, q);
      forall i | 0 <= i < |t.entries| ensures EntryOk(t, i) { RecordingKeepsLedger(limit, s, q, i); }
      forall i | 0 <= i < |t.groups| ensures FrozenOk(t, i) {
        assert FrozenOk(s, i);
        CohortGrows(s.entries, t.entries, t.groups[i].id, t.groups[i].day);
      }
      forall i | 0 <= i < |t.approvals| ensures ApprovalOk(limit, t, i) {
        assert ApprovalOk(limit, s, i);
        ApprovalStays(limit, s, t, i);
      }
      assert Holds(WithinAuthorized, limit, w.record, q);
      forall i | 0 <= i < |t.groups| ensures |Population(t.entries, t.groups[i].id)| <= Authorized(limit, t.groups[i], t.approvals) {
        assert ItemOk(WithinAuthorized, limit, w.record, q, i);
      }
      forall x | x in w.released ensures x in t.entries {
        var i :| 0 <= i < |s.entries| && s.entries[i] == x;
        assert t.entries[i] == x;
      }
    }
  }

  lemma SafeRelease(limit: int, w: World, e: Event)
    requires Safe(limit, w) && e.Release?
    ensures Safe(limit, Step(limit, w, e))
  {
    var q := e.request;
    if w.record.Present? && !q.recording && Acceptable(limit, w.record, q) {
      assert Holds(StateReadable, limit, w.record, q) && Holds(Recorded, limit, w.record, q);
      forall i | 0 <= i < |q.pages| ensures Candidates(w.truth, q)[i] in w.truth.entries {
        assert ItemOk(Recorded, limit, w.record, q, i);
      }
    }
  }

  lemma EveryStepIsSafe(limit: int, w: World, e: Event)
    requires limit >= 0 && Safe(limit, w)
    ensures Safe(limit, Step(limit, w, e))
  {
    match e
    case Adopt(_, _, _) => SafeAdopt(limit, w, e);
    case Open(_) => SafeOpen(limit, w, e);
    case Widen(_, _) => SafeWiden(limit, w, e);
    case Approve(_) => SafeApprove(limit, w, e);
    case WriteUrls(_) => SafeWrite(limit, w, e);
    case Release(_) => SafeRelease(limit, w, e);
    case RewriteBaseline =>
    case Lose =>
    case Damage =>
    case Restore =>
  }

  lemma EverySequenceIsSafe(limit: int, events: seq<Event>)
    requires limit >= 0
    ensures Safe(limit, Run(limit, Start(), events))
  {
    if |events| > 0 {
      EverySequenceIsSafe(limit, events[..|events| - 1]);
      EveryStepIsSafe(limit, Run(limit, Start(), events[..|events| - 1]), events[|events| - 1]);
    }
  }
}
