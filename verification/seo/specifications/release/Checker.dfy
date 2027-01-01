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
}
