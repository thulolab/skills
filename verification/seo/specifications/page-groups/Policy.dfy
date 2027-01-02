include "Consent.dfy"

module GroupPolicy {
  import opened GroupState
  import opened GroupConsent

  datatype Rule = StateReadable | GroupsSound | GroupsOpened | LedgerSound | InventoryKept | FrozenSound | ApprovalsSound | PagesGrouped | OneLivePage | TwinsTogether | FoldersApproved | WithinAuthorized | Recorded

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
    0 <= i < |s.groups| && 0 <= s.groups[i].frozen <= |Cohort(s.entries, s.groups[i].id, s.groups[i].day)|
  }

  predicate PageOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.pages| && Pick(s.groups, q.pages[i].url) != -1
  }

  predicate AloneOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.pages|
    && forall j :: 0 <= j < i ==> q.pages[j].url != q.pages[i].url && Candidates(s, q)[j].identity != Candidates(s, q)[i].identity
  }

  predicate TwinOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.twins|
    && (q.twins[i].one in Live(q.pages) && q.twins[i].other in Live(q.pages) ==> GroupAt(s.groups, q.twins[i].one) == GroupAt(s.groups, q.twins[i].other))
  }

  predicate SizeOk(limit: int, s: State, q: Request, i: int)
  {
    0 <= i < |s.groups| && |Population(After(s, q), s.groups[i].id)| <= Authorized(limit, s.groups[i], s.approvals)
  }

  predicate RecordedOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.pages| && (q.recording || Candidates(s, q)[i] in s.entries)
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
    case LedgerSound => EntryOk(r.state, i) && r.state.entries[i].day <= q.today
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
