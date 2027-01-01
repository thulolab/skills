include "../../specifications/release/Checker.dfy"

module ReleaseProperties {
  import opened ReleasePolicy
  import opened ReleaseChecker

  lemma REL01_OutOnlyOnItsDayAndReviewed(gate: Gate, a: Article, now: int)
    requires Out(gate, a, now)
    ensures a.published.On? && a.published.day <= now
    ensures gate.From? && a.published.day >= gate.day ==> a.passed
  {
  }

  lemma REL02_AReadyArticleGoesOut(a: Article, gate: Gate, now: int)
    requires a.published.On? && a.published.day <= now && a.passed
    ensures Out(gate, a, now)
  {
  }

  lemma REL03_OutStaysOut(gate: Gate, a: Article, now: int, later: int)
    requires Out(gate, a, now) && now <= later
    ensures Out(gate, a, later)
  {
  }

  lemma REL04_NoDateIsNeverOut(gate: Gate, a: Article, now: int)
    requires a.published.Undated? || a.published.Queued? || a.published.Unreal?
    ensures !Out(gate, a, now)
  {
  }

  lemma REL05_TheLastDayReleasesEveryReadyArticle(gate: Gate, s: seq<Article>, now: int, day: int, a: Article)
    requires Rightly(gate, s, now, Last(day)) && a in s && !a.draft && a.published.On? && Reviewed(gate, a)
    ensures Out(gate, a, day) && day > now
  {
    if a.published.day > now {
      assert Waits(gate, a, now);
    }
  }

  lemma REL06_NothingWaitingMeansAllAreOut(gate: Gate, s: seq<Article>, now: int, a: Article)
    requires Rightly(gate, s, now, Nothing) && a in s && !a.draft && a.published.On? && Reviewed(gate, a)
    ensures Out(gate, a, now)
  {
  }

  lemma REL07_ABrokenDateIsNeverNothing(gate: Gate, s: seq<Article>, now: int, w: Waiting, a: Article)
    requires Rightly(gate, s, now, w) && a in s && !a.draft && a.published.Unreal?
    ensures w.Unreadable?
  {
    assert Broken(a);
  }
}
