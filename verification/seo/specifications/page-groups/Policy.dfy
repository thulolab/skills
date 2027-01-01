include "State.dfy"

module GroupPolicy {
  import opened GroupState

  const PolicyVersion := 1

  datatype Rule = StateReadable | GroupsSound | GroupsOpened | LedgerSound | InventoryKept | FrozenSound | ApprovalsSound | PagesGrouped | OneLivePage | TwinsTogether | FoldersApproved | WithinAuthorized | Recorded

  function Authorized(limit: int, g: Group, approvals: seq<Approval>): int
  {
    if |approvals| == 0 then (if g.frozen > limit then g.frozen else limit)
    else
      var last := |approvals| - 1;
      if approvals[last].group == g.id then approvals[last].size else Authorized(limit, g, approvals[..last])
  }

  function LastDay(group: string, approvals: seq<Approval>): Option<int>
  {
    if |approvals| == 0 then None
    else
      var last := |approvals| - 1;
      if approvals[last].group == group then Some(approvals[last].day) else LastDay(group, approvals[..last])
  }

  function LastScopes(group: string, approvals: seq<Approval>): Option<seq<string>>
  {
    if |approvals| == 0 then None
    else
      var last := |approvals| - 1;
      if approvals[last].group == group then Some(approvals[last].scopes) else LastScopes(group, approvals[..last])
  }

  predicate InFolders(groups: seq<Group>, group: string, paths: seq<string>, url: string)
  {
    exists g :: 0 <= g < |groups| && groups[g].id == group
      && exists k :: 0 <= k < |groups[g].scopes| && groups[g].scopes[k].path in paths && Covers(groups[g].scopes[k], url)
  }

  predicate CameFrom(s: State, paths: seq<string>, e: Entry)
  {
    exists j :: 0 <= j < |s.entries| && s.entries[j].group == e.group && s.entries[j].identity == e.identity && InFolders(s.groups, e.group, paths, s.entries[j].url)
  }

  predicate PathSound(path: string)
  {
    |path| > 0 && path[0] == '/' && path[|path| - 1] == '/'
  }

  predicate GroupOk(groups: seq<Group>, i: int)
  {
    0 <= i < |groups|
    && groups[i].id != ""
    && |groups[i].scopes| > 0
    && (forall a :: 0 <= a < |groups[i].scopes| ==> PathSound(groups[i].scopes[a].path))
    && (forall j :: 0 <= j < i ==> groups[j].id != groups[i].id)
    && (forall j :: 0 <= j < i ==> forall a, b :: 0 <= a < |groups[i].scopes| && 0 <= b < |groups[j].scopes| ==>
          groups[i].scopes[a].path != groups[j].scopes[b].path && groups[i].scopes[a].key != groups[j].scopes[b].key)
  }

  predicate Kept(g: Group, earlier: seq<Group>)
  {
    (g.opener == Migration ==> HasGroup(earlier, g.id))
    && forall k :: 0 <= k < |earlier| && earlier[k].id == g.id ==> earlier[k].opener == g.opener && earlier[k].day == g.day && earlier[k].frozen == g.frozen
  }

  predicate OpenedOk(groups: seq<Group>, today: int, earlier: Option<seq<Group>>, i: int)
  {
    0 <= i < |groups|
    && groups[i].opener != ""
    && groups[i].day <= today
    && (groups[i].frozen != 0 ==> groups[i].opener == Migration)
    && (earlier.Some? ==> Kept(groups[i], earlier.value))
  }

  predicate HasPath(scopes: seq<Scope>, path: string)
  {
    exists j :: 0 <= j < |scopes| && scopes[j].path == path
  }

  predicate HasGroup(groups: seq<Group>, id: string)
  {
    exists g :: 0 <= g < |groups| && groups[g].id == id
  }

  predicate EntryOk(s: State, i: int)
  {
    0 <= i < |s.entries|
    && HasGroup(s.groups, s.entries[i].group)
    && Known(s.entries, s.entries[i].url) == Some(s.entries[i].identity)
    && Known(s.entries, s.entries[i].identity) == Some(s.entries[i].identity)
  }

  predicate PublishedOk(s: State, url: string)
  {
    url in s.articles || Known(s.entries, url).Some?
  }

  predicate FrozenOk(s: State, i: int)
  {
    0 <= i < |s.groups| && 0 <= s.groups[i].frozen <= |Population(s.entries, s.groups[i].id)|
  }

  predicate EvidenceOk(a: Approval, before: Option<int>)
  {
    a.evidence.captured
    && 0 <= a.evidence.indexed <= a.previous
    && 1 <= a.evidence.seen <= a.previous
    && a.evidence.start <= a.evidence.end <= a.day
    && (before.Some? ==> a.evidence.end > before.value)
  }

  predicate ApprovalFor(limit: int, s: State, g: Group, a: Approval, earlier: seq<Approval>)
  {
    var allowed := Authorized(limit, g, earlier);
    var before := LastDay(g.id, earlier);
    g.id == a.group
    && a.version == PolicyVersion
    && a.named
    && a.size > allowed
    && a.previous <= allowed
    && a.previous <= |Population(s.entries, g.id)|
    && EvidenceOk(a, before)
    && |a.scopes| > 0
    && (forall k :: 0 <= k < |a.scopes| ==> HasPath(g.scopes, a.scopes[k]))
  }

  predicate ApprovalOk(limit: int, s: State, i: int)
  {
    0 <= i < |s.approvals|
    && exists g :: 0 <= g < |s.groups| && ApprovalFor(limit, s, s.groups[g], s.approvals[i], s.approvals[..i])
  }

  predicate PageOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.pages| && Pick(s.groups, q.pages[i].url) != -1
  }

  predicate AloneOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.pages|
    && forall j :: 0 <= j < i ==> q.pages[j].url != q.pages[i].url && Candidates(s, q.pages)[j].identity != Candidates(s, q.pages)[i].identity
  }

  predicate TwinOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.twins|
    && (q.twins[i].one in Live(q.pages) && q.twins[i].other in Live(q.pages) ==> GroupAt(s.groups, q.twins[i].one) == GroupAt(s.groups, q.twins[i].other))
  }

  predicate FolderOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.pages|
    && var e := Candidates(s, q.pages)[i];
       match LastScopes(e.group, s.approvals)
       case None => true
       case Some(paths) => InFolders(s.groups, e.group, paths, e.url) || CameFrom(s, paths, e)
  }

  predicate SizeOk(limit: int, s: State, q: Request, i: int)
  {
    0 <= i < |s.groups| && |Population(After(s, q.pages), s.groups[i].id)| <= Authorized(limit, s.groups[i], s.approvals)
  }

  predicate RecordedOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.pages| && (q.recording || Candidates(s, q.pages)[i] in s.entries)
  }

  function Items(rule: Rule, r: Record, q: Request): int
  {
    if !r.Present? then 1 else
    match rule
    case StateReadable => 0
    case GroupsSound => |r.state.groups|
    case GroupsOpened => |r.state.groups|
    case LedgerSound => |r.state.entries|
    case InventoryKept => |q.published|
    case FrozenSound => |r.state.groups|
    case ApprovalsSound => |r.state.approvals|
    case PagesGrouped => |q.pages|
    case OneLivePage => |q.pages|
    case TwinsTogether => |q.twins|
    case FoldersApproved => |q.pages|
    case WithinAuthorized => |r.state.groups|
    case Recorded => |q.pages|
  }

  predicate ItemOk(rule: Rule, limit: int, r: Record, q: Request, i: int)
  {
    r.Present? && 0 <= i < Items(rule, r, q) &&
    match rule
    case StateReadable => true
    case GroupsSound => GroupOk(r.state.groups, i)
    case GroupsOpened => OpenedOk(r.state.groups, q.today, q.earlier, i)
    case LedgerSound => EntryOk(r.state, i)
    case InventoryKept => PublishedOk(r.state, q.published[i])
    case FrozenSound => FrozenOk(r.state, i)
    case ApprovalsSound => ApprovalOk(limit, r.state, i) && r.state.approvals[i].day <= q.today
    case PagesGrouped => PageOk(r.state, q, i)
    case OneLivePage => AloneOk(r.state, q, i)
    case TwinsTogether => TwinOk(r.state, q, i)
    case FoldersApproved => FolderOk(r.state, q, i)
    case WithinAuthorized => SizeOk(limit, r.state, q, i)
    case Recorded => RecordedOk(r.state, q, i)
  }

  ghost predicate Holds(rule: Rule, limit: int, r: Record, q: Request)
  {
    forall i :: 0 <= i < Items(rule, r, q) ==> ItemOk(rule, limit, r, q, i)
  }

  ghost predicate Acceptable(limit: int, r: Record, q: Request)
  {
    forall rule: Rule :: Holds(rule, limit, r, q)
  }
}
