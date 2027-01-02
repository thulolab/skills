include "Policy.dfy"

module RunChecker {
  import opened RunPolicy

  datatype Option<T> = None | Some(value: T)
  datatype Outcome = Outcome(at: int, started: int, code: int)
  datatype Job = Job(date: Option<int>, done: Option<Outcome>)
  datatype Store = Store(before: seq<Run>, listing: seq<Run>, keep: int, removed: seq<Run>, references: seq<int>, needed: set<int>, latest: Option<int>, jobs: seq<Job>, since: int, expected: seq<Run>, missing: seq<Run>, floor: int, top: int, recorded: map<int, int>, found: map<int, int>)
  datatype Rule = OrderRule | PruneRule | ContentRule | ReferenceRule | LatestRule | JobRule | MissingRule | PlaceRule | BytesRule
  datatype Verdict = Accepted | Rejected(rule: Rule)

  predicate Sorted(list: seq<Run>) {
    (forall i :: 0 <= i < |list| ==> list[i].place >= 0) && forall i :: 0 < i < |list| ==> Before(list[i - 1], list[i])
  }

  function Ids(list: seq<Run>): multiset<int> { multiset(seq(|list|, i requires 0 <= i < |list| => list[i].id)) }

  function Left(list: seq<Run>, gone: multiset<int>): seq<Run> {
    if |list| == 0 then []
    else Left(list[..|list| - 1], gone) + (if list[|list| - 1].id in gone then [] else [list[|list| - 1]])
  } by method {
    var k := 0;
    var kept: seq<Run> := [];
    while k < |list|
      invariant 0 <= k <= |list|
      invariant kept == Left(list[..k], gone)
    {
      assert list[..k + 1][..k] == list[..k];
      if list[k].id !in gone { kept := kept + [list[k]]; }
      k := k + 1;
    }
    assert list[..k] == list;
    return kept;
  }

  predicate Finished(j: Job, since: int) {
    j.date.Some? ==> if j.done.Some? then j.done.value.code == 0 && j.done.value.at == j.date.value && j.done.value.started == j.date.value else j.date.value < since
  }

  predicate Highest(top: int, floor: int, list: seq<Run>) {
    floor <= top && (forall i :: 0 <= i < |list| ==> list[i].place <= top) && (top == 0 || top == floor || exists i :: 0 <= i < |list| && list[i].place == top)
  }

  predicate Holds(r: Rule, s: Store) {
    match r
    case OrderRule => Sorted(s.before)
    case PruneRule => s.removed == Doomed(s.before, s.keep, s.needed)
    case ContentRule => s.listing == Left(s.before, Ids(s.removed))
    case ReferenceRule =>
      var ids := Ids(s.listing);
      (forall i :: 0 <= i < |s.references| ==> s.references[i] in ids) && forall id :: id in s.needed ==> id in ids
    case LatestRule => s.latest == (if |s.listing| == 0 then None else Some(s.listing[|s.listing| - 1].id))
    case JobRule => forall i :: 0 <= i < |s.jobs| ==> Finished(s.jobs[i], s.since)
    case MissingRule => s.missing == Left(s.expected, Ids(s.before))
    case PlaceRule => Highest(s.top, s.floor, s.before + s.expected)
    case BytesRule => forall i :: 0 <= i < |s.listing| ==> Untouched(s.recorded, s.found, s.listing[i].id)
  }

  const Rules: seq<Rule> := [OrderRule, PruneRule, ContentRule, ReferenceRule, LatestRule, JobRule, MissingRule, PlaceRule, BytesRule]

  ghost predicate Acceptable(s: Store) { forall r: Rule :: Holds(r, s) }

  method Check(s: Store) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(s)
    ensures v.Rejected? ==> !Holds(v.rule, s)
  {
    var k := 0;
    while k < |Rules|
      invariant 0 <= k <= |Rules|
      invariant forall i :: 0 <= i < k ==> Holds(Rules[i], s)
    {
      var held := Holds(Rules[k], s);
      if !held { return Rejected(Rules[k]); }
      k := k + 1;
    }
    assert Holds(Rules[0], s) && Holds(Rules[1], s) && Holds(Rules[2], s) && Holds(Rules[3], s) && Holds(Rules[4], s) && Holds(Rules[5], s) && Holds(Rules[6], s) && Holds(Rules[7], s) && Holds(Rules[8], s);
    forall r: Rule ensures Holds(r, s) { match r case OrderRule => case PruneRule => case ContentRule => case ReferenceRule => case LatestRule => case JobRule => case MissingRule => case PlaceRule => case BytesRule => }
    return Accepted;
  }
}
