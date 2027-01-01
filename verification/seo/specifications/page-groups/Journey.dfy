include "Policy.dfy"

module GroupJourney {
  import opened GroupState
  import opened GroupConsent
  import opened GroupPolicy

  datatype World = World(record: Record, truth: State, adopted: bool, released: set<Entry>, allowance: map<string, int>)

  datatype Event =
    | Adopt(groups: seq<Group>, entries: seq<Entry>, articles: seq<string>)
    | Open(group: Group)
    | Widen(at: int, scope: Scope)
    | Approve(approval: Approval)
    | WriteUrls(request: Request)
    | Release(request: Request)
    | RewriteBaseline
    | Lose
    | Damage
    | Restore

  ghost function Start(): World
  {
    World(Missing, State([], [], [], []), false, {}, map[])
  }

  ghost function Freeze(groups: seq<Group>, entries: seq<Entry>): seq<Group>
  {
    seq(|groups|, i requires 0 <= i < |groups| => groups[i].(frozen := |Cohort(entries, groups[i].id, groups[i].day)|, opener := Migration))
  }

  ghost predicate Sound(limit: int, s: State)
  {
    (forall i :: 0 <= i < |s.groups| ==> GroupOk(s.groups, i) && s.groups[i].opener != "")
    && (forall i :: 0 <= i < |s.entries| ==> EntryOk(s, i))
    && (forall i :: 0 <= i < |s.groups| ==> FrozenOk(s, i))
    && (forall i :: 0 <= i < |s.approvals| ==> ApprovalOk(limit, s, i))
  }

  ghost function Allow(limit: int, groups: seq<Group>): map<string, int>
  {
    if |groups| == 0 then map[]
    else
      var last := |groups| - 1;
      Allow(limit, groups[..last])[groups[last].id := Authorized(limit, groups[last], [])]
  }

  ghost function Put(w: World, s: State): World
  {
    w.(record := Present(s), truth := s)
  }

  ghost function Step(limit: int, w: World, e: Event): World
  {
    match e
    case Adopt(groups, entries, articles) =>
      var s := State(Freeze(groups, entries), entries, articles, []);
      if w.record.Missing? && !w.adopted && Sound(limit, s) && (forall i, g :: 0 <= i < |entries| && 0 <= g < |groups| ==> entries[i].day <= groups[g].day)
      then World(Present(s), s, true, set i | 0 <= i < |entries| :: entries[i], Allow(limit, s.groups))
      else w
    case Open(group) =>
      if !w.record.Present? || group.opener == "" || group.opener == Migration then w else
      var s := w.record.state.(groups := w.record.state.groups + [group.(frozen := 0)]);
      if GroupOk(s.groups, |s.groups| - 1)
      then Put(w, s).(allowance := w.allowance[group.id := Authorized(limit, group.(frozen := 0), [])])
      else w
    case Widen(at, scope) =>
      if !w.record.Present? || !(0 <= at < |w.record.state.groups|) then w else
      var had := w.record.state.groups[at];
      var s := w.record.state.(groups := w.record.state.groups[at := had.(scopes := had.scopes + [scope])]);
      if forall i :: 0 <= i < |s.groups| ==> GroupOk(s.groups, i) then Put(w, s) else w
    case Approve(approval) =>
      if !w.record.Present? then w else
      var s := w.record.state.(approvals := w.record.state.approvals + [approval]);
      if ApprovalOk(limit, s, |s.approvals| - 1)
      then Put(w, s).(allowance := w.allowance[approval.group := approval.size])
      else w
    case WriteUrls(request) =>
      if w.record.Present? && request.recording && Acceptable(limit, w.record, request)
      then Put(w, w.record.state.(entries := After(w.record.state, request)))
      else w
    case Release(request) =>
      if w.record.Present? && !request.recording && Acceptable(limit, w.record, request)
      then w.(released := w.released + set i | 0 <= i < |request.pages| :: Candidates(w.record.state, request)[i])
      else w
    case RewriteBaseline => w
    case Lose => w.(record := Missing)
    case Damage => w.(record := Corrupt)
    case Restore => if w.adopted then w.(record := Present(w.truth)) else w
  }

  ghost function Run(limit: int, w: World, events: seq<Event>): World
  {
    if |events| == 0 then w else Step(limit, Run(limit, w, events[..|events| - 1]), events[|events| - 1])
  }

  ghost function ReleasedIn(w: World, group: string): set<string>
  {
    set e | e in w.released && e.group == group :: e.identity
  }

  ghost predicate Safe(limit: int, w: World)
  {
    if !w.adopted then !w.record.Present? && w.released == {} && w.allowance == map[]
    else
      Sound(limit, w.truth)
      && (w.record.Present? ==> w.record.state == w.truth)
      && (forall e :: e in w.released ==> e in w.truth.entries)
      && (forall i :: 0 <= i < |w.truth.groups| ==>
            w.truth.groups[i].id in w.allowance
            && w.allowance[w.truth.groups[i].id] == Authorized(limit, w.truth.groups[i], w.truth.approvals)
            && |Population(w.truth.entries, w.truth.groups[i].id)| <= w.allowance[w.truth.groups[i].id])
  }
}
