include "Policy.dfy"

module ReleaseChecker {
  import opened ReleasePolicy

  method Decide(gate: Gate, s: seq<Article>, now: int) returns (out: seq<bool>, w: Waiting)
    ensures |out| == |s| && forall i :: 0 <= i < |s| ==> out[i] == Out(gate, s[i], now)
    ensures Rightly(gate, s, now, w)
  {
    out := seq(|s|, i requires 0 <= i < |s| => Out(gate, s[i], now));
    w := Nothing;
    var i := 0;
    while i < |s|
      invariant 0 <= i <= |s|
      invariant !w.Unreadable? && Rightly(gate, s[..i], now, w)
    {
      assert s[..i + 1] == s[..i] + [s[i]];
      if Broken(s[i]) {
        return out, Unreadable(i);
      }
      if Waits(gate, s[i], now) && (w.Nothing? || w.day < s[i].published.day) {
        w := Last(s[i].published.day);
        assert s[i] in s[..i + 1];
      }
      i := i + 1;
    }
    assert s[..|s|] == s;
  }

  function Count(days: map<int, int>, day: int): int
  {
    if day in days then days[day] else 0
  }

  function Groups(weeks: map<int, set<string>>, week: int): set<string>
  {
    if week in weeks then weeks[week] else {}
  }

  method Pace(s: seq<Placed>, perDay: nat, perWeek: nat) returns (days: set<int>, weeks: set<int>)
    ensures Crowded(s, perDay, perWeek, days, weeks)
  {
    var counts: map<int, int>, groups: map<int, set<string>> := map[], map[];
    var i := 0;
    while i < |s|
      invariant 0 <= i <= |s|
      invariant forall day :: Count(counts, day) == OnDay(s[..i], day)
      invariant forall week :: Groups(groups, week) == InWeek(s[..i], week)
    {
      assert s[..i + 1][..i] == s[..i];
      var p := s[i];
      if p.place.Day? {
        counts := counts[p.place.day := Count(counts, p.place.day) + 1];
        groups := groups[Week(p.place.day) := Groups(groups, Week(p.place.day)) + {p.group}];
      }
      i := i + 1;
    }
    assert s[..|s|] == s;
    days := set day | day in counts && counts[day] > perDay;
    weeks := set week | week in groups && |groups[week]| > perWeek;
  }
}
