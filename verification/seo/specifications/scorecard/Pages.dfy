include "Sources.dfy"

module PagePolicy {
  import opened ScorePolicy
  import opened SourcePolicy

  datatype Row = Row(key: int, now: Option<Pair>, before: Option<Pair>)
  datatype Move = Move(key: int, change: int)
  datatype Pages = Pages(rows: seq<Row>, gains: seq<Move>, losses: seq<Move>, unproved: seq<int>)

  function Changed(r: Row): Option<int> {
    if r.now.Some? && r.before.Some? && r.now.value.clicks.Some? && r.before.value.clicks.Some? then Some(r.now.value.clicks.value - r.before.value.clicks.value) else None
  }

  function MovesIn(rows: seq<Row>, up: bool): multiset<Move> {
    if |rows| == 0 then multiset{}
    else
      var c := Changed(rows[|rows| - 1]);
      MovesIn(rows[..|rows| - 1], up) + (if c.Some? && (if up then c.value > 0 else c.value < 0) then multiset{Move(rows[|rows| - 1].key, c.value)} else multiset{})
  } by method {
    var k := 0;
    var all: seq<Move> := [];
    while k < |rows|
      invariant 0 <= k <= |rows|
      invariant multiset(all) == MovesIn(rows[..k], up)
    {
      assert rows[..k + 1][..k] == rows[..k];
      var c := Changed(rows[k]);
      if c.Some? && (if up then c.value > 0 else c.value < 0) { all := all + [Move(rows[k].key, c.value)]; }
      k := k + 1;
    }
    assert rows[..k] == rows;
    return multiset(all);
  }

  function Unsure(rows: seq<Row>): multiset<int> {
    if |rows| == 0 then multiset{}
    else Unsure(rows[..|rows| - 1]) + (if Changed(rows[|rows| - 1]).None? then multiset{rows[|rows| - 1].key} else multiset{})
  } by method {
    var k := 0;
    var all: seq<int> := [];
    while k < |rows|
      invariant 0 <= k <= |rows|
      invariant multiset(all) == Unsure(rows[..k])
    {
      assert rows[..k + 1][..k] == rows[..k];
      if Changed(rows[k]).None? { all := all + [rows[k].key]; }
      k := k + 1;
    }
    assert rows[..k] == rows;
    return multiset(all);
  }

  function DropOf(r: Row): Option<int> {
    var c := Changed(r);
    if c.Some? then (if c.value < 0 then Some(-c.value) else None)
    else if r.before.Some? && r.before.value.clicks.Some? && r.before.value.clicks.value > 0 && (r.now.None? || r.now.value.clicks.None?) then r.before.value.clicks
    else None
  }

  function DropsIn(rows: seq<Row>): multiset<Move> {
    if |rows| == 0 then multiset{}
    else
      var d := DropOf(rows[|rows| - 1]);
      DropsIn(rows[..|rows| - 1]) + (if d.Some? then multiset{Move(rows[|rows| - 1].key, d.value)} else multiset{})
  } by method {
    var k := 0;
    var all: seq<Move> := [];
    while k < |rows|
      invariant 0 <= k <= |rows|
      invariant multiset(all) == DropsIn(rows[..k])
    {
      assert rows[..k + 1][..k] == rows[..k];
      var d := DropOf(rows[k]);
      if d.Some? { all := all + [Move(rows[k].key, d.value)]; }
      k := k + 1;
    }
    assert rows[..k] == rows;
    return multiset(all);
  }

  predicate DropsFit(rows: seq<Row>, told: seq<Move>) {
    multiset(told) == DropsIn(rows) && forall i :: 1 <= i < |told| ==> told[i - 1].change >= told[i].change
  }

  function Side(r: Row, now: bool): Pair {
    var side := if now then r.now else r.before;
    if side.Some? then side.value else Pair(None, None)
  }

  function Sides(rows: seq<Row>, now: bool): seq<Pair> { seq(|rows|, i requires 0 <= i < |rows| => Side(rows[i], now)) }

  predicate Kept(raw: Option<seq<Pair>>, rows: seq<Row>, now: bool) {
    raw.Some? && Known(raw.value) ==> Sum(Sides(rows, now), true) == Sum(raw.value, true) && Sum(Sides(rows, now), false) == Sum(raw.value, false)
  }

  predicate PagesFit(f: Feed, told: Pages) {
    Kept(f.now.pages, told.rows, true) && Kept(f.before.pages, told.rows, false)
    && if f.now.pages.Some? && f.before.pages.Some? then
         multiset(told.gains) == MovesIn(told.rows, true) && multiset(told.losses) == MovesIn(told.rows, false) && multiset(told.unproved) == Unsure(told.rows)
         && (forall i :: 0 < i < |told.gains| ==> told.gains[i - 1].change >= told.gains[i].change)
         && (forall i :: 0 < i < |told.losses| ==> told.losses[i - 1].change <= told.losses[i].change)
       else |told.gains| == |told.losses| == |told.unproved| == 0
  }
}
