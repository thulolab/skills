include "State.dfy"

module GroupConsent {
  import opened GroupState

  const PolicyVersion := 1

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
    && a.previous <= |Cohort(s.entries, g.id, a.evidence.start)|
    && EvidenceOk(a, before)
    && |a.scopes| > 0
    && (forall k :: 0 <= k < |a.scopes| ==> HasPath(g.scopes, a.scopes[k]))
  }

  predicate ApprovalOk(limit: int, s: State, i: int)
  {
    0 <= i < |s.approvals|
    && exists g :: 0 <= g < |s.groups| && ApprovalFor(limit, s, s.groups[g], s.approvals[i], s.approvals[..i])
  }

  predicate Placed(s: State, e: Entry)
  {
    match LastScopes(e.group, s.approvals)
    case None => true
    case Some(paths) => InFolders(s.groups, e.group, paths, e.url) || CameFrom(s, paths, e)
  }

  predicate FolderOk(s: State, q: Request, i: int)
  {
    0 <= i < |q.pages| && Placed(s, Candidates(s, q)[i])
  }
}
