module RunPolicy {
  datatype Run = Run(id: int, place: int, second: int)

  predicate Before(a: Run, b: Run)
  {
    if a.place == 0 && b.place == 0 then a.second < b.second || (a.second == b.second && a.id < b.id)
    else a.place < b.place
  }

  ghost predicate InOrder(list: seq<Run>)
  {
    (forall i :: 0 <= i < |list| ==> list[i].place >= 0)
    && (forall i, j :: 0 <= i < j < |list| ==> Before(list[i], list[j]))
  }

  function NextPlace(list: seq<Run>): int
    ensures NextPlace(list) >= 1
  {
    if |list| == 0 then 1
    else
      var rest := NextPlace(list[..|list| - 1]);
      var last := list[|list| - 1].place;
      if last + 1 > rest then last + 1 else rest
  }

  function TopOf(floor: int, list: seq<Run>): int
  {
    if floor + 1 > NextPlace(list) then floor else NextPlace(list) - 1
  }

  function PlaceAfter(list: seq<Run>, top: int): int { TopOf(top, list) + 1 }

  function StillExpected(missing: set<Run>, expected: set<Run>, before: set<Run>, removed: set<int>): set<Run>
  {
    missing + set run | run in expected + before && run.id !in removed
  }

  function Kept(was: map<int, int>, news: map<int, int>, listed: set<int>): map<int, int>
  {
    map id | id in listed && (id in was || id in news) :: if id in was then was[id] else news[id]
  }

  predicate Untouched(recorded: map<int, int>, found: map<int, int>, id: int)
  {
    id in recorded && id in found && recorded[id] == found[id]
  }

  datatype Found = Absent | Unreadable | Edited | Older | Sealed
  datatype Start = Go | Rebuild | Migrate | Settle

  function StartFrom(found: Found, stored: int, placed: bool, tied: bool): Start
  {
    match found
    case Sealed => Go
    case Absent => if stored == 0 then Go else Rebuild
    case Older => if placed then Rebuild else if stored == 0 || tied then Settle else Migrate
    case Unreadable => Rebuild
    case Edited => Rebuild
  }

  predicate Unsure(run: Run, first: Run)
  {
    run.place == 0 && first.place == 0 && run.second == first.second
  }

  function Remove(past: seq<Run>, first: Run, needed: set<int>): seq<Run>
  {
    if |past| == 0 then []
    else
      var rest := Remove(past[..|past| - 1], first, needed);
      var last := past[|past| - 1];
      if last.id in needed || Unsure(last, first) then rest else rest + [last]
  } by method {
    var k := 0;
    var gone: seq<Run> := [];
    while k < |past|
      invariant 0 <= k <= |past|
      invariant gone == Remove(past[..k], first, needed)
    {
      assert past[..k + 1][..k] == past[..k];
      if !(past[k].id in needed || Unsure(past[k], first)) { gone := gone + [past[k]]; }
      k := k + 1;
    }
    assert past[..k] == past;
    return gone;
  }

  function Doomed(list: seq<Run>, keep: int, needed: set<int>): seq<Run>
  {
    if keep < 1 || |list| <= keep then []
    else Remove(list[..|list| - keep], list[|list| - keep], needed)
  }
}
