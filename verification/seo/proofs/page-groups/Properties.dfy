include "Sequences.dfy"

module GroupProperties {
  import opened GroupState
  import opened GroupConsent
  import opened GroupPolicy
  import opened GroupJourney
  import opened GroupSequences

  lemma Within(limit: int, s: State, q: Request, g: int)
    requires Acceptable(limit, Present(s), q) && 0 <= g < |s.groups|
    ensures |Population(After(s, q), s.groups[g].id)| <= Authorized(limit, s.groups[g], s.approvals)
  {
    assert Holds(WithinAuthorized, limit, Present(s), q);
    assert ItemOk(WithinAuthorized, limit, Present(s), q, g);
  }

  lemma Unapproved(limit: int, g: Group, approvals: seq<Approval>)
    requires forall i :: 0 <= i < |approvals| ==> approvals[i].group != g.id
    ensures Authorized(limit, g, approvals) == if g.frozen > limit then g.frozen else limit
  {
    if |approvals| > 0 { Unapproved(limit, g, approvals[..|approvals| - 1]); }
  }

  lemma GRP01_NewGroupStopsAtTheLimit(limit: int, s: State, q: Request, g: int)
    requires Acceptable(limit, Present(s), q) && 0 <= g < |s.groups|
    requires s.groups[g].frozen <= limit
    requires forall i :: 0 <= i < |s.approvals| ==> s.approvals[i].group != s.groups[g].id
    ensures |Population(After(s, q), s.groups[g].id)| <= limit
  {
    Within(limit, s, q, g);
    Unapproved(limit, s.groups[g], s.approvals);
  }

  lemma GRP02_WritingGrantsNothing(limit: int, w: World, q: Request)
    ensures Step(limit, w, WriteUrls(q)).allowance == w.allowance
    ensures Step(limit, w, RewriteBaseline) == w
    ensures w.record.Present? ==> Step(limit, w, WriteUrls(q)).record.Present?
    ensures w.record.Present? ==> Step(limit, w, WriteUrls(q)).record.state.groups == w.record.state.groups
    ensures w.record.Present? ==> Step(limit, w, WriteUrls(q)).record.state.approvals == w.record.state.approvals
  {
  }

  lemma GRP03_BatchesAddUp(limit: int, events: seq<Event>, g: int)
    requires limit >= 0
    requires 0 <= g < |Run(limit, Start(), events).truth.groups|
    ensures var w := Run(limit, Start(), events);
            w.adopted ==> w.truth.groups[g].id in w.allowance && |ReleasedIn(w, w.truth.groups[g].id)| <= w.allowance[w.truth.groups[g].id]
  {
    var w := Run(limit, Start(), events);
    EverySequenceIsSafe(limit, events);
    if w.adopted {
      var id := w.truth.groups[g].id;
      forall x | x in ReleasedIn(w, id) ensures x in Population(w.truth.entries, id) {
        var e :| e in w.released && e.group == id && e.identity == x;
        var i :| 0 <= i < |w.truth.entries| && w.truth.entries[i] == e;
      }
      SmallerSet(ReleasedIn(w, id), Population(w.truth.entries, id));
    }
  }

  ghost predicate Publishing(e: Event)
  {
    e.WriteUrls? || e.Release? || e.RewriteBaseline? || e.Widen? || e.Lose? || e.Damage? || e.Restore?
  }

  lemma GRP03_PublishingNeverRaisesTheLimit(limit: int, w: World, events: seq<Event>)
    requires forall i :: 0 <= i < |events| ==> Publishing(events[i])
    ensures Run(limit, w, events).allowance == w.allowance
  {
    if |events| > 0 { GRP03_PublishingNeverRaisesTheLimit(limit, w, events[..|events| - 1]); }
  }

  ghost function LiveIn(s: State, q: Request, group: string): set<string>
  {
    set i | 0 <= i < |q.pages| && GroupAt(s.groups, q.pages[i].url) == group :: q.pages[i].url
  }

  ghost function UrlsOf(entries: seq<Entry>, group: string): set<string>
  {
    set i | 0 <= i < |entries| && entries[i].group == group :: entries[i].url
  }

  lemma CountPairs(entries: seq<Entry>, group: string)
    requires forall i, j :: 0 <= i < j < |entries| ==> entries[i].url != entries[j].url && entries[i].identity != entries[j].identity
    ensures |UrlsOf(entries, group)| == |Population(entries, group)|
  {
    if |entries| > 0 {
      var head, last := entries[..|entries| - 1], entries[|entries| - 1];
      assert entries == head + [last];
      CountPairs(head, group);
      if last.group == group {
        assert UrlsOf(entries, group) == UrlsOf(head, group) + {last.url};
        assert Population(entries, group) == Population(head, group) + {last.identity};
        assert last.url !in UrlsOf(head, group) && last.identity !in Population(head, group);
      } else {
        assert UrlsOf(entries, group) == UrlsOf(head, group);
        assert Population(entries, group) == Population(head, group);
      }
    }
  }

  lemma GRP04_EveryLivePageCounts(limit: int, s: State, q: Request, g: int)
    requires Acceptable(limit, Present(s), q) && 0 <= g < |s.groups|
    ensures |LiveIn(s, q, s.groups[g].id)| <= Authorized(limit, s.groups[g], s.approvals)
  {
    var id := s.groups[g].id;
    assert Holds(OneLivePage, limit, Present(s), q);
    var live := Candidates(s, q);
    forall i, j | 0 <= i < j < |live| ensures live[i].url != live[j].url && live[i].identity != live[j].identity {
      assert ItemOk(OneLivePage, limit, Present(s), q, j);
    }
    CountPairs(live, id);
    forall x | x in LiveIn(s, q, id) ensures x in UrlsOf(live, id) {
      var i :| 0 <= i < |q.pages| && GroupAt(s.groups, q.pages[i].url) == id && q.pages[i].url == x;
      assert live[i].url == x;
    }
    SmallerSet(LiveIn(s, q, id), UrlsOf(live, id));
    forall x | x in Population(live, id) ensures x in Population(After(s, q), id) {
      var i :| 0 <= i < |live| && live[i].group == id && live[i].identity == x;
      assert After(s, q)[|s.entries| + i] == live[i];
    }
    SmallerSet(Population(live, id), Population(After(s, q), id));
    Within(limit, s, q, g);
  }

  lemma GRP04_TranslationsShareOneGroup(limit: int, s: State, q: Request, i: int)
    requires Acceptable(limit, Present(s), q) && 0 <= i < |q.twins|
    requires q.twins[i].one in Live(q.pages) && q.twins[i].other in Live(q.pages)
    ensures GroupAt(s.groups, q.twins[i].one) == GroupAt(s.groups, q.twins[i].other)
  {
    assert Holds(TwinsTogether, limit, Present(s), q);
    assert ItemOk(TwinsTogether, limit, Present(s), q, i);
  }

  lemma GRP05_OnlyAFreshApprovalRaisesALimit(limit: int, w: World, e: Event, id: string)
    requires id in w.allowance && id in Step(limit, w, e).allowance
    requires Step(limit, w, e).allowance[id] > w.allowance[id]
    requires Safe(limit, w) && !e.Open?
    ensures e.Approve? && e.approval.group == id && e.approval.named
    ensures Step(limit, w, e).allowance[id] == e.approval.size
    ensures w.record.Present? && (LastDay(id, w.truth.approvals).Some? ==> e.approval.day > LastDay(id, w.truth.approvals).value)
  {
    if e.Approve? && w.record.Present? {
      var s := w.record.state.(approvals := w.record.state.approvals + [e.approval]);
      var end := |s.approvals| - 1;
      assert s.approvals[..end] == w.truth.approvals;
    }
  }

  lemma GRP06_EveryApprovalHasEvidence(limit: int, s: State, q: Request, i: int)
    requires Acceptable(limit, Present(s), q) && 0 <= i < |s.approvals|
    ensures var a := s.approvals[i];
            a.evidence.captured && a.named
            && 1 <= a.evidence.seen <= a.previous && 0 <= a.evidence.indexed <= a.previous
            && a.previous <= |Cohort(s.entries, a.group, a.evidence.start)|
            && a.evidence.start <= a.evidence.end <= a.day <= q.today
            && (LastDay(a.group, s.approvals[..i]).Some? ==> a.evidence.end > LastDay(a.group, s.approvals[..i]).value)
  {
    assert Holds(ApprovalsSound, limit, Present(s), q);
    assert ItemOk(ApprovalsSound, limit, Present(s), q, i);
    var g :| 0 <= g < |s.groups| && ApprovalFor(limit, s, s.groups[g], s.approvals[i], s.approvals[..i]);
  }

  lemma GRP06_EvidenceIsAboutTheEarlierPages(limit: int, s: State, q: Request, i: int)
    requires Acceptable(limit, Present(s), q) && 0 <= i < |s.approvals|
    ensures var a := s.approvals[i];
            exists j :: 0 <= j < |s.entries| && s.entries[j].group == a.group && s.entries[j].day <= a.evidence.start
    ensures s.approvals[i].previous <= |Population(s.entries, s.approvals[i].group)|
  {
    GRP06_EveryApprovalHasEvidence(limit, s, q, i);
    var a := s.approvals[i];
    var early := Cohort(s.entries, a.group, a.evidence.start);
    assert early <= Population(s.entries, a.group);
    SmallerSet(early, Population(s.entries, a.group));
    var x :| x in early;
  }

  lemma GRP06_ANewLineGetsTheDayItIsWritten(s: State, q: Request, i: int)
    requires 0 <= i < |q.pages|
    requires forall j :: 0 <= j < |s.entries| ==> !SameLine(s.entries[j], Candidates(s, q)[i])
    ensures Candidates(s, q)[i].day == q.today
  {
    NoSuchLine(s.entries, EntryOf(s, q, q.pages[i]).(day := q.today));
  }

  lemma GRP06_NoLineIsFromTomorrow(limit: int, s: State, q: Request, i: int)
    requires Acceptable(limit, Present(s), q) && 0 <= i < |s.entries|
    ensures s.entries[i].day <= q.today
  {
    assert Holds(LedgerSound, limit, Present(s), q);
    assert ItemOk(LedgerSound, limit, Present(s), q, i);
  }

  lemma NoSuchLine(entries: seq<Entry>, e: Entry)
    requires forall j :: 0 <= j < |entries| ==> !SameLine(entries[j], e)
    ensures DayOf(entries, e) == e.day
  {
    if |entries| > 0 { NoSuchLine(entries[1..], e); }
  }

  lemma GRP07_AnApprovalServesOneGroup(limit: int, g: Group, approvals: seq<Approval>, a: Approval)
    requires a.group != g.id
    ensures Authorized(limit, g, approvals + [a]) == Authorized(limit, g, approvals)
  {
    assert (approvals + [a])[..|approvals|] == approvals;
  }

  lemma GRP07_AnApprovalServesTheFoldersItNames(limit: int, s: State, q: Request, i: int)
    requires Acceptable(limit, Present(s), q) && 0 <= i < |q.pages|
    requires LastScopes(GroupAt(s.groups, q.pages[i].url), s.approvals).Some?
    ensures var e := Candidates(s, q)[i]; var paths := LastScopes(e.group, s.approvals).value;
            InFolders(s.groups, e.group, paths, e.url)
            || exists j :: 0 <= j < |s.entries| && s.entries[j].group == e.group && s.entries[j].identity == e.identity && InFolders(s.groups, e.group, paths, s.entries[j].url)
  {
    assert Holds(FoldersApproved, limit, Present(s), q);
    assert ItemOk(FoldersApproved, limit, Present(s), q, i);
  }

  lemma GRP07_ANewPageOutsideThemIsRefused(limit: int, s: State, q: Request, i: int)
    requires 0 <= i < |q.pages|
    requires Known(s.entries, q.pages[i].url).None? && Carried(s.entries, Live(q.pages), q.pages[i].sources).None?
    requires var g := GroupAt(s.groups, q.pages[i].url); var last := LastScopes(g, s.approvals);
             last.Some? && !InFolders(s.groups, g, last.value, q.pages[i].url)
    ensures !Acceptable(limit, Present(s), q)
  {
    if Acceptable(limit, Present(s), q) {
      var e := Candidates(s, q)[i];
      GRP07_AnApprovalServesTheFoldersItNames(limit, s, q, i);
      var j :| 0 <= j < |s.entries| && s.entries[j].group == e.group && s.entries[j].identity == e.identity;
      assert Holds(LedgerSound, limit, Present(s), q);
      assert ItemOk(LedgerSound, limit, Present(s), q, j);
    }
  }

  lemma GRP08_NeverAboveTheApprovedSize(limit: int, s: State, q: Request, g: int, i: int)
    requires Acceptable(limit, Present(s), q) && 0 <= g < |s.groups| && 0 <= i < |s.approvals|
    requires s.approvals[i].group == s.groups[g].id
    requires forall j :: i < j < |s.approvals| ==> s.approvals[j].group != s.groups[g].id
    ensures |Population(After(s, q), s.groups[g].id)| <= s.approvals[i].size
  {
    Within(limit, s, q, g);
    LastCounts(limit, s.groups[g], s.approvals, i);
  }

  lemma LastCounts(limit: int, g: Group, approvals: seq<Approval>, i: int)
    requires 0 <= i < |approvals| && approvals[i].group == g.id
    requires forall j :: i < j < |approvals| ==> approvals[j].group != g.id
    ensures Authorized(limit, g, approvals) == approvals[i].size
  {
    if i < |approvals| - 1 { LastCounts(limit, g, approvals[..|approvals| - 1], i); }
  }

  lemma GRP09_LostRecordsRefuse(limit: int, r: Record, q: Request)
    requires !r.Present?
    ensures !Acceptable(limit, r, q)
  {
    assert !ItemOk(StateReadable, limit, r, q, 0);
    assert !Holds(StateReadable, limit, r, q);
  }

  lemma GRP09_LostLinesRefuse(limit: int, s: State, q: Request, i: int)
    requires 0 <= i < |q.published| && q.published[i] !in s.articles && Known(s.entries, q.published[i]).None?
    ensures !Acceptable(limit, Present(s), q)
  {
    assert !ItemOk(InventoryKept, limit, Present(s), q, i);
    assert !Holds(InventoryKept, limit, Present(s), q);
  }

  lemma GRP09_AdoptionHappensOnce(limit: int, w: World, groups: seq<Group>, entries: seq<Entry>, articles: seq<string>)
    requires w.adopted
    ensures Step(limit, w, Adopt(groups, entries, articles)) == w
  {
  }

  lemma GRP10_MovingNeverFreesRoom(s: State, q: Request, group: string)
    ensures |Population(s.entries, group)| <= |Population(After(s, q), group)|
  {
    PopulationGrows(s, q, group);
    SmallerSet(Population(s.entries, group), Population(After(s, q), group));
  }

  lemma GRP10_OneFolderOneGroup(limit: int, s: State, q: Request, g: int, h: int, a: int, b: int)
    requires Acceptable(limit, Present(s), q) && 0 <= g < |s.groups| && 0 <= h < |s.groups|
    requires 0 <= a < |s.groups[g].scopes| && 0 <= b < |s.groups[h].scopes|
    requires s.groups[g].scopes[a].key == s.groups[h].scopes[b].key
    ensures g == h
  {
    assert Holds(GroupsSound, limit, Present(s), q);
    assert ItemOk(GroupsSound, limit, Present(s), q, g) && ItemOk(GroupsSound, limit, Present(s), q, h);
  }

  lemma Reached(scopes: seq<Scope>, url: string, k: int)
    requires 0 <= k < |scopes| && Covers(scopes[k], url)
    ensures Reach(scopes, url) >= |scopes[k].path|
  {
    if k > 0 { Reached(scopes[1..], url, k - 1); }
  }

  lemma Picked(groups: seq<Group>, url: string, g: int)
    requires 0 <= g < |groups| && Reach(groups[g].scopes, url) >= 0
    ensures Pick(groups, url) != -1 && Reach(groups[Pick(groups, url)].scopes, url) >= Reach(groups[g].scopes, url)
  {
    if g < |groups| - 1 { Picked(groups[..|groups| - 1], url, g); }
  }

  lemma GRP10_TheNearestFolderWins(groups: seq<Group>, url: string, g: int, k: int)
    requires 0 <= g < |groups| && 0 <= k < |groups[g].scopes| && Covers(groups[g].scopes[k], url)
    requires forall j :: 0 <= j < |groups| && j != g ==> Reach(groups[j].scopes, url) < |groups[g].scopes[k].path|
    ensures GroupAt(groups, url) == groups[g].id
  {
    Reached(groups[g].scopes, url, k);
    Picked(groups, url, g);
  }

  lemma GRP11_ReleaseAndRecordingAgree(limit: int, r: Record, q: Request)
    ensures Acceptable(limit, r, q.(recording := false)) ==> Acceptable(limit, r, q.(recording := true))
    ensures Acceptable(limit, r, q.(recording := true)) && Holds(Recorded, limit, r, q.(recording := false)) ==> Acceptable(limit, r, q.(recording := false))
  {
    var a, b := q.(recording := false), q.(recording := true);
    if r.Present? { SameCandidates(r.state, a, b); }
    forall rule: Rule, i: int | rule != Recorded ensures Items(rule, r, a) == Items(rule, r, b) && ItemOk(rule, limit, r, a, i) == ItemOk(rule, limit, r, b, i) {
      match rule
      case StateReadable =>
      case GroupsSound =>
      case GroupsOpened =>
      case LedgerSound =>
      case InventoryKept =>
      case FrozenSound =>
      case ApprovalsSound =>
      case PagesGrouped =>
      case OneLivePage =>
      case TwinsTogether =>
      case FoldersApproved =>
      case WithinAuthorized =>
      case Recorded =>
    }
    if Acceptable(limit, r, a) {
      forall rule: Rule ensures Holds(rule, limit, r, b) {
        assert Holds(rule, limit, r, a);
        if rule == Recorded { assert Holds(StateReadable, limit, r, a); RecordedEither(limit, r, a, b); }
      }
    }
    if Acceptable(limit, r, b) && Holds(Recorded, limit, r, a) {
      forall rule: Rule ensures Holds(rule, limit, r, a) {
        assert Holds(rule, limit, r, b);
      }
    }
  }

  lemma SameCandidates(s: State, a: Request, b: Request)
    requires a.pages == b.pages && a.today == b.today
    ensures Candidates(s, a) == Candidates(s, b)
  {
    forall i | 0 <= i < |a.pages| ensures Candidates(s, a)[i] == Candidates(s, b)[i] {
      assert EntryOf(s, a, a.pages[i]) == EntryOf(s, b, b.pages[i]);
    }
  }

  lemma RecordedEither(limit: int, r: Record, a: Request, b: Request)
    requires Holds(Recorded, limit, r, a) && b == a.(recording := true)
    ensures Holds(Recorded, limit, r, b)
  {
    forall i | 0 <= i < Items(Recorded, r, b) ensures ItemOk(Recorded, limit, r, b, i) {
      assert ItemOk(Recorded, limit, r, a, i);
    }
  }

  lemma GRP11_NothingUnrecordedIsReleased(limit: int, s: State, q: Request, i: int)
    requires Acceptable(limit, Present(s), q) && !q.recording && 0 <= i < |q.pages|
    ensures Candidates(s, q)[i] in s.entries
  {
    assert Holds(Recorded, limit, Present(s), q);
    assert ItemOk(Recorded, limit, Present(s), q, i);
  }

  lemma GRP12_FrozenGroupsStayFrozen(limit: int, s: State, q: Request, g: int)
    requires Acceptable(limit, Present(s), q) && 0 <= g < |s.groups|
    requires s.groups[g].frozen >= limit
    requires forall i :: 0 <= i < |s.approvals| ==> s.approvals[i].group != s.groups[g].id
    ensures Population(After(s, q), s.groups[g].id) == Population(s.entries, s.groups[g].id)
  {
    var id := s.groups[g].id;
    Within(limit, s, q, g);
    Unapproved(limit, s.groups[g], s.approvals);
    assert Holds(FrozenSound, limit, Present(s), q);
    assert ItemOk(FrozenSound, limit, Present(s), q, g);
    PopulationGrows(s, q, id);
    SmallerSet(Cohort(s.entries, id, s.groups[g].day), Population(s.entries, id));
    var before, after := Population(s.entries, id), Population(After(s, q), id);
    assert after == before + (after - before);
    assert |after - before| == 0;
  }

  lemma GRP12_PagesRecordedLaterAreNotFrozen(limit: int, s: State, q: Request, g: int)
    requires Acceptable(limit, Present(s), q) && 0 <= g < |s.groups|
    ensures s.groups[g].frozen <= |Cohort(s.entries, s.groups[g].id, s.groups[g].day)|
  {
    assert Holds(FrozenSound, limit, Present(s), q);
    assert ItemOk(FrozenSound, limit, Present(s), q, g);
  }

  lemma GRP12_ANewGroupHasNoFrozenSize(limit: int, s: State, q: Request, g: int)
    requires limit >= 0 && Acceptable(limit, Present(s), q) && 0 <= g < |s.groups|
    requires q.earlier.Some? && !HasGroup(q.earlier.value, s.groups[g].id)
    requires forall i :: 0 <= i < |s.approvals| ==> s.approvals[i].group != s.groups[g].id
    ensures s.groups[g].frozen == 0 && |Population(After(s, q), s.groups[g].id)| <= limit
  {
    assert Holds(GroupsOpened, limit, Present(s), q);
    assert ItemOk(GroupsOpened, limit, Present(s), q, g);
    GRP01_NewGroupStopsAtTheLimit(limit, s, q, g);
  }

  lemma GRP13_EveryGroupHasSomebodyBehindIt(limit: int, s: State, q: Request, g: int)
    requires Acceptable(limit, Present(s), q) && 0 <= g < |s.groups|
    ensures s.groups[g].opener != "" && s.groups[g].day <= q.today
    ensures q.earlier.Some? && !HasGroup(q.earlier.value, s.groups[g].id) ==> s.groups[g].opener != Migration
    ensures q.earlier.Some? ==> forall k :: 0 <= k < |q.earlier.value| && q.earlier.value[k].id == s.groups[g].id ==> q.earlier.value[k].opener == s.groups[g].opener && q.earlier.value[k].day == s.groups[g].day && q.earlier.value[k].frozen == s.groups[g].frozen
  {
    assert Holds(GroupsOpened, limit, Present(s), q);
    assert ItemOk(GroupsOpened, limit, Present(s), q, g);
  }

  lemma GRP13_AfterAdoptionOnlyAPersonOpensAGroup(limit: int, w: World, e: Event, g: int)
    requires w.adopted && Safe(limit, w)
    requires 0 <= g < |Step(limit, w, e).truth.groups| && !HasGroup(w.truth.groups, Step(limit, w, e).truth.groups[g].id)
    ensures e.Open? && Step(limit, w, e).truth.groups[g].opener != "" && Step(limit, w, e).truth.groups[g].opener != Migration
    ensures Step(limit, w, e).truth.groups[g].frozen == 0
  {
    var n := Step(limit, w, e);
    if g < |w.truth.groups| && !e.Open? {
      assert w.truth.groups[g].id == n.truth.groups[g].id;
    }
    if e.Open? && g < |w.truth.groups| {
      assert n.truth.groups[g] == w.truth.groups[g];
    }
  }
}
